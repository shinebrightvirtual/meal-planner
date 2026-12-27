// Dev server: serves the repo, runs the real /api handlers, and fakes Notion + Claude.
const http = require("http");
const fs = require("fs");
const path = require("path");
const url = require("url");

const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.argv[2] || 8935);
const calls = { notion: [], claude: [] };

// ---------------- fake Notion ----------------
let seq = 1;
const newId = () => "fake" + String(seq++).padStart(28, "0");
const dbs = {}; // id -> {id, parent, properties, title}
const pages = {}; // id -> {id, parent:{database_id}, properties, archived}
const children = { parentpage: [] };

const IDEAS = "3bd698d5a9c080d5ab2ffb8a60bfcce9";
dbs[IDEAS] = {
  id: IDEAS,
  parent: { type: "page_id", page_id: "parentpage" },
  properties: { Name: {}, Meal: {}, Tags: {}, Favorite: {}, Link: {}, "Key Ingredients": {}, "Food Groups": {}, Effort: {} }
};
children.parentpage.push({ type: "child_database", id: IDEAS, child_database: { title: "Meal Ideas (1)" }, archived: false });

const t = (s) => [{ type: "text", text: { content: s }, plain_text: s }];
const seedIdeas = [
  ["Baked ziti", ["Pasta", "Ground beef", "Marinara sauce", "Mozzarella cheese"], ["Starch", "Protein", "Dairy"], "Medium", ["Beef"], false],
  ["Beef stew", ["Beef chunks", "Potatoes", "Carrots", "Beef broth"], ["Protein", "Starch", "Veg"], "Medium", ["Beef", "Soup"], false],
  ["Tacos", ["Ground beef", "Taco shells", "Cheese", "Lettuce", "Tomato"], ["Protein", "Starch", "Dairy", "Veg"], "Easy", ["Beef"], false],
  ["Chicken and Rice", ["Chicken breast", "Rice"], ["Protein", "Starch"], "Easy", ["Chicken"], true],
  ["Potstickers", ["Potstickers", "Soy sauce", "Sesame oil"], ["Protein", "Starch"], "Easy", ["Fast food"], true],
  ["Sausage soup", ["Sausage", "Potatoes", "Kale", "Chicken broth"], ["Protein", "Starch", "Veg"], "Medium", ["Pork", "Soup"], false],
  ["Chicken noodle soup", ["Chicken", "Egg noodles", "Carrots", "Celery", "Chicken broth"], ["Protein", "Starch", "Veg"], "Medium", ["Chicken", "Soup"], false],
  ["Mystery casserole", ["Chicken breast", "Cheese"], ["Protein", "Dairy"], "Medium", [], false]
];
const protein = (meal) => ({ multi_select: meal.map((name) => ({ name })) });
for (const [name, key, comp, effort, tags, fav] of seedIdeas) {
  const id = newId();
  pages[id] = {
    id, parent: { database_id: IDEAS }, archived: false,
    properties: {
      Name: { title: t(name) }, Meal: protein(["Dinner"]), Tags: protein(tags), Favorite: { checkbox: fav },
      Link: { rich_text: [] }, "Key Ingredients": protein(key), "Food Groups": protein(comp), Effort: { select: { name: effort } }
    }
  };
}
if (process.env.MORE_IDEAS) {
  for (let n = 1; n <= 10; n++) {
    const id = newId();
    pages[id] = { id, parent: { database_id: IDEAS }, archived: false, properties: {
      Name: { title: t("Saved dinner " + n) }, Meal: protein(["Dinner"]), Tags: protein([]), Favorite: { checkbox: false },
      Link: { rich_text: [] }, "Key Ingredients": protein(["Pork chops"]), "Food Groups": protein(["Protein", "Starch", "Veg"]), Effort: { select: { name: "Easy" } } } };
  }
}
// A breakfast-only item that must never be suggested for dinner.
pages[newId()] = { id: "x", parent: { database_id: IDEAS }, archived: false, properties: { Name: { title: t("Protein Balls") }, Meal: protein(["Snack", "Breakfast"]) } };

