// GET  /api/state?weekOf=YYYY-MM-DD  -> everything the app needs for that week
// POST /api/state {action, ...}       -> one change, returns the changed records
const N = require("./_notion");
const { checkPasscode, readBody } = require("./_auth");

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));
const HISTORY_DAYS = 180;

function daysAgo(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

async function loadWeek(weeksId, weekOf) {
  const rows = await N.queryAll(weeksId, { filter: { property: "Week Of", date: { equals: weekOf } } });
  if (rows.length) return N.weekFromPage(rows[0]);
  // Not planned yet: carry staples and the saved-meal setting forward from the latest week.
  const latest = await N.notion(`databases/${weeksId}/query`, {
    method: "POST",
    body: { page_size: 1, sorts: [{ property: "Week Of", direction: "descending" }] }
  });
  const prev = latest.results[0] ? N.weekFromPage(latest.results[0]) : null;
  return {
    id: null,
    weekOf,
    have: [],
    useUp: [],
    vibe: "",
    staples: prev ? prev.staples : null,
    meats: prev ? prev.meats : [],
    dislikes: prev ? prev.dislikes : [],
    // "skip" only applies to the week it was set on.
    tacoNight: prev && prev.tacoNight === "off" ? "off" : "on",
    wants: [],
    savedPerWeek: prev ? prev.savedPerWeek : 2
  };
}

async function getState(weekOf) {
  const db = await N.ensureSchema();
  const [ideaPages, logPages, week] = await Promise.all([
    N.queryAll(db.ideasId),
    N.queryAll(db.logId, {
      filter: {
        or: [
          { property: "Week Of", date: { on_or_after: daysAgo(HISTORY_DAYS) } },
          { property: "Status", select: { equals: "Never" } }
        ]
      },
      sorts: [{ property: "Week Of", direction: "descending" }]
    }),
    loadWeek(db.weeksId, weekOf)
  ]);
  // Last week's "use up" list, for "left from last week?" on the Plan tab.
  let lastWeek = null;
  if (isDate(weekOf)) {
    const d = new Date(weekOf + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() - 7);
    const rows = await N.queryAll(db.weeksId, { filter: { property: "Week Of", date: { equals: d.toISOString().slice(0, 10) } } });
    if (rows.length) { const pw = N.weekFromPage(rows[0]); lastWeek = { weekOf: pw.weekOf, useUp: pw.useUp, have: pw.have }; }
  }
  return {
    configured: true,
    ai: Boolean(process.env.ANTHROPIC_API_KEY),
    ideas: ideaPages.map(N.ideaFromPage).filter((m) => m.name),
    log: logPages.map(N.entryFromPage).filter((e) => e.name),
    week,
    lastWeek
  };
}

async function getPage(id) {
  return N.notion(`pages/${N.cleanId(id)}`);
}

async function updatePage(id, properties) {
  return N.notion(`pages/${N.cleanId(id)}`, { method: "PATCH", body: { properties } });
}

async function createPage(dbId, properties) {
  return N.notion("pages", { method: "POST", body: { parent: { database_id: dbId }, properties } });
}

const actions = {
  async saveWeek(db, b) {
    if (!isDate(b.weekOf)) throw badRequest("weekOf");
    const props = {
      Week: N.title(`Week of ${b.weekOf}`),
      "Week Of": N.date(b.weekOf),
      Have: N.list(b.have),
      "Use Up": N.list(b.useUp),
      Vibe: N.text(b.vibe),
      Staples: N.list(b.staples),
      Meats: N.list(b.meats),
      Dislikes: N.list(b.dislikes),
      Wants: N.list(b.wants),
      "Taco Night": N.text(["on", "off", "skip"].includes(b.tacoNight) ? b.tacoNight : "on"),
      "Saved Per Week": { number: Number.isFinite(+b.savedPerWeek) ? +b.savedPerWeek : 2 }
    };
    const rows = await N.queryAll(db.weeksId, { filter: { property: "Week Of", date: { equals: b.weekOf } } });
    const page = rows.length ? await updatePage(rows[0].id, props) : await createPage(db.weeksId, props);
    return { week: N.weekFromPage(page) };
  },

  async addToWeek(db, b) {
    if (!isDate(b.weekOf) || !b.meal || !b.meal.name) throw badRequest("meal");
    const page = await createPage(
      db.logId,
      N.entryProperties(b.meal, { "Week Of": N.date(b.weekOf), Status: N.select("Planned") })
    );
    return { entry: N.entryFromPage(page) };
  },

  async removeFromWeek(db, b) {
    await N.notion(`pages/${N.cleanId(b.entryId)}`, { method: "PATCH", body: { archived: true } });
    return { removedId: N.cleanId(b.entryId) };
  },

  async moveToWeek(db, b) {
    if (!isDate(b.weekOf)) throw badRequest("weekOf");
    const page = await updatePage(b.entryId, { "Week Of": N.date(b.weekOf) });
    return { entry: N.entryFromPage(page) };
  },

  async block(db, b) {
    const meal = b.meal || {};
    if (meal.ideaId) {
      const page = await updatePage(meal.ideaId, { "Never Suggest": { checkbox: true } });
      return { idea: N.ideaFromPage(page) };
    }
    if (!meal.name) throw badRequest("meal");
    const page = await createPage(
      db.logId,
      N.entryProperties(meal, {
        "Week Of": isDate(b.weekOf) ? N.date(b.weekOf) : N.date(null),
        Status: N.select("Never")
      })
    );
    return { entry: N.entryFromPage(page) };
  },

  async cooked(db, b) {
    const rating = N.RATINGS.includes(b.rating) ? b.rating : null;
    const cookedOn = isDate(b.cookedOn) ? b.cookedOn : new Date().toISOString().slice(0, 10);
    const before = N.entryFromPage(await getPage(b.entryId));
    let ideaId = before.ideaId;
    let idea = null;

    if (ideaId) {
      const current = N.ideaFromPage(await getPage(ideaId));
      const props = { "Last Made": N.date(cookedOn) };
      if (before.status !== "Cooked") props["Times Made"] = { number: (current.timesMade || 0) + 1 };
      if (rating === "Loved") props.Favorite = { checkbox: true };
      if (rating === "Not again") props["Never Suggest"] = { checkbox: true };
      idea = N.ideaFromPage(await updatePage(ideaId, props));
    } else if (rating === "Loved") {
      idea = await createIdeaFromEntry(db, before, cookedOn);
      ideaId = idea.id;
    }

    const props = { Status: N.select("Cooked"), "Cooked On": N.date(cookedOn), Rating: N.select(rating) };
    if (ideaId && !before.ideaId) props["Meal Idea"] = { relation: [{ id: ideaId }] };
    const entry = N.entryFromPage(await updatePage(b.entryId, props));
    return { entry, idea };
  },

  async favorite(db, b) {
    const before = N.entryFromPage(await getPage(b.entryId));
    if (before.ideaId) {
      const idea = N.ideaFromPage(await updatePage(before.ideaId, { Favorite: { checkbox: Boolean(b.value) } }));
      return { entry: before, idea };
    }
    if (!b.value) return { entry: before, idea: null };
    const idea = await createIdeaFromEntry(db, before, before.status === "Cooked" ? before.cookedOn : null);
    const entry = N.entryFromPage(await updatePage(b.entryId, { "Meal Idea": { relation: [{ id: idea.id }] } }));
    return { entry, idea };
  },

  // A new idea they'd like to try some other week: add it to Meal Ideas, tagged "To try".
  async saveIdea(db, b) {
    const meal = b.meal || {};
    if (!meal.name) throw badRequest("meal");
    const existing = await N.queryAll(db.ideasId, { filter: { property: "Name", title: { equals: meal.name } } });
    if (existing.length) return { idea: N.ideaFromPage(existing[0]) };
    const extra = { Tags: { multi_select: [{ name: "To try" }] } };
    // Passed on this week, so it rotates back in a few weeks rather than next week.
    if (isDate(b.passedOn)) extra["Last Passed"] = N.date(b.passedOn);
    const page = await createPage(db.ideasId, N.ideaProperties(meal, extra));
    return { idea: N.ideaFromPage(page) };
  },

  // Change (or clear) the side served with a planned dinner.
  // Taco night: change the kind of tacos and what's needed for them.
  async updateEntry(db, b) {
    const props = {};
    if (b.name) props.Name = N.title(String(b.name).slice(0, 200));
    if (Array.isArray(b.ingredients)) props.Ingredients = N.list(b.ingredients.map(String).slice(0, 30));
    const page = await updatePage(b.entryId, props);
    return { entry: N.entryFromPage(page) };
  },

  async setSide(db, b) {
    const page = await updatePage(b.entryId, {
      Side: N.text(String(b.side || "").slice(0, 400)),
      "Side Ingredients": N.list((b.sideIngredients || []).map(String).slice(0, 20))
    });
    return { entry: N.entryFromPage(page) };
  },

  // Save the leftover plan picked after cooking a dinner.
  async setLeftover(db, b) {
    const page = await updatePage(b.entryId, { "Leftover Idea": N.text(String(b.idea || "").slice(0, 400)) });
    return { entry: N.entryFromPage(page) };
  },

  // "Not this week" on a saved meal: remember it so it rotates to the back for a while.
  async passed(db, b) {
    const page = await updatePage(b.ideaId, { "Last Passed": N.date(isDate(b.date) ? b.date : new Date().toISOString().slice(0, 10)) });
    return { idea: N.ideaFromPage(page) };
  },

  async favoriteIdea(db, b) {
    const page = await updatePage(b.ideaId, { Favorite: { checkbox: Boolean(b.value) } });
    return { idea: N.ideaFromPage(page) };
  }
};

async function createIdeaFromEntry(db, entry, cookedOn) {
  const extra = { Favorite: { checkbox: true } };
  if (cookedOn) {
    extra["Last Made"] = N.date(cookedOn);
    extra["Times Made"] = { number: 1 };
  }
  const page = await createPage(db.ideasId, N.ideaProperties(entry, extra));
  return N.ideaFromPage(page);
}

function badRequest(field) {
  const e = new Error(`Missing or invalid ${field}`);
  e.status = 400;
  return e;
}

module.exports = async (req, res) => {
  if (!checkPasscode(req, res)) return;
  if (!process.env.NOTION_TOKEN) {
    res.status(200).json({ configured: false, ai: Boolean(process.env.ANTHROPIC_API_KEY) });
    return;
  }
  try {
    if (req.method === "GET") {
      const weekOf = req.query && req.query.weekOf;
      if (!isDate(weekOf)) throw badRequest("weekOf");
      res.status(200).json(await getState(weekOf));
      return;
    }
    if (req.method === "POST") {
      const body = readBody(req);
      const fn = actions[body.action];
      if (!fn) throw badRequest("action");
      const db = await N.ensureSchema();
      res.status(200).json(await fn(db, body));
      return;
    }
    res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    res.status(err.status === 400 ? 400 : 500).json({ error: err.message });
  }
};
