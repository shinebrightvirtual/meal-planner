// Shared Notion helpers for the API routes. Files starting with "_" are not
// exposed as routes by Vercel.

const NOTION_VERSION = "2022-06-28";
const DEFAULT_IDEAS_DB = "3bd698d5a9c080d5ab2ffb8a60bfcce9";
const LOG_TITLE = "Meal Log";
const WEEKS_TITLE = "Weekly Plans";
const FOOD_GROUPS = ["Protein", "Starch", "Veg", "Fruit", "Dairy"];
const EFFORTS = ["Easy", "Medium", "Hard"];
const RATINGS = ["Loved", "Fine", "Not again"];

const cleanId = (id) => String(id || "").replace(/-/g, "").trim();
const titleCase = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function notion(path, { method = "GET", body } = {}) {
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(`https://api.notion.com/v1/${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${process.env.NOTION_TOKEN}`,
        "Notion-Version": NOTION_VERSION,
        "Content-Type": "application/json"
      },
      body: body ? JSON.stringify(body) : undefined
    });
    if (r.status === 429 && attempt < 3) {
      await sleep(Number(r.headers.get("retry-after") || 1) * 1000);
      continue;
    }
    const text = await r.text();
    const data = text ? JSON.parse(text) : {};
    if (!r.ok) {
      const err = new Error(`Notion ${method} ${path} failed (${r.status}): ${data.message || text}`);
      err.status = r.status;
      throw err;
    }
    return data;
  }
}

async function queryAll(dbId, body = {}) {
  let results = [];
  let cursor;
  do {
    const data = await notion(`databases/${dbId}/query`, {
      method: "POST",
      body: { ...body, page_size: 100, ...(cursor ? { start_cursor: cursor } : {}) }
    });
    results = results.concat(data.results);
    cursor = data.has_more ? data.next_cursor : undefined;
  } while (cursor);
  return results;
}

// ---------- property readers / writers ----------
const readTitle = (p) => ((p && p.title) || []).map((t) => t.plain_text).join("");
const readText = (p) => ((p && p.rich_text) || []).map((t) => t.plain_text).join("");
const readMulti = (p) => ((p && p.multi_select) || []).map((o) => o.name);
const readSelect = (p) => (p && p.select && p.select.name) || null;
const readDate = (p) => (p && p.date && p.date.start) || null;
const readList = (p) => splitList(readText(p));