function toRead(props) {
  const out = {};
  for (const [k, v] of Object.entries(props || {})) {
    if (v && v.title) out[k] = { title: v.title.map((x) => ({ ...x, plain_text: x.text.content })) };
    else if (v && v.rich_text) out[k] = { rich_text: v.rich_text.map((x) => ({ ...x, plain_text: x.text.content })) };
    else out[k] = v;
  }
  return out;
}
const pageOut = (p) => ({ object: "page", id: p.id, archived: p.archived, properties: toRead(p.properties) });

function propValue(p, prop) {
  const v = p.properties[prop];
  if (!v) return null;
  if (v.date !== undefined) return v.date ? v.date.start : null;
  if (v.select !== undefined) return v.select ? v.select.name : null;
  return null;
}
function matches(p, f) {
  if (!f) return true;
  if (f.or) return f.or.some((x) => matches(p, x));
  if (f.and) return f.and.every((x) => matches(p, x));
  const val = propValue(p, f.property);
  if (f.date) {
    if (f.date.equals) return val === f.date.equals;
    if (f.date.on_or_after) return val != null && val >= f.date.on_or_after;
  }
  if (f.select) return val === f.select.equals;
  if (f.title) return ((p.properties[f.property] || {}).title || []).map((x) => x.text.content).join("") === f.title.equals;
  throw new Error("unsupported filter " + JSON.stringify(f));
}

function fakeNotion(method, p, body) {
  calls.notion.push(method + " " + p);
  let m;
  if ((m = p.match(/^databases\/(\w+)$/)) && method === "GET") return dbs[m[1]] || err(404);
  if ((m = p.match(/^databases\/(\w+)$/)) && method === "PATCH") {
    Object.assign(dbs[m[1]].properties, body.properties);
    return dbs[m[1]];
  }
  if (p === "databases" && method === "POST") {
    const id = newId();
    dbs[id] = { id, parent: body.parent, properties: body.properties, title: body.title[0].text.content };
    children[body.parent.page_id].push({ type: "child_database", id, child_database: { title: dbs[id].title }, archived: false });
    return dbs[id];
  }
  if ((m = p.match(/^blocks\/(\w+)\/children/))) {
    if (!children[m[1]]) return err(404);
    return { results: children[m[1]], has_more: false };
  }
  if ((m = p.match(/^databases\/(\w+)\/query$/))) {
    if (!dbs[m[1]]) return err(404);
    let rows = Object.values(pages).filter((pg) => pg.parent.database_id === m[1] && !pg.archived && matches(pg, body.filter));
    if (body.sorts) {
      const s = body.sorts[0];
      rows.sort((a, b) => String(propValue(b, s.property) || "").localeCompare(String(propValue(a, s.property) || "")) * (s.direction === "descending" ? 1 : -1));
    }
    if (body.page_size && body.page_size < rows.length) rows = rows.slice(0, body.page_size);
    return { results: rows.map(pageOut), has_more: false };
  }
  if (p === "pages" && method === "POST") {
    const id = newId();
    const dbId = body.parent.database_id;
    for (const k of Object.keys(body.properties)) {
      if (!dbs[dbId].properties[k]) return err(400, `Property ${k} not in database`);
    }
    pages[id] = { id, parent: { database_id: dbId }, archived: false, properties: body.properties };
    return pageOut(pages[id]);
  }
  if ((m = p.match(/^pages\/(\w+)$/))) {
    const pg = pages[m[1]];
    if (!pg) return err(404);
    if (method === "PATCH") {
      if (body.archived) pg.archived = true;
      Object.assign(pg.properties, body.properties || {});
    }
    return pageOut(pg);
  }
  return err(400, "unhandled " + method + " " + p);
}
function err(status, message) { return { __status: status, object: "error", message: message || "not found" }; }

