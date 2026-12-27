// Shared helpers for calling Claude. Files starting with "_" are not routes.

const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-6";
const MAX_CONTINUATIONS = 4;

async function callClaude(prompt, { search = false, maxTokens = 4000, maxUses = 5 } = {}) {
  const messages = [{ role: "user", content: prompt }];
  for (let i = 0; i <= MAX_CONTINUATIONS; i++) {
    const body = { model: MODEL, max_tokens: maxTokens, messages };
    if (search) body.tools = [{ type: "web_search_20250305", name: "web_search", max_uses: maxUses }];
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json"
      },
      body: JSON.stringify(body)
    });
    const data = await r.json();
    if (!r.ok) throw new Error((data.error && data.error.message) || `Claude API error ${r.status}`);
    if (data.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: data.content });
      continue;
    }
    // Only the text after the last search holds the final answer.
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
  if (start === -1 || end === -1) throw new Error("Claude didn't send back an answer. Try again.");
  return JSON.parse(body.slice(start, end + 1));
}

const strList = (v, max = 40, len = 80) =>
  (Array.isArray(v) ? v : [])
    .map((s) => String(s).trim().slice(0, len))
    .filter(Boolean)
    .slice(0, max);

module.exports = { callClaude, parseJson, strList };