function splitList(str) {
  return String(str || "")
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const text = (s) => ({ rich_text: s ? [{ type: "text", text: { content: String(s).slice(0, 2000) } }] : [] });
const list = (arr) => text((arr || []).join(", "));
const title = (s) => ({ title: [{ type: "text", text: { content: String(s || "Untitled").slice(0, 200) } }] });
const date = (d) => ({ date: d ? { start: d } : null });
const select = (name) => ({ select: name ? { name } : null });

function multiOptions(arr) {
  const seen = new Set();
  const out = [];
  for (const raw of arr || []) {
    const name = String(raw).replace(/,/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);
    const key = name.toLowerCase();
    if (name && !seen.has(key)) {
      seen.add(key);
      out.push({ name });
    }
  }
  return { multi_select: out.slice(0, 30) };
}

// ---------- schema provisioning ----------
let schemaPromise = null;

function ensureSchema() {
  if (!schemaPromise) {
    schemaPromise = provision().catch((e) => {
      schemaPromise = null;
      throw e;
    });
  }
  return schemaPromise;
}

async function provision() {
  const ideasId = cleanId(process.env.NOTION_DATABASE_ID || DEFAULT_IDEAS_DB);
  const ideasDb = await notion(`databases/${ideasId}`);

  const wanted = {
    Favorite: { checkbox: {} },
    Meal: { multi_select: { options: [{ name: "Dinner", color: "red" }] } },
    Link: { rich_text: {} },
    "Key Ingredients": { multi_select: {} },
    "Food Groups": { multi_select: { options: FOOD_GROUPS.map((name) => ({ name })) } },
    Effort: { select: { options: EFFORTS.map((name) => ({ name })) } },
    "Leftover Idea": { rich_text: {} },
    "Leftover Ingredients": { rich_text: {} },
    "Last Made": { date: {} },
    "Times Made": { number: { format: "number" } },
    "Never Suggest": { checkbox: {} },
    "Last Passed": { date: {} }
  };
  const missing = {};
  for (const [name, def] of Object.entries(wanted)) {
    if (!ideasDb.properties[name]) missing[name] = def;
  }
  if (Object.keys(missing).length) {
    await notion(`databases/${ideasId}`, { method: "PATCH", body: { properties: missing } });
  }

  let logId = cleanId(process.env.MEAL_LOG_DATABASE_ID);
  let weeksId = cleanId(process.env.WEEKLY_PLANS_DATABASE_ID);
  if (!logId || !weeksId) {
    if (!ideasDb.parent || ideasDb.parent.type !== "page_id") {
      throw new Error(
        "Couldn't find the page that holds your Meal Ideas database. Set MEAL_LOG_DATABASE_ID and WEEKLY_PLANS_DATABASE_ID instead."
      );
    }
    const parentId = ideasDb.parent.page_id;
    let children;
    try {
      children = await childDatabases(parentId);
    } catch (e) {
      if (e.status === 404 || e.status === 403) {
        throw new Error(
          'Notion integration can see the Meal Ideas database but not the page around it. In Notion, open the "Meal Ideas" page, then ··· → Connections, and add your integration there.'
        );
      }
      throw e;
    }
    if (!logId) logId = children[LOG_TITLE] || (await createLogDb(parentId, ideasId));
    if (!weeksId) weeksId = children[WEEKS_TITLE] || (await createWeeksDb(parentId));
  }
  // Fields added after the first version of the app.
  const weeksDb = await notion(`databases/${weeksId}`);
  const logDb = await notion(`databases/${logId}`);
  const logAdds = {};
  if (!logDb.properties.Side) logAdds.Side = { rich_text: {} };
  if (!logDb.properties["Side Ingredients"]) logAdds["Side Ingredients"] = { rich_text: {} };
  if (Object.keys(logAdds).length) {
    await notion(`databases/${logId}`, { method: "PATCH", body: { properties: logAdds } });
  }
  const weekAdds = {};
  if (!weeksDb.properties.Meats) weekAdds.Meats = { rich_text: {} };
  if (!weeksDb.properties.Dislikes) weekAdds.Dislikes = { rich_text: {} };
  if (!weeksDb.properties["Taco Night"]) weekAdds["Taco Night"] = { rich_text: {} };
  if (!weeksDb.properties.Wants) weekAdds.Wants = { rich_text: {} };
  if (Object.keys(weekAdds).length) {
    await notion(`databases/${weeksId}`, { method: "PATCH", body: { properties: weekAdds } });
  }
  return { ideasId, logId, weeksId };
}

async function childDatabases(pageId) {
  const found = {};
  let cursor;
  do {
    const data = await notion(`blocks/${pageId}/children?page_size=100${cursor ? `&start_cursor=${cursor}` : ""}`);
    for (const b of data.results) {
      if (b.type === "child_database" && !b.archived && !found[b.child_database.title]) {
        found[b.child_database.title] = cleanId(b.id);
      }
    }
    cursor = data.has_more ? data.next_cursor : undefined;
  } while (cursor);
  return found;
}

async function createLogDb(parentId, ideasId) {
  const db = await notion("databases", {
    method: "POST",
    body: {
      parent: { type: "page_id", page_id: parentId },
      title: [{ type: "text", text: { content: LOG_TITLE } }],
      properties: {
        Name: { title: {} },
        "Week Of": { date: {} },
        Status: {
          select: {
            options: [
              { name: "Planned", color: "blue" },
              { name: "Cooked", color: "green" },
              { name: "Never", color: "gray" }
            ]
          }
        },
        "Cooked On": { date: {} },
        Rating: {
          select: {
            options: [
              { name: "Loved", color: "pink" },
              { name: "Fine", color: "yellow" },
              { name: "Not again", color: "red" }
            ]
          }
        },
        Effort: { select: { options: EFFORTS.map((name) => ({ name })) } },
        Ingredients: { rich_text: {} },
        "Leftover Idea": { rich_text: {} },
        "Leftover Ingredients": { rich_text: {} },
        Side: { rich_text: {} },
        "Side Ingredients": { rich_text: {} },
        Why: { rich_text: {} },
        Recipe: { url: {} },
        "Food Groups": { multi_select: { options: FOOD_GROUPS.map((name) => ({ name })) } },
        Source: {
          select: {
            options: [
              { name: "Saved", color: "purple" },
              { name: "New idea", color: "orange" }
            ]
          }
        },
        "Meal Idea": { relation: { database_id: ideasId, single_property: {} } }
      }
    }
  });
  return cleanId(db.id);
}

async function createWeeksDb(parentId) {
  const db = await notion("databases", {
    method: "POST",
    body: {
      parent: { type: "page_id", page_id: parentId },
      title: [{ type: "text", text: { content: WEEKS_TITLE } }],
      properties: {
        Week: { title: {} },
        "Week Of": { date: {} },
        Have: { rich_text: {} },
        "Use Up": { rich_text: {} },
        Vibe: { rich_text: {} },
        Staples: { rich_text: {} },
        Meats: { rich_text: {} },
        Dislikes: { rich_text: {} },
        "Taco Night": { rich_text: {} },
        Wants: { rich_text: {} },
        "Saved Per Week": { number: { format: "number" } }
      }
    }
  });
  return cleanId(db.id);
}

// ---------- mapping ----------
function ideaFromPage(page) {
  const p = page.properties || {};
  const link = readText(p.Link);
  return {
    id: cleanId(page.id),
    name: readTitle(p.Name),
    ingredients: readMulti(p["Key Ingredients"]),
    comp: readMulti(p["Food Groups"]).map((s) => s.toLowerCase()),
    effort: (readSelect(p.Effort) || "Medium").toLowerCase(),
    mealTypes: readMulti(p.Meal).map((s) => s.toLowerCase()),
    tags: readMulti(p.Tags),
    favorite: Boolean(p.Favorite && p.Favorite.checkbox),
    neverSuggest: Boolean(p["Never Suggest"] && p["Never Suggest"].checkbox),
    lastMade: readDate(p["Last Made"]),
    lastPassed: readDate(p["Last Passed"]),
    timesMade: (p["Times Made"] && p["Times Made"].number) || 0,
    leftoverIdea: readText(p["Leftover Idea"]),
    leftoverIngredients: readList(p["Leftover Ingredients"]),
    recipe: /^https?:\/\//.test(link) ? link : null
  };
}

function entryFromPage(page) {
  const p = page.properties || {};
  const rel = (p["Meal Idea"] && p["Meal Idea"].relation) || [];
  return {
    id: cleanId(page.id),
    name: readTitle(p.Name),
    weekOf: readDate(p["Week Of"]),
    status: readSelect(p.Status) || "Planned",
    cookedOn: readDate(p["Cooked On"]),
    rating: readSelect(p.Rating),
    effort: (readSelect(p.Effort) || "Medium").toLowerCase(),
    ingredients: readList(p.Ingredients),
    leftoverIdea: readText(p["Leftover Idea"]),
    leftoverIngredients: readList(p["Leftover Ingredients"]),
    side: readText(p.Side),
    sideIngredients: readList(p["Side Ingredients"]),
    why: readText(p.Why),
    recipe: (p.Recipe && p.Recipe.url) || null,
    comp: readMulti(p["Food Groups"]).map((s) => s.toLowerCase()),
    source: readSelect(p.Source) || "New idea",
    ideaId: rel.length ? cleanId(rel[0].id) : null
  };
}

function weekFromPage(page) {
  const p = page.properties || {};
  return {
    id: cleanId(page.id),
    weekOf: readDate(p["Week Of"]),
    have: readList(p.Have),
    useUp: readList(p["Use Up"]),
    vibe: readText(p.Vibe),
    staples: readList(p.Staples),
    meats: p.Meats ? readList(p.Meats) : [],
    dislikes: p.Dislikes ? readList(p.Dislikes) : [],
    tacoNight: (p["Taco Night"] && readText(p["Taco Night"])) || "on",
    wants: p.Wants ? readList(p.Wants) : [],
    savedPerWeek: p["Saved Per Week"] && p["Saved Per Week"].number != null ? p["Saved Per Week"].number : 2
  };
}

function entryProperties(meal, extra = {}) {
  const props = {
    Name: title(meal.name),
    Effort: select(EFFORTS.includes(titleCase(meal.effort)) ? titleCase(meal.effort) : "Medium"),
    Ingredients: list(meal.ingredients),
    "Leftover Idea": text(meal.leftoverIdea),
    "Leftover Ingredients": list(meal.leftoverIngredients),
    Side: text(meal.side),
    "Side Ingredients": list(meal.sideIngredients),
    Why: text(meal.why),
    Recipe: { url: /^https?:\/\//.test(meal.recipe || "") ? meal.recipe : null },
    "Food Groups": multiOptions((meal.comp || []).map(titleCase).filter((g) => FOOD_GROUPS.includes(g))),
    Source: select(meal.source === "Saved" ? "Saved" : "New idea")
  };
  if (meal.ideaId) props["Meal Idea"] = { relation: [{ id: meal.ideaId }] };
  return { ...props, ...extra };
}

function ideaProperties(meal, extra = {}) {
  return {
    Name: title(meal.name),
    Meal: multiOptions(["Dinner"]),
    "Key Ingredients": multiOptions(meal.ingredients),
    "Food Groups": multiOptions((meal.comp || []).map(titleCase).filter((g) => FOOD_GROUPS.includes(g))),
    Effort: select(EFFORTS.includes(titleCase(meal.effort)) ? titleCase(meal.effort) : "Medium"),
    Link: text(meal.recipe || ""),
    "Leftover Idea": text(meal.leftoverIdea),
    "Leftover Ingredients": list(meal.leftoverIngredients),
    ...extra
  };
}

module.exports = {
  notion,
  queryAll,
  ensureSchema,
  ideaFromPage,
  entryFromPage,
  weekFromPage,
  entryProperties,
  ideaProperties,
  text,
  list,
  title,
  date,
  select,
  cleanId,
  RATINGS
};