// ---------------- fake Claude ----------------
function fakeClaude(body) {
  calls.claude.push(body);
  const prompt = body.messages[0].content;
  if (/has leftovers/.test(prompt)) {
    const round = /already seen/.test(prompt) ? 2 : 1;
    return { stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({ ideas: [
      { name: "Leftover idea A" + round, how: "Do thing A." }, { name: "Leftover idea B" + round, how: "Do thing B." }, { name: "Leftover idea C" + round, how: "Do thing C." }] }) }] };
  }
  if (/Yes, but let's make/.test(prompt)) {
    const want = prompt.match(/let's make (.*) instead/)[1];
    return { stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({ suggestions: [
      { name: "Meh " + want, why: "Low rated.", effort: "easy", ingredients: ["Chicken"], foodGroups: ["protein"], recipeUrl: "https://www.example-recipes.com/meh", rating: 4.0, reviews: 50 },
      { name: "Chicken enchilada casserole", why: "Layered and cheesy.", effort: "easy", ingredients: ["Chicken breast", "Tortillas", "Enchilada sauce", "Cheddar"], foodGroups: ["protein", "starch", "dairy"], recipeUrl: "https://www.example-recipes.com/enchilada", recipeSource: "Example Recipes", rating: 4.8, reviews: 900, side: { name: "Mexican street corn salad", how: "Toss corn with lime and cotija.", ingredients: ["Corn", "Cotija"], foodGroups: ["veg"] } }
    ] }) }] };
  }
  if (/Write a simple, reliable home recipe/.test(prompt)) {
    const name = prompt.match(/recipe for "([^"]+)"/)[1];
    return { stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({ title: name, servings: "4 servings", time: "30 min", ingredients: ["1 thing", "2 other things"], steps: ["Cook " + name + ".", "Serve."] }) }] };
  }
  if (body.messages.length === 1) {
    return {
      stop_reason: "pause_turn",
      content: [
        { type: "text", text: "Let me look for some {cozy} recipes." },
        { type: "server_tool_use", id: "srv1", name: "web_search", input: { query: "easy spinach soup" } }
      ]
    };
  }
  const needs = (prompt.match(/leftover remix for each of these saved meals: (.*)\.\n/) || [])[1];
  const leftovers = {};
  if (needs) needs.split("; ").forEach((n) => { leftovers[n] = { idea: n + " fried rice", extraIngredients: ["Rice"] }; });
  const json = {
    suggestions: [
      { name: "Tuscan white bean & spinach soup", why: "Uses up your spinach and fits soup weather.", effort: "easy", rating: 4.6, reviews: 300, uses: ["Spinach"], ingredients: ["Cannellini beans", "Spinach", "Chicken broth", "Parmesan", "Onion"], foodGroups: ["protein", "veg", "dairy"], recipeUrl: "https://www.example-recipes.com/tuscan-soup", recipeSource: "Example Recipes", leftover: { idea: "Bean & spinach quesadillas", extraIngredients: ["Tortillas", "Cheddar"] } },
      { name: "Beef & barley stew", rating: 4.5, reviews: 120, why: "Cozy and uses your ground beef.", effort: "medium", uses: ["Ground beef"], ingredients: ["Ground beef", "Pearl barley", "Carrots", "Beef broth"], foodGroups: ["protein", "starch", "veg"], recipeUrl: "https://www.example-recipes.com/blocked", leftover: { idea: "Stew-topped baked potatoes", extraIngredients: ["Russet potatoes"] } },
      { name: "Sheet-pan chicken & sweet potatoes", rating: 4.5, reviews: 120, why: "Easy cleanup for a busy night.", effort: "easy", uses: ["Spinach"], ingredients: ["Chicken thighs", "Sweet potatoes", "Spinach"], foodGroups: ["protein", "starch", "veg"], recipeUrl: "https://www.example-recipes.com/sheet-pan", side: { name: "Garlic bread", how: "Bake 10 minutes.", ingredients: ["French bread"], foodGroups: ["starch"] }, leftover: { idea: "Chicken & sweet potato hash", extraIngredients: ["Eggs"] } },
      { name: "Turkey chili", rating: 4.5, reviews: 120, why: "A big pot for a cold week.", effort: "easy", uses: [], ingredients: ["Ground turkey", "Kidney beans", "Diced tomatoes", "Onion", "Black pepper"], foodGroups: ["protein", "veg"], recipeUrl: "https://www.example-recipes.com/chili", leftover: { idea: "Chili mac", extraIngredients: ["Elbow pasta"] } },
      { name: "Shrimp tacos with slaw", rating: 4.5, reviews: 120, why: "Light and quick.", effort: "easy", uses: [], ingredients: ["Shrimp", "Corn tortillas", "Coleslaw mix", "Lime"], foodGroups: ["protein", "starch", "veg"], recipeUrl: null, leftover: { idea: "Shrimp fried rice", extraIngredients: ["Rice"] } }
    ],
    leftovers
  };
  if (process.env.MORE_IDEAS) {
    global.__round = (global.__round || 0) + 1;
    if (global.__round > 1) json.suggestions.forEach((x) => { x.name += " v" + global.__round; });
  }
  return {
    stop_reason: "end_turn",
    content: [
      { type: "server_tool_use", id: "srv2", name: "web_search", input: { query: "chili" } },
      { type: "web_search_tool_result", tool_use_id: "srv2", content: [] },
      { type: "text", text: "```json\n" + JSON.stringify(json, null, 2) + "\n```" }
    ]
  };
}

