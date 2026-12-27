// POST /api/recipe {name, url, ingredients}
// Returns a printable recipe: read from the recipe page when it has one, otherwise
// (or when the site blocks us) a simple version written by Claude.
const { checkPasscode, readBody } = require("./_auth");
const { callClaude, parseJson, strList } = require("./_claude");

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

function safeUrl(raw) {
  let u;
  try {
    u = new URL(String(raw || ""));
  } catch (e) {
    return null;
  }
  if (!/^https?:$/.test(u.protocol)) return null;
  const host = u.hostname.toLowerCase();
  // Only public sites: no local names or raw IP addresses.
  if (!host.includes(".") || host === "localhost" || /^[\d.]+$/.test(host) || host.includes(":") || /\.(local|internal)$/.test(host)) {
    return null;
  }
  return u.toString();
}

const decode = (s) =>
  String(s || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const isRecipe = (node) => {
  const t = node && node["@type"];
  return t === "Recipe" || (Array.isArray(t) && t.includes("Recipe"));
};

function findRecipe(node) {
  if (!node || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const n of node) {
      const r = findRecipe(n);
      if (r) return r;
    }
    return null;
  }
  if (isRecipe(node)) return node;
  if (node["@graph"]) return findRecipe(node["@graph"]);
  if (node.mainEntity) return findRecipe(node.mainEntity);
  return null;
}

function steps(instr) {
  const out = [];
  const walk = (x) => {
    if (!x) return;
    if (typeof x === "string") {
      decode(x)
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((s) => out.push(s));
    } else if (Array.isArray(x)) x.forEach(walk);
    else if (x.itemListElement) walk(x.itemListElement);
    else if (x.text) out.push(decode(x.text));
    else if (x.name) out.push(decode(x.name));
  };
  walk(instr);
  return out.filter(Boolean).slice(0, 40);
}

function minutes(iso) {
  const m = String(iso || "").match(/P(?:\d+D)?T?(?:(\d+)H)?(?:(\d+)M)?/);
  if (!m || (!m[1] && !m[2])) return null;
  const total = (+m[1] || 0) * 60 + (+m[2] || 0);
  return total ? (total >= 60 ? `${Math.floor(total / 60)} hr ${total % 60 ? `${total % 60} min` : ""}`.trim() : `${total} min`) : null;
}

function fromHtml(html, url) {
  const blocks = html.match(/<script[^>]*application\/ld\+json[^>]*>[\s\S]*?<\/script>/gi) || [];
  for (const block of blocks) {
    const json = block.replace(/^<script[^>]*>/i, "").replace(/<\/script>$/i, "").trim();
    let data;
    try {
      data = JSON.parse(json);
    } catch (e) {
      continue;
    }
    const r = findRecipe(data);
    if (!r) continue;
    const ingredients = (Array.isArray(r.recipeIngredient) ? r.recipeIngredient : []).map(decode).filter(Boolean);
    const method = steps(r.recipeInstructions);
    if (!ingredients.length || !method.length) continue;
    const agg = r.aggregateRating || {};
    const rating = parseFloat(agg.ratingValue);
    const reviews = parseInt(agg.ratingCount || agg.reviewCount, 10);
    const yieldText = Array.isArray(r.recipeYield) ? r.recipeYield[r.recipeYield.length - 1] : r.recipeYield;
    return {
      title: decode(r.name),
      ingredients: ingredients.slice(0, 60),
      steps: method,
      servings: yieldText ? decode(String(yieldText)) : null,
      time: minutes(r.totalTime) || minutes(r.cookTime),
      source: new URL(url).hostname.replace(/^www\./, ""),
      url,
      written: false,
      rating: Number.isFinite(rating) ? Math.round(rating * 100) / 100 : null,
      reviews: Number.isFinite(reviews) ? reviews : null
    };
  }
  return null;
}

async function fetchRecipe(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const r = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml", "Accept-Language": "en-US,en;q=0.9" },
      redirect: "follow",
      signal: ctrl.signal
    });
    if (!r.ok) return null;
    const html = (await r.text()).slice(0, 3000000);
    return fromHtml(html, r.url || url);
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function writeRecipe(name, ingredients) {
  const prompt = `Write a simple, reliable home recipe for "${name}" for 2 people with enough for leftovers (about 4 servings).${
    ingredients.length ? ` It should use: ${ingredients.join(", ")}.` : ""
  }
Keep it weeknight friendly. Give quantities in US measurements.

Reply with only JSON, no other text:
{"title": "...", "servings": "4 servings", "time": "40 min", "ingredients": ["1 lb ground beef", "..."], "steps": ["...", "..."]}`;
  const r = parseJson(await callClaude(prompt, { maxTokens: 1500 }));
  return {
    title: String(r.title || name).slice(0, 120),
    ingredients: strList(r.ingredients, 40, 160),
    steps: strList(r.steps, 25, 600),
    servings: r.servings ? String(r.servings).slice(0, 40) : null,
    time: r.time ? String(r.time).slice(0, 40) : null,
    source: null,
    url: null,
    written: true
  };
}

module.exports = async (req, res) => {
  if (!checkPasscode(req, res)) return;
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }
  const b = readBody(req);
  const name = String(b.name || "").slice(0, 120);
  if (!name) {
    res.status(400).json({ error: "Missing name" });
    return;
  }
  try {
    const url = safeUrl(b.url);
    const found = url ? await fetchRecipe(url) : null;
    if (found) {
      res.status(200).json({ recipe: found });
      return;
    }
    if (!process.env.ANTHROPIC_API_KEY) {
      res.status(200).json({ recipe: null, link: url });
      return;
    }
    const written = await writeRecipe(name, strList(b.ingredients));
    res.status(200).json({ recipe: { ...written, url, blocked: Boolean(url) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports.fromHtml = fromHtml;
module.exports.fetchRecipe = fetchRecipe;
module.exports.safeUrl = safeUrl;
