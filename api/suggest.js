// POST /api/suggest                      -> new dinner ideas (Claude + web search)
// POST /api/suggest {mode:"leftovers"}   -> ways to use up leftovers from a cooked dinner
const { checkPasscode, readBody } = require("./_auth");
const { callClaude, parseJson, strList } = require("./_claude");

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

  return `You're helping a two-person household plan weeknight dinners. They find it hard to think of what sounds good, so they'll say yes or no to each idea you give.

Find ${count} dinner ideas for this week.

What they have at home: ${have.length ? have.join(", ") : "nothing specific"}
Use up this week (priority — these will spoil): ${useUp.length ? useUp.join(", ") : "nothing specific"}
Already being used up by dinners they picked (don't build dishes around these — they'd have to buy more): ${alreadyUsed.length ? alreadyUsed.join(", ") : "none"}
This week's vibe: ${vibe || "no preference"}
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
- Match the vibe (e.g. soups when it's cold, lighter food in summer, comfort food if asked).
- Vary the proteins and cuisines across the ideas.
- Use web search to find a real, well-reviewed recipe for each idea. Only give a recipeUrl you actually saw in search results; otherwise use null.
- "ingredients" is a shopping list for the dinner: 4-12 items, no quantities, skip salt, pepper, water and cooking oil.

Reply with only JSON, no other text, in exactly this shape:
{
  "suggestions": [
    {
      "name": "Short dish name",
      "why": "One friendly sentence on why it fits this week (mention items it uses or the vibe).",
      "effort": "easy" | "medium" | "hard",
      "uses": ["only items from their have / use-up lists that this dish uses"],
      "ingredients": ["Chicken thighs", "Lemon", "..."],
      "foodGroups": ["protein", "starch", "veg", "fruit", "dairy"],
      "recipeUrl": "https://..." or null,
      "recipeSource": "Site name" or null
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
      recipeSource: s.recipeSource ? String(s.recipeSource).slice(0, 60) : null
    }));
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
    const raw = await callClaude(dinnerPrompt(body), { search: true, maxTokens: 6000 });
    res.status(200).json({ configured: true, suggestions: normalizeDinners(parseJson(raw)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
