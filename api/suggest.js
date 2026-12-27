// POST /api/suggest                      -> new dinner ideas (Claude + web search)
// POST /api/suggest {mode:"leftovers"}   -> ways to use up leftovers from a cooked dinner
const { checkPasscode, readBody } = require("./_auth");
const { callClaude, parseJson, strList } = require("./_claude");
const { fetchRecipe, safeUrl } = require("./recipe");

const MIN_RATING = 4.3;
const MIN_REVIEWS = 10;

const GROUPS = ["protein", "starch", "veg", "fruit", "dairy"];

function dinnerPrompt(b) {
  const have = strList(b.have);
  const useUp = strList(b.useUp);
  const alreadyUsed = strList(b.alreadyUsed);
  const exclude = strList(b.exclude, 120);
  const count = Math.min(Math.max(parseInt(b.count, 10) || 5, 1), 8);
  const vibe = String(b.vibe || "").slice(0, 400);
  const month = String(b.month || "").slice(0, 20);
  const dislikes = strList(b.dislikes, 40);
  const direction = String(b.direction || "").slice(0, 300);
  const passed = strList(b.passed, 30, 120);
  const wants = strList(b.wants, 10, 120);

  return `You're helping a two-person household plan weeknight dinners. They find it hard to think of what sounds good, so they'll say yes or no to each idea you give.

Find ${count} dinner ideas for this week.

What they have at home: ${have.length ? have.join(", ") : "nothing specific"}
Use up this week (priority — these will spoil): ${useUp.length ? useUp.join(", ") : "nothing specific"}
Already being used up by dinners they picked (don't build dishes around these — they'd have to buy more): ${alreadyUsed.length ? alreadyUsed.join(", ") : "none"}
This week's vibe: ${vibe || "no preference"}${
    wants.length
      ? `
They specifically asked for: ${wants.join("; ")}. Put one dinner for each of these first. If it names a dish (like "salmon tortellini"), find a well-rated recipe for that dish; if it's an ingredient or a mood (like "something with steak" or "soup"), match it.`
      : ""
  }
Foods they don't like (never use these, even as a minor ingredient): ${dislikes.length ? dislikes.join(", ") : "none"}${
    direction
      ? `
They passed on a bunch of ideas (${passed.join("; ") || "several"}). Steer in this direction instead: ${direction}`
      : ""
  }
Month: ${month || "unknown"}
Don't suggest any of these (already planned, recently eaten, or rejected): ${exclude.length ? exclude.join("; ") : "none"}

