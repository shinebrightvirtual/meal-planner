// POST /api/suggest -> new dinner ideas from Claude, found with web search.
const { checkPasscode, readBody } = require("./_auth");

const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-6";
const MAX_CONTINUATIONS = 4;

const strList = (v, max = 40, len = 80) =>
  (Array.isArray(v) ? v : [])
    .map((s) => String(s).trim().slice(0, len))
    .filter(Boolean)
    .slice(0, max);

function buildPrompt(b) {
  const have = strList(b.have);
  const useUp = strList(b.useUp);
  const exclude = strList(b.exclude, 120);
  const needLeftovers = strList(b.needLeftovers, 10, 120);
  const count = Math.min(Math.max(parseInt(b.count, 10) || 5, 1), 8);
  const vibe = String(b.vibe || "").slice(0, 400);
  const month = String(b.month || "").slice(0, 20);

  return `You're helping a two-person household plan weeknight dinners. They find it hard to think of what sounds good, so they'll say yes or no to each idea you give.

Find ${count} dinner ideas for this week.

What they have at home: ${have.length ? have.join(", ") : "nothing specific"}
Use up this week (priority — these will spoil): ${useUp.length ? useUp.join(", ") : "nothing specific"}
This week's vibe: ${vibe || "no preference"}
Month: ${month || "unknown"}
Don't suggest any of these (already planned, recently eaten, or rejected): ${exclude.length ? exclude.join("; ") : "none"}

Guidelines:
- Easy to medium effort, weeknight friendly, leaning healthy but satisfying. No allergies to avoid.
- Favor ideas that use the "use up" items first, then the "have" items. Not every idea needs to use them, but most should.
- Match the vibe (e.g. soups when it's cold, lighter food in summer, comfort food if asked).
- Vary the proteins and cuisines across the ideas.
- Use web search to find a real, well-reviewed recipe for each idea. Only give a recipeUrl you actually saw in search results; otherwise use null.
- For each dinner, give a leftover remix: a DIFFERENT meal for the next day made from the leftovers (e.g. roast chicken -> chicken quesadillas), not just reheating.
- "ingredients" is a shopping list for the dinner: 4-12 items, no quantities, skip salt, pepper, water and cooking oil.
- "extraIngredients" is only what the leftover remix needs beyond the leftovers themselves.
${needLeftovers.length ? `\nAlso write a leftover remix for each of these saved meals: ${needLeftovers.join("; ")}.\n` : ""}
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
      "recipeSource": "Site name" or null,
      "leftover": { "idea": "Name of the next-day remix", "extraIngredients": ["Tortillas"] }
    }
  ],
  "leftovers": { "<saved meal name>": { "idea": "...", "extraIngredients": ["..."] } }
}`;
}

async function callClaude(prompt) {
  const messages = [{ role: "user", content: prompt }];
  for (let i = 0; i <= MAX_CONTINUATIONS; i++) {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 6000,
        tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 5 }],
        messages
      })
    });
    const data = await r.json();
    if (!r.ok) {
      throw new Error((data.error && data.error.message) || `Claude API error ${r.status}`);
    }
    if (data.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: data.content });
      continue;
    }
    const content = data.content || [];
    let lastTool = -1;
    content.forEach((c, idx) => {
      if (c.type === "server_tool_use" || c.type === "web_search_tool_result") lastTool = idx;
    });
    return content
      .slice(lastTool + 1)
      .filter((c) => c.type === "text")
      .map((c) => c.text)
      .join("");
  }
  throw new Error("Claude took too long searching. Try again.");
}

function parseJson(raw) {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : raw;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("Claude didn't return any ideas. Try again.");
  return JSON.parse(body.slice(start, end + 1));
}

const GROUPS = ["protein", "starch", "veg", "fruit", "dairy"];

function normalize(parsed) {
  const suggestions = (Array.isArray(parsed.suggestions) ? parsed.suggestions : [])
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
      leftoverIdea: s.leftover && s.leftover.idea ? String(s.leftover.idea).slice(0, 200) : "",
      leftoverIngredients: strList(s.leftover && s.leftover.extraIngredients, 10)
    }));
  const leftovers = {};
  if (parsed.leftovers && typeof parsed.leftovers === "object") {
    for (const [name, v] of Object.entries(parsed.leftovers)) {
      if (v && v.idea) {
        leftovers[name] = { idea: String(v.idea).slice(0, 200), extraIngredients: strList(v.extraIngredients, 10) };
      }
    }
  }
  return { suggestions, leftovers };
}

module.exports = async (req, res) => {
  if (!checkPasscode(req, res)) return;
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    res.status(200).json({ configured: false, suggestions: [], leftovers: {} });
    return;
  }
  try {
    const raw = await callClaude(buildPrompt(readBody(req)));
    res.status(200).json({ configured: true, ...normalize(parseJson(raw)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports.buildPrompt = buildPrompt;
module.exports.parseJson = parseJson;
module.exports.normalize = normalize;