const realFetch = global.fetch;
global.fetch = async (input, init = {}) => {
  const u = String(input);
  const body = init.body ? JSON.parse(init.body) : undefined;
  if (u.startsWith("https://api.notion.com/v1/")) {
    if (!/^Bearer /.test(init.headers.Authorization)) throw new Error("missing auth");
    const out = fakeNotion(init.method || "GET", u.slice("https://api.notion.com/v1/".length), body);
    const status = out.__status || 200;
    return new Response(JSON.stringify(out), { status, headers: { "content-type": "application/json" } });
  }
  if (u.startsWith("https://www.example-recipes.com/")) {
    calls.sites = (calls.sites || []).concat(u);
    if (u.endsWith("/blocked")) return new Response("Forbidden", { status: 403 });
    const name = u.split("/").pop();
    const agg = name === "chili" ? { ratingValue: "4.1", ratingCount: "80" } : name === "meh" ? { ratingValue: "4.0", ratingCount: "50" } : { ratingValue: "4.72", ratingCount: "1450" };
    const ld = { "@context": "https://schema.org", "@graph": [{ "@type": "WebSite" }, { "@type": "Recipe", name, aggregateRating: agg, recipeYield: ["4", "4 servings"], totalTime: "PT45M",
      recipeIngredient: ["2 cans cannellini beans", "5 oz baby spinach", "4 cups chicken broth"],
      recipeInstructions: [{ "@type": "HowToStep", text: "Saute the onion." }, { "@type": "HowToStep", text: "Add beans &amp; broth; simmer 20 minutes." }] }] };
    return new Response(`<html><head><script type="application/ld+json">${JSON.stringify(ld)}</script></head><body>hi</body></html>`, { status: 200, headers: { "content-type": "text/html" } });
  }
  if (u === "https://api.anthropic.com/v1/messages") {
    await new Promise((r) => setTimeout(r, 400));
    return new Response(JSON.stringify(fakeClaude(body)), { status: 200, headers: { "content-type": "application/json" } });
  }
  return realFetch(input, init);
};

// ---------------- http ----------------
const handlers = { "/api/state": require(ROOT + "/api/state.js"), "/api/suggest": require(ROOT + "/api/suggest.js"), "/api/recipe": require(ROOT + "/api/recipe.js") };
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json", ".json": "application/json" };

http.createServer((req, res) => {
  const parsed = url.parse(req.url, true);
  if (parsed.pathname === "/__calls") {
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ calls, dbs, pages }));
    return;
  }
  const h = handlers[parsed.pathname];
  if (h) {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", async () => {
      req.query = parsed.query;
      req.body = raw ? JSON.parse(raw) : undefined;
      res.status = (code) => { res.statusCode = code; return res; };
      res.json = (obj) => { res.setHeader("content-type", "application/json"); res.end(JSON.stringify(obj)); };
      try { await h(req, res); } catch (e) { res.statusCode = 500; res.end(String(e.stack)); }
    });
    return;
  }
  const file = path.join(ROOT, parsed.pathname === "/" ? "index.html" : parsed.pathname);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.statusCode = 404; res.setHeader("content-type", "text/html"); res.end("not found"); return;
  }
  res.setHeader("content-type", types[path.extname(file)] || "application/octet-stream");
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log("listening", PORT));