Guidelines:
- Easy to medium effort, weeknight friendly, leaning healthy but satisfying. No allergies to avoid.
- Favor ideas that use the "use up" items first, then the "have" items. Not every idea needs to use them, but most should.
- Each "use up" item is enough for about one dinner, so use each one in at most one idea where you can.
- If they gave a direction, follow it closely, and make these clearly different from what they passed on.
- Every dinner needs a simple side — a vegetable, a salad, or a starch like rice, potatoes or bread — unless the dish is already a complete meal on its own with a protein, a vegetable AND a starch (soups, stews, casseroles, stir fry over rice, loaded bowls). For example, pesto chicken comes with roasted broccoli and orzo. If the main dish has no vegetable, the side must include one. Keep sides easy (10-20 minutes, or hands-off) and different from each other across the ideas.
- "foodGroups" describes the main dish only, not the side.
- Match the vibe (e.g. soups when it's cold, lighter food in summer, comfort food if asked).
- Vary the proteins and cuisines across the ideas.
- Use web search to find a real recipe for each idea that is rated ${MIN_RATING} stars or higher, with at least ${MIN_REVIEWS} reviews. Report the rating and review count you saw. Skip any idea where you can't find a recipe that meets this bar. Only give a recipeUrl you actually saw in search results.
- "ingredients" is a shopping list for the dinner: 4-12 items, no quantities, skip salt, pepper, water and cooking oil.

Reply with only JSON, no other text, in exactly this shape:
{
  "suggestions": [
    {
      "name": "Short dish name",
      "why": "Short and casual, under 12 words, like a friend texting. Say what it uses or why it fits. No dashes, no exclamation points, no words like perfect or delicious.",
      "effort": "easy" | "medium" | "hard",
      "uses": ["only items from their have / use-up lists that this dish uses"],
      "ingredients": ["Chicken thighs", "Lemon", "..."],
      "foodGroups": ["protein", "starch", "veg", "fruit", "dairy"],
      "recipeUrl": "https://..." or null,
      "recipeSource": "Site name" or null,
      "rating": 4.7,
      "reviews": 312,
      "side": {"name": "Roasted broccoli", "how": "One short sentence on how to make it.", "ingredients": ["Broccoli"], "foodGroups": ["veg"]} or null
    }
  ]
}`;
}

function normalizeDinners(parsed) {
  return (Array.isArray(parsed.suggestions) ? parsed.suggestions : [])
    .filter((s) => s && typeof s.name === "string" && s.name.trim())
    .map((s) => ({
      name: s.name.trim().slice(0, 120),
      why: String(s.why || "").slice(0, 400),
      effort: ["easy", "medium", "hard"].includes(String(s.effort).toLowerCase()) ? String(s.effort).toLowerCase() : "medium",
      uses: strList(s.uses, 20),
      ingredients: strList(s.ingredients, 20),
      comp: strList(s.foodGroups, 5).map((g) => g.toLowerCase()).filter((g) => GROUPS.includes(g)),
      recipe: /^https?:\/\//.test(String(s.recipeUrl || "")) ? String(s.recipeUrl) : null,
      recipeSource: s.recipeSource ? String(s.recipeSource).slice(0, 60) : null,
      rating: Number.isFinite(+s.rating) && +s.rating > 0 ? Math.round(+s.rating * 100) / 100 : null,
      reviews: Number.isFinite(+s.reviews) && +s.reviews > 0 ? Math.round(+s.reviews) : null,
      side:
        s.side && typeof s.side.name === "string" && s.side.name.trim()
          ? {
              name: s.side.name.trim().slice(0, 100),
              how: String(s.side.how || "").slice(0, 300),
              ingredients: strList(s.side.ingredients, 10),
              comp: strList(s.side.foodGroups, 5).map((g) => g.toLowerCase()).filter((g) => GROUPS.includes(g))
            }
          : null
    }));
}

// Check each recipe's real star rating on its page where we can; fall back to what
// Claude saw in search. Keep only recipes rated MIN_RATING or higher.
async function keepWellRated(list) {
  const checked = await Promise.all(
    list.map(async (s) => {
      const url = safeUrl(s.recipe);
      if (!url) return null;
      const page = await fetchRecipe(url);
      const rating = page && page.rating != null ? page.rating : s.rating;
      const reviews = page && page.rating != null ? page.reviews : s.reviews;
      return { ...s, rating, reviews, ratingChecked: Boolean(page && page.rating != null) };
    })
  );
  return checked.filter(
    (s) => s && s.rating != null && s.rating >= MIN_RATING && (s.reviews == null || s.reviews >= MIN_REVIEWS)
  );
}

// "Yes, but let's make chicken enchilada casserole": find a good recipe for their pick.
function variantPrompt(b) {
  const request = String(b.request || "").slice(0, 200);
  const base = String(b.base || "").slice(0, 120);
  const dislikes = strList(b.dislikes, 40);
  const have = strList(b.have);
  return `A two-person household was offered "${base}" for dinner and said: "Yes, but let's make ${request} instead."

Use web search to find 3 real, weeknight-friendly recipes for what they asked for. Each must be rated ${MIN_RATING} stars or higher with at least ${MIN_REVIEWS} reviews; report the rating and review count you saw. Only give recipe URLs you actually saw in search results.
Foods they don't like (never use): ${dislikes.length ? dislikes.join(", ") : "none"}
What they have at home: ${have.length ? have.join(", ") : "nothing specific"}
Include a simple side (vegetable, salad or starch) unless the dish is already a complete meal with a protein, a vegetable and a starch. "foodGroups" describes the main dish only.

Reply with only JSON, no other text:
{"suggestions": [{"name": "Short dish name", "why": "Short and casual, under 12 words.", "effort": "easy" | "medium" | "hard", "uses": [], "ingredients": ["..."], "foodGroups": ["protein"], "recipeUrl": "https://...", "recipeSource": "Site name", "rating": 4.8, "reviews": 950, "side": {"name": "...", "how": "...", "ingredients": ["..."], "foodGroups": ["veg"]} or null}]}`;
}

function leftoverPrompt(b) {
  const dish = String(b.dish || "").slice(0, 120);
  const ingredients = strList(b.ingredients);
  const have = strList(b.have);
  const avoid = strList(b.avoid, 20, 120);
  return `A two-person household cooked "${dish}"${ingredients.length ? ` (made with ${ingredients.join(", ")})` : ""} and has leftovers.

Give 3 different easy ways to turn the leftovers into a new meal — a lunch or a quick dinner — not just reheating it as-is.
Lean on everyday things most kitchens have${have.length ? `, plus what they have: ${have.join(", ")}` : ""}.
${avoid.length ? `They've already seen these ideas, so give different ones: ${avoid.join("; ")}.\n` : ""}
Reply with only JSON, no other text:
{"ideas": [{"name": "Short name", "how": "One or two sentences on how to make it."}]}`;
}

function normalizeLeftovers(parsed) {
  return (Array.isArray(parsed.ideas) ? parsed.ideas : [])
    .filter((i) => i && i.name)
    .slice(0, 4)
    .map((i) => ({ name: String(i.name).slice(0, 100), how: String(i.how || "").slice(0, 300) }));
}

module.exports = async (req, res) => {
  if (!checkPasscode(req, res)) return;
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    res.status(200).json({ configured: false, suggestions: [], ideas: [] });
    return;
  }
  try {
    const body = readBody(req);
    if (body.mode === "leftovers") {
      const raw = await callClaude(leftoverPrompt(body), { maxTokens: 900 });
      res.status(200).json({ configured: true, ideas: normalizeLeftovers(parseJson(raw)) });
      return;
    }
    if (body.mode === "variant") {
      if (!String(body.request || "").trim()) throw new Error("Tell us what you'd like to make.");
      const raw = await callClaude(variantPrompt(body), { search: true, maxTokens: 4000 });
      const good = await keepWellRated(normalizeDinners(parseJson(raw)));
      good.sort((a, b) => b.rating - a.rating || (b.reviews || 0) - (a.reviews || 0));
      if (!good.length) {
        res.status(200).json({ configured: true, suggestion: null, error: `Couldn't find a recipe rated ${MIN_RATING}★ or higher for that. Try wording it a little differently.` });
        return;
      }
      res.status(200).json({ configured: true, suggestion: good[0] });
      return;
    }
    const raw = await callClaude(dinnerPrompt(body), { search: true, maxTokens: 6000 });
    res.status(200).json({ configured: true, suggestions: await keepWellRated(normalizeDinners(parseJson(raw))) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
