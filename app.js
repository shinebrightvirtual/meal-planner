(function () {
  "use strict";

  // =====================================================================
  // Data
  // =====================================================================
  var DEFAULT_MEATS = ["Chicken breast", "Chicken thighs", "Ground beef", "Steak", "Pork chops", "Pork tenderloin",
    "Sausage", "Ground turkey", "Bacon", "Ham", "Salmon", "Shrimp", "White fish", "Tofu"];
  var VIBE_CHIPS = ["Soup weather", "Comfort food", "Light & fresh", "Quick & easy", "Try something new", "Grill night", "Budget week"];
  var DEFAULT_STAPLES = ["Salt", "Pepper", "Olive oil", "Butter", "Garlic", "Flour", "Sugar", "Spices"];
  var TOTAL = 5;
  var STEER_AFTER = 12;
  var SAVED_PASS_LIMIT = 9; // saved meals in a row with no pick before switching to new recipes
  var ROTATE_DAYS = 28;     // how long a passed-on meal stays toward the back
  var DIRECTIONS = ["Lighter", "Heartier, comfort food", "Quicker & easier", "More veggies", "Mexican", "Italian", "Asian",
    "Mediterranean", "Something we've never made", "Fewer casseroles & pasta"];

  // Your 30 dinners, used when Notion isn't connected (and as leftover ideas for them when it is).
  var DEFAULT_IDEAS = [
    ["Baked ziti", ["Pasta","Ground beef","Marinara sauce","Mozzarella cheese"], ["starch","protein","dairy"], "medium", ["Beef"], "Baked ziti frittata", ["Eggs"]],
    ["Breakfast sandwiches", ["Eggs","Sausage","English muffin","Cheese"], ["protein","starch","dairy"], "easy", ["Fast food"], "Sausage & egg breakfast burritos", ["Tortillas"]],
    ["Ham and cheese sliders", ["Ham","Cheese","Slider buns"], ["protein","dairy","starch"], "easy", ["Fast food"], "Ham & cheese omelets", ["Eggs"]],
    ["Chicken and broccoli cheese casserole", ["Chicken breast","Broccoli","Cheese","Rice"], ["protein","veg","dairy","starch"], "medium", ["Chicken"], "Cheesy chicken & broccoli stuffed potatoes", ["Potatoes"]],
    ["Beef stew", ["Beef chunks","Potatoes","Carrots","Beef broth"], ["protein","starch","veg"], "medium", ["Beef","Soup"], "Beef stew pot pie with a biscuit top", ["Biscuits"]],
    ["Shrimp scampi over pasta", ["Shrimp","Pasta","Garlic","Butter"], ["protein","starch"], "medium", ["Fish"], "Shrimp scampi fried rice", ["Rice","Frozen peas"]],
    ["Philly cheesesteak sandwiches", ["Steak","Hoagie roll","Cheese","Peppers","Onions"], ["protein","starch","dairy","veg"], "medium", ["Beef"], "Cheesesteak quesadillas", ["Tortillas"]],
    ["Stir Fry", ["Chicken","Mixed vegetables","Soy sauce","Rice"], ["protein","veg","starch"], "easy", ["Chicken"], "Stir fry lettuce wraps", ["Butter lettuce"]],
    ["Beef and broccoli", ["Beef","Broccoli","Soy sauce","Rice"], ["protein","veg","starch"], "medium", ["Beef"], "Beef & broccoli fried rice", ["Eggs"]],
    ["Pork chops - air fryer", ["Pork chops","Seasoning"], ["protein"], "easy", ["Pork"], "Pork fried rice", ["Rice","Eggs","Frozen peas"]],
    ["Tacos", ["Ground beef","Taco shells","Cheese","Lettuce","Tomato"], ["protein","starch","dairy","veg"], "easy", ["Beef"], "Taco rice bowls", ["Rice","Black beans"]],
    ["Chicken wings", ["Chicken wings","Hot sauce","Butter"], ["protein"], "easy", ["Chicken"], "Buffalo chicken wraps", ["Tortillas","Ranch"]],
    ["Salmon and veggies", ["Salmon","Broccoli","Olive oil"], ["protein","veg"], "easy", ["Fish"], "Salmon rice bowls", ["Rice","Cucumber"]],
    ["Pork chops with white gravy", ["Pork chops","Flour","Milk"], ["protein","dairy"], "medium", ["Pork"], "Open-faced pork sandwiches with gravy", ["Bread"]],
    ["Chicken and Rice", ["Chicken breast","Rice"], ["protein","starch"], "easy", ["Chicken"], "Chicken burrito bowls", ["Black beans","Salsa"], true],
    ["Ribs", ["Pork ribs","BBQ sauce"], ["protein"], "medium", ["Pork"], "Pulled rib sandwiches with slaw", ["Buns","Coleslaw mix"]],
    ["Chicken noodle soup", ["Chicken","Egg noodles","Carrots","Celery","Chicken broth"], ["protein","starch","veg"], "medium", ["Chicken","Soup"], "Soup with grilled cheese for lunch", ["Bread","Cheese"]],
    ["Stuffed bell peppers", ["Bell peppers","Ground beef","Rice","Cheese"], ["veg","protein","starch","dairy"], "medium", ["Beef"], "Stuffed pepper soup", ["Beef broth","Diced tomatoes"]],
    ["Crab cake tortellini", ["Crab cakes","Cheese tortellini","Cream sauce"], ["protein","starch","dairy"], "medium", ["Fish"], "Tortellini pasta salad", ["Cherry tomatoes","Italian dressing"]],
    ["Grams mushroom chicken", ["Chicken breast","Mushrooms","Cream of mushroom soup","Rice"], ["protein","veg","starch"], "easy", ["Chicken"], "Creamy mushroom chicken over egg noodles", ["Egg noodles"]],
    ["Chicken Pot Pie", ["Chicken","Mixed vegetables","Pie crust","Cream sauce"], ["protein","veg","starch"], "medium", ["Chicken"], "Pot pie filling over biscuits", ["Biscuits"]],
    ["Steak and Potatoes", ["Steak","Potatoes","Butter"], ["protein","starch"], "medium", ["Beef"], "Steak & potato hash with eggs", ["Eggs"]],
    ["Beef country ribs and potatoes", ["Beef country ribs","Potatoes","Onions"], ["protein","starch","veg"], "medium", ["Beef"], "Shredded beef tacos", ["Tortillas","Salsa"]],
    ["Potstickers", ["Potstickers","Soy sauce","Sesame oil"], ["protein","starch"], "easy", ["Fast food"], "Potsticker soup", ["Chicken broth","Bok choy"], true],
    ["Steak salad", ["Steak","Lettuce","Tomato","Cheese"], ["protein","veg","dairy"], "easy", ["Beef"], "Steak fajita wraps", ["Tortillas","Peppers"]],
    ["Grilled chicken sandwich", ["Chicken breast","Bun","Lettuce","Tomato"], ["protein","starch","veg"], "easy", ["Chicken"], "Chicken Caesar salad", ["Romaine","Caesar dressing"]],
    ["Taco salad", ["Ground beef","Lettuce","Cheese","Tortilla chips","Tomato"], ["protein","veg","dairy","starch"], "easy", ["Beef"], "Taco-stuffed sweet potatoes", ["Sweet potatoes"]],
    ["Flounder", ["Flounder","Lemon","Butter"], ["protein"], "easy", ["Fish"], "Fish tacos", ["Tortillas","Cabbage"]],
    ["Sausage soup", ["Sausage","Potatoes","Kale","Chicken broth"], ["protein","starch","veg"], "medium", ["Pork","Soup"], "Soup with crusty bread for lunch", ["Crusty bread"]]
  ].map(function (r, i) {
    return {
      id: "local-idea-" + i, name: r[0], ingredients: r[1], comp: r[2], effort: r[3], tags: r[4],
      leftoverIdea: r[5], leftoverIngredients: r[6], favorite: Boolean(r[7]), mealTypes: ["dinner"],
      neverSuggest: false, lastMade: null, timesMade: 0, recipe: null
    };
  });
  var FALLBACK_LEFTOVERS = {};
  DEFAULT_IDEAS.forEach(function (m) {
    FALLBACK_LEFTOVERS[m.name.toLowerCase()] = { idea: m.leftoverIdea, extraIngredients: m.leftoverIngredients };
  });

  // Easy sides for dinners that aren't a full meal on their own.
  var SIDES = [
    ["Roasted broccoli", ["Broccoli"], ["veg"], "Toss with olive oil and salt; roast at 425°F for 18–20 minutes."],
    ["Garlic green beans", ["Green beans"], ["veg"], "Sauté in butter with garlic for 6–8 minutes."],
    ["Simple side salad", ["Lettuce", "Cucumber", "Cherry tomatoes"], ["veg"], "Toss with your favorite dressing."],
    ["Caesar salad", ["Romaine", "Caesar dressing", "Parmesan"], ["veg", "dairy"], "Chop the romaine and toss with dressing and parmesan."],
    ["Honey-glazed carrots", ["Carrots", "Honey"], ["veg"], "Simmer sliced carrots until tender, then glaze with butter and honey."],
    ["Roasted zucchini", ["Zucchini"], ["veg"], "Slice, toss with oil and parmesan; roast at 425°F for 15 minutes."],
    ["Sautéed spinach", ["Spinach"], ["veg"], "Wilt in a hot pan with olive oil and garlic, about 3 minutes."],
    ["Buttered corn", ["Corn"], ["veg"], "Warm frozen or canned corn with butter, salt and pepper."],
    ["Roasted asparagus", ["Asparagus"], ["veg"], "Roast with olive oil at 425°F for 10–12 minutes; finish with lemon."],
    ["Steamed peas", ["Frozen peas"], ["veg"], "Microwave or simmer 3–4 minutes; toss with butter."],
    ["Cucumber tomato salad", ["Cucumber", "Tomatoes", "Red onion"], ["veg"], "Chop and toss with olive oil, vinegar and salt."],
    ["Roasted Brussels sprouts", ["Brussels sprouts"], ["veg"], "Halve, toss with oil; roast at 425°F for 20–25 minutes."],
    ["Rice", ["Rice"], ["starch"], "Cook per the package — about 20 minutes, hands-off."],
    ["Roasted potatoes", ["Potatoes"], ["starch"], "Cube, toss with oil and seasoning; roast at 425°F for 30 minutes."],
    ["Mashed potatoes", ["Potatoes", "Milk"], ["starch", "dairy"], "Boil until tender, then mash with butter and milk."],
    ["Garlic bread", ["French bread"], ["starch"], "Spread with garlic butter; bake at 400°F for 10 minutes."],
    ["Buttered orzo", ["Orzo"], ["starch"], "Boil 8–9 minutes, drain, and toss with butter and parmesan."],
    ["Baked sweet potatoes", ["Sweet potatoes"], ["starch", "veg"], "Prick and bake at 400°F for 45 minutes, or microwave 8–10."],
    ["Couscous", ["Couscous"], ["starch"], "Pour boiling broth over it, cover 5 minutes, fluff."],
    ["Dinner rolls", ["Dinner rolls"], ["starch"], "Warm in the oven for a few minutes."]
  ].map(function (r) { return { name: r[0], ingredients: r[1], comp: r[2], how: r[3] }; });

  var VIBE_RULES = [
    { words: ["soup", "stew", "cold", "chilly", "cozy", "freez", "snow"], match: ["soup", "stew", "chili", "chowder", "bisque"] },
    { words: ["comfort", "cozy", "hearty"], match: ["casserole", "pot pie", "ziti", "gravy", "stew", "mac", "meatloaf", "potato", "lasagna", "mushroom"] },
    { words: ["light", "summer", "fresh", "healthy", "hot "], match: ["salad", "salmon", "flounder", "fish", "grilled", "veggies", "stir fry", "shrimp"] },
    { words: ["grill", "bbq", "cookout"], match: ["grill", "ribs", "steak", "wings", "bbq"] },
    { words: ["quick", "easy", "busy", "fast", "tired"], effort: "easy" }
  ];

  var GROCERY_CATEGORIES = [
    ["Meat & seafood", ["chicken","beef","pork","turkey","ham","bacon","sausage","shrimp","salmon","tuna","fish","flounder","cod","tilapia","crab","steak","ribs","chorizo","deli meat","cured meats","meatball","lamb","tofu"]],
    ["Produce", ["lettuce","romaine","spinach","kale","cabbage","broccoli","carrot","celery","onion","garlic","ginger","pepper","jalapeno","tomato","potato","zucchini","squash","mushroom","cucumber","avocado","lemon","lime","apple","banana","berr","grape","orange","cilantro","parsley","basil","herb","scallion","corn","peas","green bean","asparagus","bok choy","cauliflower","brussels","arugula","vegetables","salad","coleslaw","slaw"]],
    ["Dairy & eggs", ["cheese","milk","yogurt","butter","cream","sour cream","egg","parmesan","mozzarella","cheddar","feta","half and half"]],
    ["Bread & bakery", ["bread","bun","roll","tortilla","pita","naan","croissant","biscuit","english muffin","baguette","hoagie","taco shells"]],
    ["Frozen", ["frozen","potstickers","ice cream"]],
    ["Pantry", ["rice","pasta","noodle","tortellini","flour","broth","stock","chicken broth","beef broth","chicken stock","sauce","oil","vinegar","beans","black beans","canned","diced tomatoes","tomato paste","tomato soup","spice","seasoning","honey","sugar","oats","granola","cracker","chips","tortilla chips","salsa","dressing","ranch","peanut butter","soy","pie crust","cream of mushroom soup","lentil","quinoa","couscous","breadcrumb","panko","coconut milk","curry","chickpea","mayo","mustard","ketchup"]]
  ];
  var CATEGORY_ORDER = ["Produce", "Meat & seafood", "Dairy & eggs", "Bread & bakery", "Pantry", "Frozen", "Other"];
  var CATEGORY_LOOKUP = [];
  GROCERY_CATEGORIES.forEach(function (c) { c[1].forEach(function (w) { CATEGORY_LOOKUP.push([w, c[0]]); }); });
  CATEGORY_LOOKUP.sort(function (a, b) { return b[0].length - a[0].length; });

  // Words that don't change what an ingredient is, so "chicken" matches "chicken breast"
  // but "pepper" does not match "bell pepper" and "butter" does not match "peanut butter".
  var QUALIFIERS = ("fresh frozen boneless skinless breast thigh ground lean baby large small medium raw cooked shredded " +
    "grated sliced diced chopped minced whole extra virgin low sodium reduced fat organic block can canned jar bag bunch " +
    "head of a some leftover dried plain unsalted salted light kosher sea black fillet filet").split(" ");

  // =====================================================================
  // Small helpers
  // =====================================================================
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function uid(prefix) { return prefix + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function load(key, fallback) { try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } }
  function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
  function lc(s) { return String(s || "").trim().toLowerCase(); }
  function uniq(arr) {
    var seen = {}, out = [];
    (arr || []).forEach(function (x) { var k = lc(x); if (k && !seen[k]) { seen[k] = true; out.push(String(x).trim()); } });
    return out;
  }

  function isoLocal(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function parseIso(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(iso, n) { var d = parseIso(iso); d.setDate(d.getDate() + n); return isoLocal(d); }
  function thisMonday() {
    var d = new Date();
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return isoLocal(d);
  }
  function defaultWeekOf() {
    var d = new Date();
    var dow = d.getDay();
    d.setDate(d.getDate() - ((dow + 6) % 7));
    if (dow === 0 || dow >= 5) d.setDate(d.getDate() + 7); // Fri–Sun: plan the coming week
    return isoLocal(d);
  }
  var MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  function fmtShort(iso) { if (!iso) return ""; var d = parseIso(iso.slice(0, 10)); return MONTHS[d.getMonth()] + " " + d.getDate(); }
  function daysSince(iso) { if (!iso) return Infinity; return Math.round((parseIso(isoLocal(new Date())) - parseIso(iso.slice(0, 10))) / 86400000); }

  function seasonalVibe() {
    var m = new Date().getMonth();
    if (m === 11 || m <= 1) return "It's cold out — a soup or two and some cozy comfort food.";
    if (m <= 4) return "Spring — lighter meals with fresh veggies.";
    if (m <= 7) return "Summer — light, fresh, and grill-friendly. Nothing too heavy.";
    return "Fall — hearty and cozy, maybe a soup or chili.";
  }

  function singular(w) {
    if (w.length > 4 && /ies$/.test(w)) return w.slice(0, -3) + "y";
    if (w.length > 4 && /(oes|ches|shes|xes)$/.test(w)) return w.slice(0, -2);
    if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) return w.slice(0, -1);
    return w;
  }
  function tokens(s) {
    return lc(s).replace(/[^a-z\s]/g, " ").split(/\s+/).filter(Boolean).map(singular);
  }
  function onlyQualifiers(words) { return words.every(function (w) { return QUALIFIERS.indexOf(w) !== -1; }); }
  function sameThing(a, b) {
    var ta = tokens(a), tb = tokens(b);
    if (!ta.length || !tb.length) return false;
    var aInB = ta.every(function (w) { return tb.indexOf(w) !== -1; });
    var bInA = tb.every(function (w) { return ta.indexOf(w) !== -1; });
    if (aInB && onlyQualifiers(tb.filter(function (w) { return ta.indexOf(w) === -1; }))) return true;
    if (bInA && onlyQualifiers(ta.filter(function (w) { return tb.indexOf(w) === -1; }))) return true;
    return false;
  }
  function hits(list, ingredients) {
    return (list || []).filter(function (item) {
      return (ingredients || []).some(function (ing) { return sameThing(item, ing); });
    });
  }
  function categorize(name) {
    var l = lc(name);
    for (var i = 0; i < CATEGORY_LOOKUP.length; i++) if (l.indexOf(CATEGORY_LOOKUP[i][0]) !== -1) return CATEGORY_LOOKUP[i][1];
    return "Other";
  }
  function isBalanced(comp) {
    comp = comp || [];
    return comp.indexOf("protein") !== -1 && comp.indexOf("starch") !== -1 &&
      (comp.indexOf("veg") !== -1 || comp.indexOf("fruit") !== -1 || comp.indexOf("dairy") !== -1);
  }
  function balanceBadge(comp) {
    if (!comp || !comp.length) return "";
    if (isBalanced(comp)) return '<span class="badge balanced">✓ Balanced</span>';
    var missing = [];
    if (comp.indexOf("protein") === -1) missing.push("protein");
    if (comp.indexOf("starch") === -1) missing.push("starch");
    if (comp.indexOf("veg") === -1 && comp.indexOf("fruit") === -1 && comp.indexOf("dairy") === -1) missing.push("veg");
    return '<span class="badge missing">No ' + esc(missing.join(" or ")) + " — add a side</span>";
  }
  // ---------- sides ----------
  function hasGroup(comp, g) { return (comp || []).indexOf(g) !== -1; }
  function needsSide(comp) {
    comp = comp || [];
    if (!comp.length) return true;
    return !hasGroup(comp, "veg") || !hasGroup(comp, "starch");
  }
  function hashOf(str) { var h = 0; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0; return Math.abs(h); }
  function sideText(side) { return side ? side.name + (side.how ? " — " + side.how : "") : ""; }
  // Built-in sides that fill what the main is missing, favoring things to use up
  // and skipping anything you dislike or that's already in the main.
  function builtInSides(meal) {
    var comp = meal.comp || [];
    var needVeg = !hasGroup(comp, "veg"), needStarch = !hasGroup(comp, "starch");
    if (!comp.length) { needVeg = true; needStarch = false; }
    var ok = function (sd) {
      return !dislikedIn(sd).length && !sd.ingredients.some(function (i) { return hits(meal.ingredients || [], [i]).length; });
    };
    var veg = SIDES.filter(function (x) { return hasGroup(x.comp, "veg") && ok(x); });
    var starch = SIDES.filter(function (x) { return hasGroup(x.comp, "starch") && !hasGroup(x.comp, "veg") && ok(x); });
    var freeUse = S.week ? freeItems(S.week.useUp) : [];
    var order = function (list) {
      var seed = hashOf(lc(meal.name));
      return list.map(function (x, i) {
        return { x: x, k: -3 * hits(freeUse, x.ingredients).length + ((i + seed) % list.length) / 100 };
      }).sort(function (a, b) { return a.k - b.k; }).map(function (o) { return o.x; });
    };
    if (needVeg && needStarch) {
      var v = order(veg), st = order(starch), out = [];
      for (var i = 0; i < Math.min(v.length, 6); i++) {
        var sp = st[i % st.length];
        out.push({ name: v[i].name + " & " + sp.name.toLowerCase(), ingredients: v[i].ingredients.concat(sp.ingredients),
          comp: uniq(v[i].comp.concat(sp.comp)), how: v[i].name + ": " + v[i].how + " " + sp.name + ": " + sp.how });
      }
      return out;
    }
    if (needVeg) return order(veg);
    if (needStarch) return order(starch.concat(veg.filter(function (x) { return hasGroup(x.comp, "starch"); })));
    return [];
  }
  // A side you typed in: use the built-in one if it matches ("mashed potatoes"),
  // otherwise take your words as-is.
  function makeSide(text) {
    var t = lc(text);
    var known = SIDES.filter(function (x) { return lc(x.name) === t; })[0] ||
      SIDES.filter(function (x) { return t.indexOf(lc(x.name)) !== -1 || lc(x.name).indexOf(t) !== -1; })[0];
    if (known) return { name: known.name, ingredients: known.ingredients.slice(), comp: known.comp.slice(), how: known.how };
    var name = String(text).trim();
    name = name.charAt(0).toUpperCase() + name.slice(1);
    var starchy = /potato|rice|bread|roll|pasta|noodle|orzo|couscous|fries|tortilla|biscuit|quinoa|mac/.test(t);
    return { name: name, ingredients: [name], comp: [starchy ? "starch" : "veg"], how: "" };
  }

  function sideOptions(meal) {
    var list = [];
    if (meal.aiSide && !dislikedIn(meal.aiSide).length) list.push(meal.aiSide);
    if (!meal.aiSide && !needsSide(meal.comp)) return [];
    // Claude already judged this a full meal; only step in if it has no vegetable.
    if (!meal.aiSide && meal.raw && hasGroup(meal.comp, "veg")) return [];
    return list.concat(builtInSides(meal).filter(function (x) { return !list.length || lc(x.name) !== lc(list[0].name); }));
  }

  function stamp(effort) { var e = lc(effort) || "medium"; return '<span class="stamp ' + esc(e) + '">' + esc(e) + "</span>"; }
  function stars(m) {
    if (!m.rating) return "";
    var n = m.reviews ? (m.reviews >= 1000 ? (m.reviews / 1000).toFixed(1).replace(/\.0$/, "") + "k" : m.reviews) + " reviews" : "";
    return '<span class="small" title="Recipe rating">★ ' + Number(m.rating).toFixed(1) + (n ? " · " + n : "") + "</span>";
  }
  function recipeLink(m) {
    if (!m.recipe) return "";
    var host = m.recipeSource;
    if (!host) { try { host = new URL(m.recipe).hostname.replace(/^www\./, ""); } catch (e) { host = "recipe"; } }
    return '<a href="' + esc(m.recipe) + '" target="_blank" rel="noopener">Recipe on ' + esc(host) + " ↗</a>";
  }

  var toastTimer;
  function toast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2800);
  }

  // =====================================================================
  // Storage: Notion through /api/state, or this browser only
  // =====================================================================
  function PasscodeError() { this.passcode = true; }

  function api(path, opts) {
    opts = opts || {};
    var headers = { "Content-Type": "application/json" };
    var code = load("mp:passcode", "");
    if (code) headers["x-app-passcode"] = code;
    return fetch(path, { method: opts.method || "GET", headers: headers, body: opts.body ? JSON.stringify(opts.body) : undefined })
      .then(function (r) {
        if (r.status === 401) throw new PasscodeError();
        var type = r.headers.get("content-type") || "";
        if (type.indexOf("application/json") === -1) {
          var e = new Error("No app server here");
          e.noServer = true;
          throw e;
        }
        return r.json().then(function (data) {
          if (!r.ok) throw new Error(data.error || "Request failed");
          return data;
        });
      });
  }

  var Remote = {
    load: function (weekOf) { return api("/api/state?weekOf=" + encodeURIComponent(weekOf)); },
    act: function (action, body) {
      var payload = Object.assign({ action: action }, body);
      return api("/api/state", { method: "POST", body: payload });
    }
  };

  var Local = {
    data: function () {
      var d = load("mp:local", null);
      if (!d) d = { ideas: DEFAULT_IDEAS, log: [], weeks: {} };
      return d;
    },
    persist: function (d) { save("mp:local", d); },
    load: function (weekOf) {
      var d = this.data();
      var week = d.weeks[weekOf];
      if (!week) {
        var keys = Object.keys(d.weeks).sort();
        var prev = keys.length ? d.weeks[keys[keys.length - 1]] : null;
        week = { id: null, weekOf: weekOf, have: [], useUp: [], vibe: "", staples: prev ? prev.staples : null, meats: prev ? prev.meats || [] : [], dislikes: prev ? prev.dislikes || [] : [], tacoNight: prev && prev.tacoNight === "off" ? "off" : "on", savedPerWeek: prev ? prev.savedPerWeek : 2 };
      }
      var lw = d.weeks[addDays(weekOf, -7)];
      return Promise.resolve({ configured: false, ideas: d.ideas, log: d.log, week: week, lastWeek: lw ? { weekOf: lw.weekOf, useUp: lw.useUp || [], have: lw.have || [] } : null });
    },
    act: function (action, b) {
      var d = this.data();
      var find = function (list, id) { return list.filter(function (x) { return x.id === id; })[0]; };
      var res = {};
      var makeIdea = function (entry, cookedOn) {
        var idea = {
          id: uid("local-idea"), name: entry.name, ingredients: entry.ingredients || [], comp: entry.comp || [],
          effort: entry.effort || "medium", tags: [], mealTypes: ["dinner"], favorite: true, neverSuggest: false,
          lastMade: cookedOn || null, timesMade: cookedOn ? 1 : 0, leftoverIdea: entry.leftoverIdea || "",
          leftoverIngredients: entry.leftoverIngredients || [], recipe: entry.recipe || null
        };
        d.ideas.push(idea);
        return idea;
      };
      if (action === "saveWeek") {
        d.weeks[b.weekOf] = { id: "local-week-" + b.weekOf, weekOf: b.weekOf, have: b.have, useUp: b.useUp, vibe: b.vibe, staples: b.staples, meats: b.meats || [], dislikes: b.dislikes || [], tacoNight: b.tacoNight || "on", wants: b.wants || [], savedPerWeek: b.savedPerWeek };
        res.week = d.weeks[b.weekOf];
      } else if (action === "addToWeek") {
        var e = Object.assign({}, b.meal, { id: uid("local-entry"), weekOf: b.weekOf, status: "Planned", cookedOn: null, rating: null });
        d.log.unshift(e);
        res.entry = e;
      } else if (action === "removeFromWeek") {
        d.log = d.log.filter(function (x) { return x.id !== b.entryId; });
        res.removedId = b.entryId;
      } else if (action === "moveToWeek") {
        var mv = find(d.log, b.entryId); mv.weekOf = b.weekOf; res.entry = mv;
      } else if (action === "block") {
        if (b.meal.ideaId) { var bi = find(d.ideas, b.meal.ideaId); bi.neverSuggest = true; res.idea = bi; }
        else { var be = Object.assign({}, b.meal, { id: uid("local-entry"), weekOf: b.weekOf, status: "Never" }); d.log.unshift(be); res.entry = be; }
      } else if (action === "cooked") {
        var ce = find(d.log, b.entryId);
        var wasCooked = ce.status === "Cooked";
        ce.status = "Cooked"; ce.cookedOn = b.cookedOn; ce.rating = b.rating;
        if (ce.ideaId) {
          var ci = find(d.ideas, ce.ideaId);
          if (ci) {
            ci.lastMade = b.cookedOn;
            if (!wasCooked) ci.timesMade = (ci.timesMade || 0) + 1;
            if (b.rating === "Loved") ci.favorite = true;
            if (b.rating === "Not again") ci.neverSuggest = true;
            res.idea = ci;
          }
        } else if (b.rating === "Loved") {
          res.idea = makeIdea(ce, b.cookedOn); ce.ideaId = res.idea.id;
        }
        res.entry = ce;
      } else if (action === "favorite") {
        var fe = find(d.log, b.entryId);
        if (fe.ideaId) { var fi = find(d.ideas, fe.ideaId); if (fi) { fi.favorite = Boolean(b.value); res.idea = fi; } }
        else if (b.value) { res.idea = makeIdea(fe, fe.status === "Cooked" ? fe.cookedOn : null); fe.ideaId = res.idea.id; }
        res.entry = fe;
      } else if (action === "saveIdea") {
        var dup = d.ideas.filter(function (x) { return lc(x.name) === lc(b.meal.name); })[0];
        if (dup) res.idea = dup;
        else {
          res.idea = { id: uid("local-idea"), name: b.meal.name, ingredients: b.meal.ingredients || [], comp: b.meal.comp || [],
            effort: b.meal.effort || "medium", tags: ["To try"], mealTypes: ["dinner"], favorite: false, neverSuggest: false,
            lastMade: null, lastPassed: b.passedOn || null, timesMade: 0, leftoverIdea: "", leftoverIngredients: [], recipe: b.meal.recipe || null };
          d.ideas.push(res.idea);
        }
      } else if (action === "updateEntry") {
        var ue = find(d.log, b.entryId);
        if (b.name) ue.name = b.name;
        if (b.ingredients) ue.ingredients = b.ingredients;
        res.entry = ue;
      } else if (action === "setSide") {
        var se = find(d.log, b.entryId); se.side = b.side || ""; se.sideIngredients = b.sideIngredients || []; res.entry = se;
      } else if (action === "setLeftover") {
        var le = find(d.log, b.entryId); le.leftoverIdea = b.idea || ""; res.entry = le;
      } else if (action === "passed") {
        var pi = find(d.ideas, b.ideaId); if (pi) { pi.lastPassed = b.date; res.idea = pi; }
      } else if (action === "favoriteIdea") {
        var fav = find(d.ideas, b.ideaId); fav.favorite = Boolean(b.value); res.idea = fav;
      }
      this.persist(d);
      return Promise.resolve(JSON.parse(JSON.stringify(res)));
    }
  };

  // =====================================================================
  // App state
  // =====================================================================
  var S = {
    store: null,
    remote: false,
    ai: false,
    ideas: [],
    log: [],
    week: null,
    weekOf: load("mp:weekOf", null) || defaultWeekOf(),
    tab: "home",
    planMode: "inputs",
    planStep: 0,
    historyView: "cooked",
    weekView: "list",
    editMeats: false,
    recipes: {},
    deck: null,
    loading: true,
    error: null
  };
  if (S.weekOf < addDays(defaultWeekOf(), -28)) S.weekOf = defaultWeekOf();

  function weekEntries(weekOf) {
    var w = weekOf || S.weekOf;
    return S.log.filter(function (e) { return e.weekOf === w && e.status !== "Never"; });
  }
  // ---- Taco night: one dinner every week, already decided ----
  var TACO_WHY = "Taco night — every week.";
  var TACO_KINDS = [
    ["Ground turkey", ["Ground turkey", "Taco seasoning"]],
    ["Ground beef", ["Ground beef", "Taco seasoning"]],
    ["Pulled pork", ["Pork shoulder", "Onion", "Lime"]],
    ["Chicken", ["Chicken thighs", "Taco seasoning"]],
    ["Shrimp", ["Shrimp", "Cabbage", "Lime"]],
    ["Fish", ["White fish", "Cabbage", "Lime"]]
  ];
  function isTaco(e) { return Boolean(e) && e.why === TACO_WHY; }
  function tacoEntry() { return weekEntries().filter(isTaco)[0] || null; }
  function tacoKind(e) { return e ? e.name.replace(/\s*tacos?\s*$/i, "").trim() : ""; }
  function tacoKindItems(kind) {
    var k = TACO_KINDS.filter(function (x) { return lc(x[0]) === lc(kind); })[0];
    return k ? k[1] : (kind ? [kind] : []);
  }
  var tacoAdding = {};
  function ensureTacos() {
    var w = S.week;
    if (!S.store || !w || w.tacoNight !== "on" || tacoEntry() || tacoAdding[S.weekOf]) return;
    tacoAdding[S.weekOf] = true;
    // Start from the most recent taco night (same kind and list), or ground turkey.
    var last = S.log.filter(isTaco)[0];
    addCardToWeek({
      name: last ? last.name : "Ground turkey tacos",
      ingredients: [],
      why: TACO_WHY, source: "Saved", effort: "easy", comp: ["protein", "veg", "starch"], side: "", sideIngredients: []
    });
  }
  function setTacoKind(kind) {
    var e = tacoEntry();
    kind = String(kind || "").trim();
    if (!e || !kind) return;
    kind = kind.charAt(0).toUpperCase() + kind.slice(1);
    // Just the kind; you add what you need to the grocery list yourself.
    saveTaco(e, kind + " tacos", []);
  }
  function saveTaco(e, name, ingredients) {
    e.name = name; e.ingredients = ingredients;
    render();
    if (String(e.id).indexOf("tmp") === 0) return;
    act("updateEntry", { entryId: e.id, name: name, ingredients: ingredients }).then(render).catch(function () { loadWeek(); });
  }
  // ---- Dinners you already know you want this week ----
  function yourPicks() { return weekEntries().filter(function (e) { return e.why === PICK_WHY; }); }
  var PICK_WHY = "Your pick.";
  // "We want something with steak": one dinner should use it.
  function wants() { return (S.week && S.week.wants) || []; }
  var WANT_FILLER = ["something", "anything", "with", "some", "a", "an", "the", "night", "dinner", "meal", "please", "maybe", "food", "weather"];
  function usesFood(meal, item) {
    var words = tokens((meal.name || "") + " " + (meal.ingredients || []).join(" ") + " " + (meal.tags || []).join(" "));
    var t = tokens(item).filter(function (w) { return WANT_FILLER.indexOf(w) === -1; });
    return t.length && t.every(function (w) { return words.indexOf(w) !== -1; });
  }
  function wantMetBy(item) { return weekEntries().filter(function (e) { return !isTaco(e) && usesFood(e, item); })[0] || null; }
  function unmetWants() { return wants().filter(function (x) { return !wantMetBy(x); }); }
  function addOwnPick(name, meat) {
    name = String(name || "").trim();
    if (!name) return;
    name = name.charAt(0).toUpperCase() + name.slice(1);
    if (weekEntries().some(function (e) { return lc(e.name) === lc(name); })) { toast(name + " is already on this week"); return; }
    // Link it to what you have (so later suggestions know the salmon is spoken for).
    var have = (S.week.have || []).concat(S.week.useUp || []);
    var words = tokens(name);
    var ings = have.filter(function (h) { return tokens(h).some(function (t) { return words.indexOf(t) !== -1; }); });
    if (meat && !hits(ings, [meat]).length) ings.push(meat);
    var idea = S.ideas.filter(function (i) { return lc(i.name) === lc(name); })[0];
    addCardToWeek({
      name: idea ? idea.name : name, ingredients: idea && idea.ingredients.length ? idea.ingredients : ings,
      why: PICK_WHY, source: "Saved", ideaId: idea ? idea.id : null, recipe: idea ? idea.recipe : null,
      effort: "medium", comp: idea ? idea.comp || [] : [], side: "", sideIngredients: []
    });
    toast("Added " + name + " to this week");
  }
  function renderWantsStep() {
    var chips = wants().map(function (x) {
      var met = wantMetBy(x);
      return '<span class="chip on">' + (met ? "✓ " : "") + esc(x) + (met ? " <small>(" + esc(met.name) + ")</small>" : "") +
        ' <button class="x" data-remove-want="' + esc(x) + '" aria-label="Remove ' + esc(x) + '">×</button></span>';
    }).join("");
    return '<p class="hint">A dinner, an ingredient, or a mood.</p>' +
      (chips ? '<div class="chips" style="margin-bottom:0.6rem">' + chips + "</div>" : "") +
      '<form class="add-input" data-add="want"><input name="item" placeholder="e.g. salmon tortellini, soup, something with steak" autocomplete="off"><button class="btn small ghost">Add</button></form>';
  }

  function renderTacoCard() {
    var w = S.week, e = tacoEntry();
    if (w.tacoNight === "off") {
      return '<p class="hint">Taco night is off.</p><button class="btn small ghost" data-taco="toggle">Have tacos every week</button>';
    }
    if (!e) return '<p class="hint">No tacos this week.</p><button class="btn small ghost" data-taco="add">Add tacos back</button>';
    var kind = tacoKind(e);
    var kinds = TACO_KINDS.map(function (k) { return k[0]; });
    if (kind && !kinds.some(function (k) { return lc(k) === lc(kind); })) kinds.push(kind);
    return '<div class="chips">' + kinds.map(function (k) {
        var on = lc(k) === lc(kind);
        return '<button class="chip' + (on ? " on" : "") + '" data-taco-kind="' + esc(k) + '">' + (on ? "✓ " : "") + esc(k) + "</button>";
      }).join("") + "</div>" +
      '<form class="add-input" data-add="tacoKind"><input name="item" placeholder="Another kind" autocomplete="off"><button class="btn small ghost">Set</button></form>' +
      '<div class="step-links"><button class="link-btn" data-taco="skip">Skip tacos this week</button><button class="link-btn muted" data-taco="toggle">Stop every week</button></div>';
  }

  function ideaById(id) { return S.ideas.filter(function (i) { return i.id === id; })[0]; }
  function staples() { return S.week && S.week.staples ? S.week.staples : DEFAULT_STAPLES; }
  function dislikes() { return (S.week && S.week.dislikes) || []; }
  // "Beans" rules out kidney beans, cannellini beans, bean soup…
  function dislikedIn(meal) {
    var words = tokens((meal.name || "") + " " + (meal.ingredients || []).join(" "));
    return dislikes().filter(function (d) {
      var t = tokens(d);
      return t.length && t.every(function (w) { return words.indexOf(w) !== -1; });
    });
  }
  function isToTry(idea) { return (idea.tags || []).some(function (t) { return lc(t) === "to try"; }); }
  function meats() { return S.week && S.week.meats && S.week.meats.length ? S.week.meats : DEFAULT_MEATS; }
  function skippedKey() { return "mp:skipped:" + S.weekOf; }

  function applyResult(res) {
    if (!res) return;
    // Keep local edits made while a save was in flight; only take the record id.
    if (res.week && S.week && res.week.weekOf === S.weekOf) S.week.id = res.week.id;
    if (res.idea) {
      var found = false;
      S.ideas = S.ideas.map(function (i) { if (i.id === res.idea.id) { found = true; return res.idea; } return i; });
      if (!found) S.ideas.push(res.idea);
    }
    if (res.entry) {
      var hit = false;
      S.log = S.log.map(function (e) { if (e.id === res.entry.id) { hit = true; return res.entry; } return e; });
      if (!hit) S.log.unshift(res.entry);
    }
    if (res.removedId) S.log = S.log.filter(function (e) { return e.id !== res.removedId; });
  }

  function act(action, body) {
    return S.store.act(action, body).then(function (res) {
      applyResult(res);
      return res;
    }).catch(function (err) {
      if (err && err.passcode) { askPasscode(); throw err; }
      toast("Couldn't save: " + (err.message || "try again"));
      throw err;
    });
  }

  function loadWeek() {
    S.loading = true;
    S.error = null;
    S.deck = null;
    S.planMode = "inputs";
    S.planStep = 0;
    S.inputsOpen = false;
    render();
    return S.store.load(S.weekOf).then(function (data) {
      S.ideas = data.ideas || [];
      S.log = data.log || [];
      S.week = data.week;
      S.lastWeek = data.lastWeek || null;
      if (!S.week.staples) S.week.staples = DEFAULT_STAPLES.slice();
      if (S.week.savedPerWeek == null) S.week.savedPerWeek = 2;
      if (!S.week.tacoNight) S.week.tacoNight = "on";
      S.loading = false;
      ensureTacos();
      render();
    }).catch(function (err) {
      S.loading = false;
      if (err && err.passcode) { askPasscode(); return; }
      S.error = err.message || "Couldn't load your meals.";
      render();
    });
  }

  function start() {
    Remote.load(S.weekOf).then(function (data) {
      S.ai = Boolean(data.ai);
      if (data.configured) {
        S.store = Remote;
        S.remote = true;
        S.ideas = data.ideas; S.log = data.log; S.week = data.week; S.lastWeek = data.lastWeek || null;
        if (!S.week.staples) S.week.staples = DEFAULT_STAPLES.slice();
        if (!S.week.tacoNight) S.week.tacoNight = "on";
        S.loading = false;
        ensureTacos();
        render();
      } else {
        S.store = Local;
        loadWeek();
      }
    }).catch(function (err) {
      if (err && err.passcode) { S.store = Remote; S.remote = true; askPasscode(); return; }
      if (err && (err.noServer || err instanceof TypeError)) {
        S.store = Local;
        loadWeek();
        return;
      }
      S.store = Remote;
      S.remote = true;
      S.loading = false;
      S.error = err.message || "Couldn't reach Notion.";
      render();
    });
  }

  var saveTimer = null;
  function saveWeekNow() {
    clearTimeout(saveTimer);
    saveTimer = null;
    var w = S.week;
    return act("saveWeek", { weekOf: w.weekOf || S.weekOf, have: w.have, useUp: w.useUp, vibe: w.vibe, staples: w.staples, meats: w.meats || [], dislikes: w.dislikes || [], tacoNight: w.tacoNight || "on", wants: w.wants || [], savedPerWeek: w.savedPerWeek })
      .catch(function () {});
  }
  function saveWeekSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveWeekNow, 700);
  }

  // =====================================================================
  // Suggestions deck
  // =====================================================================
  function blockedNames() {
    var names = {};
    S.ideas.forEach(function (i) { if (i.neverSuggest) names[lc(i.name)] = true; });
    S.log.forEach(function (e) { if (e.status === "Never" || e.rating === "Not again") names[lc(e.name)] = true; });
    return names;
  }
  function recentNames(days) {
    var names = {};
    S.log.forEach(function (e) {
      if (e.status === "Cooked" && daysSince(e.cookedOn) <= days) names[lc(e.name)] = true;
    });
    return names;
  }

  function vibeScore(meal, vibe) {
    var text = lc(meal.name + " " + (meal.tags || []).join(" "));
    var v = " " + lc(vibe) + " ";
    var score = 0;
    VIBE_RULES.forEach(function (rule) {
      var triggered = rule.words.some(function (w) { return v.indexOf(w) !== -1; });
      if (!triggered) return;
      if (rule.effort && lc(meal.effort) === rule.effort) score += 2;
      if (rule.match && rule.match.some(function (m) { return text.indexOf(m) !== -1; })) score += 3;
    });
    return score;
  }

  // Things on hand are usually enough for one dinner. Once a picked dinner uses one,
  // it's "spoken for", so later suggestions don't count on it.
  function spokenFor() {
    var w = S.week, out = {};
    var home = (w.useUp || []).concat(w.have || []);
    weekEntries().slice().reverse().forEach(function (e) {
      hits(home, (e.ingredients || []).concat(e.sideIngredients || [])).forEach(function (item) {
        if (!out[lc(item)]) out[lc(item)] = e.name;
      });
    });
    return out;
  }
  function freeItems(list) {
    var used = spokenFor();
    return (list || []).filter(function (x) { return !used[lc(x)]; });
  }
  function conflictsFor(ingredients) {
    var used = spokenFor();
    var home = (S.week.useUp || []).concat(S.week.have || []);
    return hits(home, ingredients).filter(function (x) { return used[lc(x)]; })
      .map(function (x) { return { item: x, by: used[lc(x)] }; });
  }

  function savedCard(idea) {
    var w = S.week;
    var useHits = hits(freeItems(w.useUp), idea.ingredients);
    var haveHits = hits(freeItems(w.have), idea.ingredients);
    var why = [idea.favorite ? "A favorite" : isToTry(idea) && !idea.timesMade ? "On your to-try list" : "One of ours"];
    if (useHits.length) why.push("uses up your " + useHits.join(" & ").toLowerCase());
    else if (haveHits.length) why.push("uses the " + haveHits.join(" & ").toLowerCase() + " you have");
    if (idea.lastMade) why.push(daysSince(idea.lastMade) > 60 ? "last had " + fmtShort(idea.lastMade) : "had " + fmtShort(idea.lastMade));
    return {
      key: "saved:" + idea.id, source: "Saved", ideaId: idea.id, favorite: idea.favorite,
      name: idea.name, why: why.join(" · ") + ".", effort: idea.effort, comp: idea.comp,
      ingredients: idea.ingredients, uses: uniq(useHits.concat(haveHits)), useUpHits: useHits,
      conflicts: conflictsFor(idea.ingredients), recipe: idea.recipe, sideIndex: 0
    };
  }

  function aiCard(s) {
    var w = S.week;
    var all = (s.ingredients || []).concat(s.uses || []);
    var useHits = uniq(hits(freeItems(w.useUp), all));
    return {
      key: "new:" + lc(s.name), source: "New idea", ideaId: null, favorite: false, raw: s,
      name: s.name, why: s.why, effort: s.effort, comp: s.comp, ingredients: s.ingredients,
      uses: uniq(useHits.concat(hits(freeItems(w.have), all))), useUpHits: useHits,
      conflicts: conflictsFor(all), recipe: s.recipe, recipeSource: s.recipeSource, rating: s.rating, reviews: s.reviews,
      aiSide: s.side || null, sideIndex: 0
    };
  }

  // After a yes, re-check what's still on hand and push ideas that would need a second
  // head of broccoli (or pack of beef) to the back of the line.
  function refreshDeck() {
    var d = S.deck;
    if (!d) return;
    d.saved = rankSaved().filter(function (c) { return !d.shown[lc(c.name)]; });
    d.fresh = d.fresh.map(function (c) { var n = aiCard(c.raw); n.sideIndex = c.sideIndex; if (c.customSide !== undefined) n.customSide = c.customSide; return n; });
    d.fresh.sort(function (a, b) { return a.conflicts.length - b.conflicts.length; });
  }

  function rankSaved() {
    var blocked = blockedNames();
    var recent = recentNames(21);
    var inWeek = {};
    weekEntries().forEach(function (e) { inWeek[lc(e.name)] = true; if (e.ideaId) inWeek["id:" + e.ideaId] = true; });
    var skipped = load(skippedKey(), []);
    var w = S.week;
    var freeUse = freeItems(w.useUp), freeHave = freeItems(w.have);
    return S.ideas.filter(function (i) {
      var n = lc(i.name);
      var dinner = !i.mealTypes || !i.mealTypes.length || i.mealTypes.indexOf("dinner") !== -1;
      return dinner && !i.neverSuggest && !blocked[n] && !dislikedIn(i).length && !inWeek[n] && !inWeek["id:" + i.id] && !recent[n] &&
        skipped.indexOf(n) === -1 && !(i.lastMade && daysSince(i.lastMade) < 21) && !(tacoEntry() && /\btacos?\b/.test(n));
    }).map(function (i) {
      var score = (i.favorite ? 4 : 0) + 3 * hits(freeUse, i.ingredients).length + 2 * hits(freeHave, i.ingredients).length -
        3 * conflictsFor(i.ingredients).length +
        vibeScore(i, w.vibe + " " + ((S.deck && S.deck.direction) || "")) * (S.deck && S.deck.direction ? 2 : 1) +
        (isToTry(i) && !i.timesMade ? 2 : 0) +
        (unmetWants().some(function (x) { return usesFood(i, x); }) ? 10 : 0) -
        (i.lastPassed && daysSince(i.lastPassed) < ROTATE_DAYS ? 6 * (1 - daysSince(i.lastPassed) / ROTATE_DAYS) : 0) + (i.lastMade ? Math.min(daysSince(i.lastMade) / 30, 3) : 1.5) + Math.random() * 1.5;
      return { idea: i, score: score };
    }).sort(function (a, b) { return b.score - a.score; }).map(function (x) { return savedCard(x.idea); });
  }

  function quotas() {
    var entries = weekEntries();
    var picks = entries.filter(function (e) { return !isTaco(e); });
    var savedYes = picks.filter(function (e) { return e.source === "Saved"; }).length;
    var newYes = picks.length - savedYes;
    var savedTarget = S.ai ? S.week.savedPerWeek : TOTAL;
    return {
      need: Math.max(0, TOTAL - entries.length),
      savedLeft: Math.max(0, savedTarget - savedYes),
      newLeft: S.ai ? Math.max(0, (TOTAL - savedTarget) - newYes) : 0
    };
  }

  function startDeck() {
    initDeck();
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  // A week that already has dinners was planned once, so go straight to suggestions.
  function answeredBefore() {
    return !S.inputsOpen && weekEntries().some(function (e) { return !isTaco(e); }) && quotas().need > 0;
  }
  function initDeck() {
    S.deck = { saved: [], fresh: [], current: null, last: null, shown: {}, aiLoading: false, aiError: null, aiRounds: 0,
      dealt: 0, steer: false, direction: "", passed: [], savedPasses: 0, savedOff: false };
    S.deck.saved = rankSaved();
    S.planMode = "deck";
    if (S.ai) fetchIdeas();
    nextCard();
  }

  function nextCard() {
    var d = S.deck;
    var q = quotas();
    d.current = null;
    if (q.need === 0) return;
    // After a dozen ideas without filling the week, ask which way to go.
    if (d.dealt >= STEER_AFTER) { d.steer = true; return; }
    if (d.savedOff && S.ai) {
      if (d.fresh.length) d.current = d.fresh.shift();
      if (d.current) { d.dealt += 1; d.last = "new"; d.shown[lc(d.current.name)] = true; }
      if (!d.aiLoading && d.fresh.length < 2 && d.aiRounds < 4) fetchIdeas();
      return;
    }
    var pickNew = q.newLeft > 0 && d.fresh.length && (q.savedLeft === 0 || d.last === "saved" || !d.saved.length);
    if (pickNew) d.current = d.fresh.shift();
    else if (q.savedLeft > 0 && d.saved.length) d.current = d.saved.shift();
    else if (d.fresh.length) d.current = d.fresh.shift();
    else if (!S.ai && d.saved.length) d.current = d.saved.shift();
    else if (S.ai && d.saved.length && !d.aiLoading && (d.aiRounds >= 3 || d.aiError)) d.current = d.saved.shift();
    if (d.current) {
      d.dealt += 1;
      d.last = d.current.source === "Saved" ? "saved" : "new";
      d.shown[lc(d.current.name)] = true;
    }
    if (S.ai && !d.aiLoading && d.fresh.length < 2 && (q.newLeft > 0 || !d.saved.length) && d.aiRounds < 4) fetchIdeas();
  }

  function fetchIdeas() {
    var d = S.deck;
    if (!d || d.aiLoading) return;
    var q = quotas();
    var exclude = {};
    Object.keys(blockedNames()).forEach(function (n) { exclude[n] = true; });
    Object.keys(recentNames(28)).forEach(function (n) { exclude[n] = true; });
    Object.keys(d.shown).forEach(function (n) { exclude[n] = true; });
    weekEntries().forEach(function (e) { exclude[lc(e.name)] = true; });
    load(skippedKey(), []).forEach(function (n) { exclude[n] = true; });
    S.ideas.forEach(function (i) { exclude[lc(i.name)] = true; });
    var used = spokenFor();

    d.aiLoading = true;
    d.aiError = null;
    d.aiRounds += 1;
    var w = S.week;
    api("/api/suggest", {
      method: "POST",
      body: {
        have: freeItems(w.have), useUp: freeItems(w.useUp), vibe: w.vibe || "", wants: unmetWants(), month: MONTHS[new Date().getMonth()],
        alreadyUsed: (w.useUp || []).concat(w.have || []).filter(function (x) { return used[lc(x)]; }),
        count: Math.min(8, Math.max(d.savedOff ? q.need : q.newLeft, 1) + 3),
        dislikes: dislikes(), direction: d.direction, passed: d.direction ? d.passed.slice(-20) : [],
        exclude: Object.keys(exclude).slice(0, 120)
      }
    }).then(function (res) {
      if (S.deck !== d) return;
      d.aiLoading = false;
      (res.suggestions || []).forEach(function (s) {
        if (exclude[lc(s.name)] || d.shown[lc(s.name)]) return;
        if (d.fresh.some(function (c) { return lc(c.name) === lc(s.name); })) return;
        if (dislikedIn(s).length) return;
        if (tacoEntry() && /\btacos?\b/i.test(s.name || "")) return; // taco night already covers it
        d.fresh.push(aiCard(s));
      });
      var asked = function (c) { return unmetWants().some(function (x) { return usesFood(c, x); }) ? 0 : 1; };
      d.fresh.sort(function (a, b) { return asked(a) - asked(b) || a.conflicts.length - b.conflicts.length; });
      if (!d.current && !d.steer) nextCard();
      render();
    }).catch(function (err) {
      if (S.deck !== d) return;
      d.aiLoading = false;
      if (err && err.passcode) { askPasscode(); return; }
      d.aiError = err.message || "Couldn't get new ideas.";
      if (!d.current && !d.steer) nextCard();
      render();
    });
  }

  function steer(direction) {
    var d = S.deck;
    d.steer = false;
    d.dealt = 0;
    if (direction) d.direction = direction;
    if (direction) {
      if (d.current) { d.passed.push(d.current.name); d.current = null; }
      d.fresh = [];
      d.aiRounds = 0;
      d.saved = rankSaved().filter(function (c) { return !d.shown[lc(c.name)]; });
      if (S.ai) fetchIdeas();
    } else if (!d.current && S.ai) {
      d.aiRounds = 0;
      d.aiError = null;
      fetchIdeas();
    }
    if (!d.current) nextCard();
    render();
  }

  function addDislike(item) {
    var w = S.week;
    w.dislikes = uniq(dislikes().concat([item]));
    saveWeekNow();
    var d = S.deck;
    if (d) {
      d.saved = d.saved.filter(function (c) { return !dislikedIn(c).length; });
      d.fresh = d.fresh.filter(function (c) { return !dislikedIn(c).length; });
      if (d.current && dislikedIn(d.current).length) { d.passed.push(d.current.name); nextCard(); }
    }
    toast("No more " + item.toLowerCase());
    render();
  }

  function cardSide(c) {
    if (c.customSide !== undefined) return c.customSide;
    var opts = sideOptions(c);
    return opts.length ? opts[(c.sideIndex || 0) % opts.length] : null;
  }

  function mealPayload(c) {
    var side = c.side !== undefined ? null : cardSide(c);
    return {
      side: c.side !== undefined ? c.side : sideText(side),
      sideIngredients: c.side !== undefined ? (c.sideIngredients || []) : (side ? side.ingredients : []),
      name: c.name, ingredients: c.ingredients || [], leftoverIdea: "",
      leftoverIngredients: [], why: c.why || "", recipe: c.recipe || null,
      effort: c.effort || "medium", comp: c.comp || [], source: c.source, ideaId: c.ideaId || null
    };
  }

  function addCardToWeek(c) {
    var meal = mealPayload(c);
    var temp = Object.assign({}, meal, { id: uid("tmp"), weekOf: S.weekOf, status: "Planned", cookedOn: null, rating: null });
    S.log.unshift(temp);
    act("addToWeek", { weekOf: S.weekOf, meal: meal }).then(function (res) {
      S.log = S.log.filter(function (e) { return e.id !== temp.id || !res.entry; });
      render();
    }).catch(function () {
      S.log = S.log.filter(function (e) { return e.id !== temp.id; });
      render();
    });
  }

  function decide(choice) {
    var d = S.deck;
    var c = d && d.current;
    if (!c) return;
    // Passing on a new recipe for this week still keeps it on your list for later.
    if (choice === "skip" && c.source !== "Saved") choice = "later";
    if (choice === "yes") {
      addCardToWeek(c);
      if (quotas().need === 0) toast("That's all 5!");
      refreshDeck();
    } else if (choice === "later") {
      var meal = mealPayload(c);
      var sk = load(skippedKey(), []);
      sk.push(lc(c.name));
      save(skippedKey(), sk);
      act("saveIdea", { meal: meal, passedOn: isoLocal(new Date()) }).catch(function () {});
      toast("Saved for another week");
    } else if (choice === "skip") {
      var skipped = load(skippedKey(), []);
      skipped.push(lc(c.name));
      save(skippedKey(), skipped);
    } else if (choice === "never") {
      if (c.ideaId) { var i = ideaById(c.ideaId); if (i) i.neverSuggest = true; }
      act("block", { weekOf: S.weekOf, meal: mealPayload(c) }).catch(function () {});
      toast("Won't show " + c.name + " again");
    }
    if (choice !== "yes") d.passed.push(c.name);
    if (c.source === "Saved") {
      if (choice === "yes") d.savedPasses = 0;
      else {
        d.savedPasses += 1;
        if (choice === "skip" && c.ideaId) {
          var pi = ideaById(c.ideaId);
          if (pi) pi.lastPassed = isoLocal(new Date());
          act("passed", { ideaId: c.ideaId, date: isoLocal(new Date()) }).catch(function () {});
        }
        if (d.savedPasses >= SAVED_PASS_LIMIT && S.ai && !d.savedOff) {
          d.savedOff = true;
          d.dealt = 0;
          toast("Switching to new recipes");
        }
      }
    } else if (choice === "yes") {
      d.savedPasses = 0;
    }
    nextCard();
    render();
  }

  // =====================================================================
  // Rendering
  // =====================================================================
  function render() {
    var home = S.tab === "home";
    $("weekLabel").textContent = home ? "" : "Week of " + fmtShort(S.weekOf);
    $("prevWeek").style.visibility = $("nextWeek").style.visibility = home ? "hidden" : "";
    var dot = $("syncDot");
    dot.textContent = S.store ? (S.remote ? "● Synced with Notion" : "On this device only") : "";
    dot.className = "sync-dot" + (S.remote ? " on" : "");
    document.querySelectorAll(".tabbar button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-tab") === (S.tab === "plan" ? "home" : S.tab)); });
    ["home", "plan", "week", "groceries", "history"].forEach(function (t) { $("tab-" + t).hidden = S.tab !== t; });
    var n = weekEntries().length;
    var wc = $("weekCount");
    wc.hidden = !n;
    wc.textContent = n;

    var banner = $("globalBanner");
    if (S.error) {
      banner.innerHTML = '<div class="banner error"><b>Couldn\'t load your meals.</b> ' + esc(S.error) +
        ' <div style="margin-top:0.5rem"><button class="btn small" data-act="retry">Try again</button></div></div>';
    } else {
      banner.innerHTML = "";
    }
    var nav = $("weekNav");
    if (S.store && S.tab === "week" && S.weekView !== "recipes") {
      var now = thisMonday();
      var ahead = S.weekOf > now;
      var nextOf = addDays(S.weekOf, 7);
      nav.innerHTML = '<div class="week-nav">' +
        (ahead
          ? '<button class="btn ghost back" data-week-jump="' + now + '">← This week</button>' +
            '<button class="btn" data-week-jump="' + nextOf + '">Week of ' + esc(fmtShort(nextOf)) + " →</button>"
          : '<button class="btn" data-week-jump="' + nextOf + '">Plan next week (' + esc(fmtShort(nextOf)) + ") →</button>") +
        "</div>";
    } else {
      nav.innerHTML = "";
    }
    if (S.loading || !S.week) {
      $("tab-" + S.tab).innerHTML = S.error ? "" : '<div class="card loading-card"><div class="spinner"></div>Loading your meals…</div>';
      return;
    }
    if (S.tab === "home") renderHome();
    if (S.tab === "plan") renderPlan();
    if (S.tab === "week") renderWeek();
    if (S.tab === "groceries") renderGroceries();
    if (S.tab === "history") renderHistory();
  }

  // ---- Tonight ----
  function todayIso() { return isoLocal(new Date()); }
  function tonightKey() { return "mp:tonight:" + todayIso(); }
  function renderTonight() {
    var now = thisMonday();
    var entries = weekEntries(now);
    var choice = load(tonightKey(), null);
    var cookedToday = entries.filter(function (e) { return e.status === "Cooked" && e.cookedOn === todayIso(); })[0];
    var left = entries.filter(function (e) { return e.status === "Planned"; });
    var head = '<div class="when">Tonight · ' + esc(["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][new Date().getDay()]) + "</div>";
    var body;
    if (cookedToday) {
      body = "<h2>" + esc(cookedToday.name) + " ✓</h2>" +
        '<p class="small muted" style="margin:0">Cooked tonight' + (cookedToday.leftoverIdea ? ". Leftovers: " + esc(cookedToday.leftoverIdea.split(" — ")[0]) : "") + ".</p>" +
        (!cookedToday.leftoverIdea ? '<div style="margin-top:0.6rem"><button class="link-btn" data-leftovers="' + esc(cookedToday.id) + '">Got leftovers? Get ideas →</button></div>' : "");
    } else if (choice === "out") {
      body = "<h2>Eating out</h2><p class=\"small muted\" style=\"margin:0 0 0.6rem\">Enjoy! No cooking tonight.</p>" +
        '<button class="link-btn" data-tonight="">Changed our minds</button>';
    } else {
      var picked = choice ? entries.filter(function (e) { return e.id === choice && e.status === "Planned"; })[0] : null;
      if (picked) {
        body = "<h2>" + esc(picked.name) + "</h2>" +
          (picked.side ? '<p class="small muted" style="margin:0">With ' + esc(picked.side.split(" — ")[0]) + "</p>" : "") +
          (picked.recipe ? '<p class="small" style="margin:0.4rem 0 0">' + recipeLink(picked) + "</p>" : "") +
          '<div class="actions" style="margin-top:0.9rem"><button class="btn" data-cook="' + esc(picked.id) + '">We cooked it</button>' +
          '<button class="btn ghost" data-act="eating-out">Eating out</button></div>' +
          '<div style="margin-top:0.6rem"><button class="link-btn" data-tonight="">Pick something else</button></div>';
      } else if (left.length) {
        body = "<h2>What's for dinner tonight?</h2>" +
          left.map(function (e) {
            return '<button class="pick" data-tonight="' + esc(e.id) + '">' + esc(e.name) + (e.side ? " <small>with " + esc(e.side.split(" — ")[0]) + "</small>" : "") + "</button>";
          }).join("") +
          '<div style="margin-top:0.6rem"><button class="link-btn" data-act="eating-out">We\'re eating out tonight</button></div>';
      } else if (entries.length) {
        body = '<h2>All cooked this week</h2><p class="small muted" style="margin:0">Every dinner this week is done. Nice.</p>';
      } else {
        return "";
      }
    }
    return '<div class="card home-week tonight">' + head + body + "</div>";
  }
  function eatingOut() {
    save(tonightKey(), "out");
    var nextWk = addDays(thisMonday(), 7);
    var left = weekEntries(thisMonday()).filter(function (e) { return e.status === "Planned"; });
    render();
    if (!left.length) return;
    openSheet("<h2>Enjoy your night out!</h2>" +
      '<p class="hint">Want to move one dinner to next week so the groceries don\'t go bad?</p>' +
      left.map(function (e) {
        return '<div class="move-row"><span>' + esc(e.name) + '</span><button class="btn small ghost" data-move-next="' + esc(e.id) + '">Move to week of ' + esc(fmtShort(nextWk)) + "</button></div>";
      }).join("") +
      '<button class="btn block ghost" style="margin-top:0.8rem" data-act="close-sheet">Keep them all this week</button>');
  }

  // ---- Pantry memory: what's probably still around from last week ----
  function pantryLeft() {
    var w = S.week, prevOf = addDays(S.weekOf, -7);
    var prev = weekEntries(prevOf);
    var cookedIng = [];
    prev.filter(function (e) { return e.status === "Cooked"; }).forEach(function (e) { cookedIng = cookedIng.concat(e.ingredients || [], e.sideIngredients || []); });
    var out = [];
    // Things you meant to use up last week that no cooked dinner used.
    ((S.lastWeek && S.lastWeek.useUp) || []).forEach(function (item) { if (!hits(cookedIng, [item]).length) out.push(item); });
    // Groceries you checked off for dinners that never got made.
    var bought = load("mp:grocery:" + prevOf, []);
    prev.filter(function (e) { return e.status === "Planned"; }).forEach(function (e) {
      (e.ingredients || []).concat(e.sideIngredients || []).forEach(function (ing) {
        if (bought.indexOf(tokens(ing).join(" ")) !== -1) out.push(ing);
      });
    });
    var dismissed = load("mp:pantry-dismiss:" + S.weekOf, []).map(lc);
    var home = (w.have || []).concat(w.useUp || []);
    return uniq(out).filter(function (item) {
      return dismissed.indexOf(lc(item)) === -1 && !hits(home, [item]).length && !staples().some(function (st) { return sameThing(st, item); });
    });
  }

  // Home: this week and next week at a glance.
  function renderHome() {
    var now = thisMonday();
    var later = uniq(S.log.filter(function (e) { return e.weekOf > addDays(now, 7) && e.status !== "Never"; })
      .map(function (e) { return e.weekOf; })).sort();
    var weeks = [[now, "This week"], [addDays(now, 7), "Next week"]].concat(later.map(function (wk) { return [wk, "Coming up"]; }));
    var cards = weeks.map(function (pair) {
      var wk = pair[0], label = pair[1];
      var entries = weekEntries(wk);
      var tacoPending = !entries.some(isTaco) && wk > S.weekOf && S.week.tacoNight !== "off";
      var count = Math.min(TOTAL, entries.length + (tacoPending ? 1 : 0));
      var cooked = entries.filter(function (e) { return e.status === "Cooked"; }).length;
      var dots = '<div class="progress" style="margin:0 0 0.4rem"><div class="dots">';
      for (var i = 0; i < TOTAL; i++) dots += '<span class="dot' + (i < count ? " on" : "") + '"></span>';
      dots += '</div><span class="small muted">' + (count === 0 ? "Nothing planned yet"
        : count + " of " + TOTAL + " planned" + (cooked ? " · " + cooked + " cooked" : "")) + "</span></div>";
      var list = entries.map(function (e) {
        var done = e.status === "Cooked";
        return '<li class="' + (done ? "done" : "") + '"><span class="mark">' + (done ? "✓" : "·") + "</span><span>" + esc(e.name) +
          (e.side ? ' <span class="small muted">with ' + esc(e.side.split(" — ")[0]) + "</span>" : "") + "</span></li>";
      }).join("");
      var full = count >= TOTAL;
      var main = full
        ? '<button class="btn" data-home-go="' + wk + '|week">See dinners</button>'
        : '<button class="btn" data-home-go="' + wk + '|plan">' + (count ? "Keep planning" : "Plan " + (label === "Coming up" ? "this week" : lc(label))) + "</button>";
      var links = [];
      if (full) links.push('<button class="link-btn" data-home-go="' + wk + '|plan">Change</button>');
      else if (entries.length) links.push('<button class="link-btn" data-home-go="' + wk + '|week">See dinners</button>');
      if (entries.length) links.push('<button class="link-btn" data-home-go="' + wk + '|groceries">Grocery list</button>');
      return '<div class="card home-week' + (wk === now ? " current" : "") + '">' +
        '<div class="when">' + label + "</div>" +
        "<h2>" + esc(fmtShort(wk)) + " – " + esc(fmtShort(addDays(wk, 6))) + "</h2>" +
        dots + (list ? "<ul>" + list + "</ul>" : "") +
        '<div class="actions">' + main + "</div>" +
        (links.length ? '<div class="links">' + links.join("") + "</div>" : "") +
        "</div>";
    });
    var open = addDays(later.length ? later[later.length - 1] : now, 7);
    if (weekEntries(open).length || open === addDays(now, 7)) open = addDays(open, 7);
    cards.push('<button class="btn ghost home-more" data-home-go="' + open + '|plan">+ Plan the week of ' + esc(fmtShort(open)) + "</button>");
    var tryCount = S.ideas.filter(function (i) { return isToTry(i) && !i.timesMade && !i.neverSuggest; }).length;
    var tryLink = tryCount ? '<button class="try-link" data-act="see-to-try">' + tryCount + " idea" + (tryCount > 1 ? "s" : "") + " saved to try</button>" : "";
    $("tab-home").innerHTML = '<div class="home-grid">' + cards.join("") + "</div>" + tryLink;
  }
  function goWeek(wk, tab) {
    S.tab = tab;
    if (wk !== S.weekOf) switchWeek(Math.round((parseIso(wk) - parseIso(S.weekOf)) / 86400000));
    else render();
    window.scrollTo(0, 0);
  }

  function chipList(items, cls, removeAttr) {
    return items.map(function (item) {
      return '<span class="chip ' + cls + '">' + esc(item) + ' <button class="x" ' + removeAttr + '="' + esc(item) + '" aria-label="Remove">×</button></span>';
    }).join("");
  }

  function renderPlan() {
    var el = $("tab-plan");
    var w = S.week;
    var q = quotas();
    var picked = weekEntries().length;

    var dots = '<div class="progress"><div class="dots">';
    for (var i = 0; i < TOTAL; i++) dots += '<span class="dot' + (i < picked ? " on" : "") + '"></span>';
    dots += '</div><span class="small muted">' + picked + " of " + TOTAL + " dinners picked</span></div>";

    if (S.planMode !== "deck" && answeredBefore()) initDeck();
    if (S.planMode === "deck" && S.deck) {
      var sum = summaryText();
      el.innerHTML = '<div class="inputs-summary">' + (sum ? '<div class="what">' + sum + "</div>" : '<span class="spacer"></span>') +
        '<button class="link-btn" data-act="edit-inputs">Edit answers</button></div>' + dots + renderDeck();
      return;
    }

    var used = spokenFor();
    var forWhat = function (item) { return used[lc(item)] ? " <small>→ " + esc(used[lc(item)]) + "</small>" : ""; };
    var customHave = w.have.filter(function (h) { return !meats().some(function (p) { return lc(p) === lc(h); }); });
    var proteinChips = S.editMeats
      ? meats().map(function (p) {
          return '<span class="chip edit">' + esc(p) + ' <button class="x" data-remove-meat="' + esc(p) + '" aria-label="Remove ' + esc(p) + '">×</button></span>';
        }).join("")
      : meats().map(function (p) {
          var on = w.have.some(function (h) { return lc(h) === lc(p); });
          return '<button class="chip' + (on ? " on" : "") + '" data-toggle-have="' + esc(p) + '">' + (on ? "✓ " : "") + esc(p) + (on ? forWhat(p) : "") + "</button>";
        }).join("");
    var haveCustom = customHave.map(function (item) {
      return '<span class="chip on">' + esc(item) + forWhat(item) + ' <button class="x" data-remove-have="' + esc(item) + '" aria-label="Remove">×</button></span>';
    }).join("");
    var useChips = w.useUp.map(function (item) {
      return '<span class="chip use">' + esc(item) + forWhat(item) + ' <button class="x" data-remove-use="' + esc(item) + '" aria-label="Remove">×</button></span>';
    }).join("");

    var steps = [
      {
        q: "What meat do we have?",
        body:
          '<div class="chips">' + proteinChips + (S.editMeats ? "" : haveCustom) + "</div>" +
          (S.editMeats
            ? '<form class="add-input" data-add="meats"><input name="item" placeholder="Add a meat" autocomplete="off"><button class="btn small ghost">Add</button></form>' +
              '<div class="step-links"><button class="link-btn" data-act="edit-meats">Done</button><button class="link-btn" data-act="reset-meats">Reset list</button></div>'
            : '<form class="add-input" data-add="have"><input name="item" placeholder="Something else…" autocomplete="off"><button class="btn small ghost">Add</button></form>' +
              '<div class="step-links"><button class="link-btn" data-act="edit-meats">Edit this list</button></div>')
      },
      {
        q: "Anything to use up?",
        body:
          '<p class="hint">Stuff that needs to get used soon.</p>' +
          (w.useUp.length ? '<div class="chips">' + useChips + "</div>" : "") +
          (function () {
            var pl = pantryLeft();
            if (!pl.length) return "";
            return '<div class="pantry"><div class="small muted">Still have any of these from last week?</div>' +
              '<div class="chips" style="margin-top:0.4rem">' + pl.map(function (i) { return '<button class="chip" data-pantry-add="' + esc(i) + '">+ ' + esc(i) + "</button>"; }).join("") + "</div>" +
              '<button class="link-btn" data-act="pantry-dismiss">None of these</button></div>';
          })() +
          '<form class="add-input" data-add="useUp"><input name="item" placeholder="e.g. spinach" autocomplete="off"><button class="btn small ghost">Add</button></form>'
      },
      { q: "Anything you want this week?", body: renderWantsStep() },
      { q: "Taco night?", body: renderTacoCard() + renderSettings() }
    ];
    var n = Math.max(0, Math.min(S.planStep || 0, steps.length - 1));
    var st = steps[n];
    var last = n === steps.length - 1;
    var nextBtn = last
      ? (q.need > 0
          ? '<button class="btn" data-act="start-deck">' + (picked ? "Pick " + q.need + " more" : "Show me dinners") + "</button>"
          : '<button class="btn" data-goto="week">See the week →</button>')
      : '<button class="btn" data-step="' + (n + 1) + '">Next</button>';
    var stepDots = '<div class="step-dots">' + steps.map(function (x, i) {
      return '<button class="' + (i === n ? "on" : i < n ? "done" : "") + '" data-step="' + i + '" aria-label="Step ' + (i + 1) + '"></button>';
    }).join("") + "</div>";
    el.innerHTML =
      dots +
      '<div class="card step">' + stepDots + "<h2>" + st.q + "</h2>" + st.body + "</div>" +
      '<div class="step-nav">' + (n > 0 ? '<button class="btn ghost" data-step="' + (n - 1) + '">Back</button>' : "") + nextBtn + "</div>";
  }

  function renderSettings() {
    var w = S.week;
    return '<details class="settings" style="margin-top:1.4rem"><summary>Settings</summary>' +
        '<div class="section-label">Each week</div>' +
        (S.ai
          ? '<div class="row"><span class="stepper"><button data-saved-step="-1">−</button><b>' + w.savedPerWeek + '</b><button data-saved-step="1">+</button></span>' +
            '<span class="small">from your saved meals, ' + (TOTAL - w.savedPerWeek) + " new ideas</span></div>"
          : '<p class="small muted">Only your saved meals for now. New recipes need Claude hooked up.</p>') +
        '<div class="section-label">Foods we don\'t like</div>' +
        '<div class="chips">' + (dislikes().length ? chipList(dislikes(), "use", "data-remove-dislike") : '<span class="small muted">Nothing yet</span>') + "</div>" +
        '<form class="add-input" data-add="dislikes"><input name="item" placeholder="e.g. Beans" autocomplete="off"><button class="btn small ghost">Add</button></form>' +
        '<div class="section-label">Staples we always have</div>' +
        '<p class="hint" style="margin-top:-0.2rem">Never go on the grocery list.</p>' +
        '<div class="chips">' + chipList(staples(), "", "data-remove-staple") + "</div>" +
        '<form class="add-input" data-add="staples"><input name="item" placeholder="Add a staple…" autocomplete="off"><button class="btn small ghost">Add</button></form>' +
      "</details>";
  }

  function summaryText() {
    var w = S.week;
    var parts = [];
    if (w.useUp.length) parts.push("Use up: <b>" + esc(w.useUp.join(", ")) + "</b>");
    if (w.have.length) parts.push("Have: <b>" + esc(w.have.join(", ")) + "</b>");
    if (wants().length) parts.push("Want: <b>" + esc(wants().join(", ")) + "</b>");
    if (w.vibe) parts.push("Vibe: <b>" + esc(w.vibe) + "</b>");
    return parts.join("<br>");
  }

  var lastDealt = null;
  function renderDeck() {
    var d = S.deck;
    var q = quotas();
    if (q.need === 0) {
      return '<div class="card empty"><b>Done! All ' + TOTAL + ' dinners picked.</b><p class="small">Grocery list is ready.</p>' +
        '<div class="row" style="justify-content:center;gap:0.6rem;margin-top:0.6rem"><button class="btn" data-goto="week">See this week</button><button class="btn ghost" data-goto="groceries">Groceries</button></div></div>';
    }
    var outOfIdeas = !d.current && !d.aiLoading && !d.steer;
    if (d.steer || outOfIdeas) {
      return '<div class="card"><h2>' + (outOfIdeas ? "That's all the ideas for now" : "Nothing sounding good?") + '</h2><p class="hint">' +
        "What are you in the mood for? " +
        (d.direction ? "(Right now: <b>" + esc(d.direction) + "</b>.)" : "") + "</p>" +
        '<div class="chips">' + DIRECTIONS.map(function (x) { return '<button class="chip" data-steer="' + esc(x) + '">' + esc(x) + "</button>"; }).join("") + "</div>" +
        '<form class="add-input" data-add="direction"><input name="item" placeholder="Or type it, like more like tacos" autocomplete="off"><button class="btn small">Go</button></form>' +
        (outOfIdeas && !S.ai ? "" : '<div style="margin-top:0.8rem"><button class="link-btn" data-act="keep-going">' + (outOfIdeas ? "Just show more" : "Keep going") + "</button></div>") +
        "</div>" + (d.aiError ? '<div class="banner error" style="margin-top:0.75rem">' + esc(d.aiError) + "</div>" : "");
    }
    var c = d.current;
    var status = "";
    if (d.aiLoading) status = '<p class="small muted" style="text-align:center;margin:0.75rem 0 0">Finding new recipes…</p>';
    if (d.savedOff) status += '<p class="small muted" style="text-align:center;margin:0.5rem 0 0">New recipes only. <button class="link-btn" data-act="saved-on">Show our meals too</button></p>';
    if (d.direction) status += '<p class="small muted" style="text-align:center;margin:0.5rem 0 0">Looking for: <b>' + esc(d.direction) + "</b></p>";
    if (d.aiError) status = '<div class="banner error" style="margin-top:0.75rem">' + esc(d.aiError) + ' <button class="link-btn" data-act="retry-ai">Try again</button></div>';

    if (!c) {
      if (d.aiLoading) {
        return '<div class="deck-wrap empty"><div class="suggestion loading-card"><div class="spinner"></div><b>Finding recipes…</b>' +
          '<p class="small muted">Takes about 30 seconds.</p></div></div>';
      }
      return '<div class="card empty"><b>Out of ideas for now.</b><p class="small">' +
        (S.ai ? "Get more, or change your answers." : "Add more meals in Notion.") +
        "</p>" + (S.ai ? '<button class="btn" data-act="more-ai">Get more ideas</button>' : "") + "</div>" + status;
    }

    var badge = c.source === "Saved"
      ? (c.favorite ? '<span class="badge fav">♥ Favorite</span>' : '<span class="badge saved">From your list</span>')
      : '<span class="badge new">New idea</span>';
    var fresh = lastDealt !== c.key;
    lastDealt = c.key;
    return '<div class="deck-wrap"><article class="suggestion' + (fresh ? " deal" : "") + '" data-key="' + esc(c.key) + '">' +
      '<div class="top">' + badge + stamp(c.effort) + "</div>" +
      "<h3>" + esc(c.name) + "</h3>" +
      (function () {
        var x = unmetWants().filter(function (x) { return usesFood(c, x); })[0];
        return x ? '<p class="asked">You asked for: ' + esc(x) + "</p>" : "";
      })() +
      '<p class="why">' + esc(c.why) + "</p>" +
      (c.useUpHits && c.useUpHits.length ? '<div class="cook-first">⏰ Uses up your ' + esc(c.useUpHits.join(", ").toLowerCase()) + " — we'd cook this early in the week</div>" : "") +
      (c.conflicts && c.conflicts.length
        ? '<div class="conflict">Heads up: ' + c.conflicts.map(function (x) {
            return "your " + esc(x.item.toLowerCase()) + " is already going into " + esc(x.by);
          }).join(", and ") + " — you'd need to buy more.</div>"
        : "") +
      (function () {
        var side = cardSide(c);
        var n = sideOptions(c).length;
        return side
          ? '<div class="side-line"><span><b>With:</b> ' + esc(side.name) + (side.how ? '<span class="small muted"> · ' + esc(side.how) + "</span>" : "") + "</span>" +
            '<span class="row" style="gap:0.8rem">' + (n > 1 && c.customSide === undefined ? '<button class="link-btn" data-act="swap-side">Swap</button>' : "") +
            '<button class="link-btn" data-side-sheet="card">Change</button>' +
            '<button class="icon-btn" data-act="remove-side" aria-label="Remove side" title="Remove side">✕</button></span></div>'
          : '<div style="margin-top:0.5rem"><button class="link-btn" data-side-sheet="card">+ Add a side</button></div>';
      })() +
      '<div class="meta row" style="margin-top:0.7rem;flex-wrap:wrap;gap:0.4rem">' + (c.raw && !cardSide(c) ? "" : balanceBadge(uniq((c.comp || []).concat((cardSide(c) || {}).comp || [])))) + '<span class="spacer"></span>' + stars(c) + '<span class="small">' + recipeLink(c) + "</span></div>" +
      '<div class="decide"><button class="never" data-decide="never" title="Never suggest this">Never</button>' +
      '<button data-decide="skip"' + (c.source !== "Saved" ? ' title="Saves it to your list for another week"' : "") + '>Not this week</button><button class="yes" data-decide="yes">Yes, add it</button></div>' +
      '<div class="row" style="margin-top:0.7rem;flex-wrap:wrap;gap:0.3rem 1rem">' +

        '<button class="link-btn" data-act="dislike">We don\'t like something in this</button>' +
        '<span class="spacer"></span><button class="link-btn" data-act="steer">Not in the mood</button>' +
      "</div></article></div>" + status;
  }

  function entryComp(e) {
    if (!e.side) return e.comp;
    var name = lc(e.side.split(" — ")[0]);
    var extra = [];
    SIDES.forEach(function (x) { if (name.indexOf(lc(x.name)) !== -1) extra = extra.concat(x.comp); });
    if (!extra.length) extra = ["veg"];
    return uniq((e.comp || []).concat(extra));
  }

  function cookFirstFor(e) {
    return S.week ? hits(S.week.useUp, e.ingredients) : [];
  }

  function renderWeek() {
    var el = $("tab-week");
    if (S.weekView === "recipes") { renderRecipes(el); return; }
    var entries = weekEntries().slice().sort(function (a, b) {
      var ca = a.status === "Cooked" ? 2 : (cookFirstFor(a).length ? 0 : 1);
      var cb = b.status === "Cooked" ? 2 : (cookFirstFor(b).length ? 0 : 1);
      return ca - cb;
    });
    var cooked = entries.filter(function (e) { return e.status === "Cooked"; }).length;
    var prevLeft = weekEntries(addDays(S.weekOf, -7)).filter(function (e) { return e.status === "Planned"; });

    var html = "";
    if (prevLeft.length) {
      html += '<div class="banner">' + prevLeft.length + " dinner" + (prevLeft.length > 1 ? "s" : "") + " from last week didn't get made (" +
        esc(prevLeft.map(function (e) { return e.name; }).join(", ")) + '). <button class="link-btn" data-act="carry-over">Move to this week</button></div>';
    }
    if (!entries.length) {
      el.innerHTML = html + '<div class="card empty"><b>No dinners yet.</b><p class="small">Pick some on Home and they\'ll show up here.</p>' +
        '<button class="btn" data-goto="plan">Start planning</button></div>';
      return;
    }
    html += '<div class="row" style="margin:0 0 0.75rem"><p class="small muted" style="margin:0">' + cooked + " of " + entries.length + ' cooked · cook in any order</p><span class="spacer"></span>' +
      '<button class="btn small ghost" data-act="recipes">Print recipes</button></div>';
    html += '<div class="week-list">' + entries.map(function (e) {
      var idea = e.ideaId ? ideaById(e.ideaId) : null;
      var fav = Boolean(idea && idea.favorite);
      var first = e.status !== "Cooked" ? cookFirstFor(e) : [];
      var ratingText = { Loved: "Loved it", Fine: "It was fine", "Not again": "Not again" }[e.rating] || "";
      return '<div class="card meal-item' + (e.status === "Cooked" ? " cooked" : "") + '">' +
        '<div class="title-row"><h3>' + esc(e.name) + "</h3>" +
        '<button class="heart' + (fav ? " on" : "") + '" data-heart="' + esc(e.id) + '" aria-label="Favorite">' + (fav ? "♥" : "♡") + "</button>" +
        '<button class="icon-btn" data-remove="' + esc(e.id) + '" aria-label="Remove">✕</button></div>' +
        '<div class="meta">' + stamp(e.effort) + (e.source === "Saved" ? '<span class="badge saved">Saved</span>' : '<span class="badge new">New</span>') + balanceBadge(entryComp(e)) + "</div>" +
        (first.length ? '<div class="cook-first">⏰ Cook first — uses your ' + esc(first.join(", ").toLowerCase()) + "</div>" : "") +
        (e.side
          ? '<div class="side-line"><span><b>With:</b> ' + esc(e.side.split(" — ")[0]) + '<span class="small muted">' + (e.side.indexOf(" — ") !== -1 ? " · " + esc(e.side.split(" — ").slice(1).join(" — ")) : "") + "</span></span>" +
            (e.status !== "Cooked" ? '<span class="row" style="gap:0.8rem"><button class="link-btn" data-swap-side="' + esc(e.id) + '">Swap</button>' +
              '<button class="link-btn" data-side-sheet="' + esc(e.id) + '">Change</button>' +
              '<button class="icon-btn" data-remove-side="' + esc(e.id) + '" aria-label="Remove side" title="Remove side">✕</button></span>' : "") + "</div>"
          : (e.status !== "Cooked" ? '<div style="margin-top:0.5rem"><button class="link-btn" data-side-sheet="' + esc(e.id) + '">+ Add a side</button></div>' : "")) +
        (e.status === "Cooked"
          ? (e.leftoverIdea
              ? '<div class="leftover"><strong>Leftovers plan:</strong> ' + esc(e.leftoverIdea) + ' <button class="link-btn" data-leftovers="' + esc(e.id) + '">Change</button></div>'
              : '<div style="margin-top:0.6rem"><button class="link-btn" data-leftovers="' + esc(e.id) + '">Got leftovers? Get ideas →</button></div>')
          : "") +
        '<div class="meal-actions">' +
          (e.status === "Cooked"
            ? '<span class="cooked-note">Cooked ' + esc(fmtShort(e.cookedOn)) + (ratingText ? " · " + ratingText : "") + '</span><button class="link-btn" data-cook="' + esc(e.id) + '">Change</button>'
            : '<button class="btn small" data-cook="' + esc(e.id) + '">Cooked it</button>') +
          '<span class="spacer"></span><span class="small">' + recipeLink(e) + "</span>" +
        "</div></div>";
    }).join("") + "</div>";
    if (entries.length < TOTAL) {
      html += '<button class="btn block ghost" data-goto-deck="1">Pick ' + (TOTAL - entries.length) + " more</button>";
    }
    el.innerHTML = html;
  }

  function groceryItems() {
    var w = S.week;
    var home = (w.have || []).concat(w.useUp || []);
    var used = spokenFor();
    var map = {};
    var excluded = {};
    weekEntries().filter(function (e) { return e.status === "Planned"; }).forEach(function (e) {
      var sideSet = (e.sideIngredients || []).map(lc);
      (e.ingredients || []).concat(e.sideIngredients || []).forEach(function (ing) {
        var name = String(ing).trim();
        if (!name) return;
        var forSide = sideSet.indexOf(lc(name)) !== -1 && (e.ingredients || []).map(lc).indexOf(lc(name)) === -1;
        if (staples().some(function (s) { return sameThing(s, name); })) { excluded[lc(name)] = name; return; }
        var mine = hits(home, [name])[0];
        var note = e.name + (forSide ? " (side)" : "");
        if (mine) {
          // What you have covers the first dinner that uses it; buy more for any others.
          if (used[lc(mine)] === e.name) { excluded[lc(name)] = name; return; }
          note = e.name + " (yours is for " + used[lc(mine)] + ")";
        }
        var key = tokens(name).join(" ");
        if (!map[key]) map[key] = { key: key, name: name, meals: [] };
        if (map[key].meals.indexOf(note) === -1) map[key].meals.push(note);
      });
    });
    load("mp:grocery-extra:" + S.weekOf, []).forEach(function (x) {
      var key = tokens(x).join(" ");
      if (!map[key]) map[key] = { key: key, name: x, meals: ["added by you"] };
    });
    return { items: Object.keys(map).map(function (k) { return map[k]; }), excluded: Object.keys(excluded).map(function (k) { return excluded[k]; }) };
  }

  // =====================================================================
  // Recipes: one printable page for the dinners that need one
  // =====================================================================
  function recipeKey(e) { return "mp:recipe:" + lc(e.recipe || e.name); }
  function recipeSkipKey() { return "mp:recipe-skip:" + S.weekOf; }

  function renderRecipes(el) {
    var entries = weekEntries();
    var skip = load(recipeSkipKey(), []);
    entries = entries.filter(function (e) { return !isTaco(e); });
    var picked = entries.filter(function (e) { return skip.indexOf(e.id) === -1; });
    var html = '<div class="no-print"><button class="link-btn" data-act="recipes-back">← Back to this week</button>' +
      '<div class="card" style="margin-top:0.6rem"><h2>Recipes to print</h2>' +
      '<p class="hint">Uncheck any you don\'t need.</p><div class="r-pick">' +
      entries.map(function (e) {
        return '<label><input type="checkbox" data-recipe-pick="' + esc(e.id) + '"' + (skip.indexOf(e.id) === -1 ? " checked" : "") + "><span>" + esc(e.name) +
          (e.recipe ? "" : ' <span class="small muted">· ' + (S.ai ? "Claude will write one" : "no recipe link") + "</span>") + "</span></label>";
      }).join("") + "</div>" +
      '<div class="row" style="margin-top:0.8rem"><button class="btn" data-act="print"' + (picked.length ? "" : " disabled") + ">Print " + picked.length + " recipe" + (picked.length === 1 ? "" : "s") + "</button></div>" +
      "</div></div>";
    html += picked.map(function (e) {
      var r = S.recipes[e.id];
      if (!r || r.loading) {
        return '<div class="recipe"><h2>' + esc(e.name) + '</h2><p class="small muted no-print">Loading recipe…</p></div>';
      }
      if (!r.recipe) {
        return '<div class="recipe"><h2>' + esc(e.name) + "</h2>" +
          (e.ingredients && e.ingredients.length ? "<h4>You'll need</h4><ul>" + e.ingredients.map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul>" : "") +
          '<p class="r-note">' + (r.error ? "Couldn't get this recipe: " + esc(r.error) + ". " : "") +
          (e.recipe ? 'Recipe: <a href="' + esc(e.recipe) + '" target="_blank" rel="noopener">' + esc(e.recipe) + "</a>" : "No recipe link saved for this one.") + "</p></div>";
      }
      var x = r.recipe;
      var meta = [x.time, x.servings].filter(Boolean).join(" · ");
      var src = x.written
        ? (x.blocked ? "The recipe site wouldn't share this one, so Claude wrote a simple version." : "Written by Claude.")
        : "From " + esc(x.source) + ": " + esc(x.url);
      return '<div class="recipe"><h2>' + esc(e.name) + "</h2>" +
        (meta ? '<div class="r-meta">' + esc(meta) + "</div>" : "") +
        "<h4>Ingredients</h4><ul>" + x.ingredients.map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul>" +
        "<h4>Steps</h4><ol>" + x.steps.map(function (st) { return "<li>" + esc(st) + "</li>"; }).join("") + "</ol>" +
        (e.side ? '<h4>Serve with</h4><p style="margin:0;font-size:0.92rem">' + esc(e.side) + "</p>" : "") +
        (e.leftoverIdea ? '<p class="r-note"><b>Leftovers plan:</b> ' + esc(e.leftoverIdea) + "</p>" : "") +
        '<p class="r-note">' + src + (x.written && x.url ? ' Original: <a href="' + esc(x.url) + '">' + esc(x.url) + "</a>" : "") + "</p></div>";
    }).join("");
    el.innerHTML = html;
  }

  function loadRecipes() {
    var skip = load(recipeSkipKey(), []);
    var todo = weekEntries().filter(function (e) { return skip.indexOf(e.id) === -1 && !S.recipes[e.id]; });
    todo.forEach(function (e) {
      var cached = load(recipeKey(e), null);
      if (cached) { S.recipes[e.id] = { recipe: cached }; return; }
      S.recipes[e.id] = { loading: true };
      api("/api/recipe", { method: "POST", body: { name: e.name, url: e.recipe, ingredients: e.ingredients } }).then(function (res) {
        S.recipes[e.id] = { recipe: res.recipe };
        if (res.recipe) save(recipeKey(e), res.recipe);
      }).catch(function (err) {
        if (err && err.passcode) { delete S.recipes[e.id]; askPasscode(); return; }
        S.recipes[e.id] = { recipe: null, error: err.noServer ? "the app server isn't connected" : err.message };
      }).then(function () { if (S.tab === "week" && S.weekView === "recipes") render(); });
    });
  }

  function printWhenReady() {
    var skip = load(recipeSkipKey(), []);
    var waiting = weekEntries().some(function (e) { return skip.indexOf(e.id) === -1 && (!S.recipes[e.id] || S.recipes[e.id].loading); });
    if (waiting) { toast("Still loading. It'll print when ready."); setTimeout(printWhenReady, 1000); return; }
    window.print();
  }

  function renderGroceries() {
    var el = $("tab-groceries");
    var g = groceryItems();
    var checked = load("mp:grocery:" + S.weekOf, []);
    if (!weekEntries().length) {
      el.innerHTML = '<div class="card empty"><b>Nothing on the list yet.</b><p class="small">Pick some dinners first.</p><button class="btn" data-goto="plan">Start planning</button></div>';
      return;
    }
    var groups = {};
    g.items.forEach(function (it) { var c = categorize(it.name); (groups[c] = groups[c] || []).push(it); });
    var left = g.items.filter(function (it) { return checked.indexOf(it.key) === -1; }).length;
    var html = '<div class="card"><div class="row"><div><h2>Grocery list</h2><p class="hint" style="margin:0">' + left + " of " + g.items.length + ' left to get</p></div><span class="spacer"></span>' +
      '<button class="btn small" data-act="copy-groceries">Share list</button></div>';
    CATEGORY_ORDER.forEach(function (cat) {
      if (!groups[cat]) return;
      html += '<div class="g-group"><h3>' + esc(cat) + "</h3><ul>" + groups[cat].sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (it) {
        var on = checked.indexOf(it.key) !== -1;
        return '<li><label><input type="checkbox" data-grocery="' + esc(it.key) + '"' + (on ? " checked" : "") + '><span><span class="name">' + esc(it.name) + "</span>" +
          '<span class="for">' + esc(it.meals.join(", ")) + "</span></span></label></li>";
      }).join("") + "</ul></div>";
    });
    html += '<form class="add-input" data-add="grocery"><input name="item" placeholder="Add something else…" autocomplete="off"><button class="btn small ghost">Add</button></form>';
    if (checked.length) html += '<div style="margin-top:0.75rem"><button class="link-btn" data-act="clear-checked">Uncheck everything</button></div>';
    html += "</div>";
    if (g.excluded.length) {
      html += '<p class="small muted" style="padding:0 0.25rem">Not on the list because you already have them: ' + esc(g.excluded.join(", ").toLowerCase()) +
        '. Edit what you have on the Plan tab, or your staples in Settings.</p>';
    }
    el.innerHTML = html;
  }

  function renderHistory() {
    var el = $("tab-history");
    var seg = '<div class="segmented"><button data-hview="cooked" class="' + (S.historyView === "cooked" ? "on" : "") + '">What we had</button>' +
      '<button data-hview="favorites" class="' + (S.historyView === "favorites" ? "on" : "") + '">♥ Favorites</button></div>';
    var inWeek = {};
    weekEntries().forEach(function (e) { inWeek[lc(e.name)] = true; });
    var addBtn = function (attr, id, name) {
      return inWeek[lc(name)] ? '<span class="small muted">This week</span>' : '<button class="btn small ghost" ' + attr + '="' + esc(id) + '">+ Week</button>';
    };

    if (S.historyView === "cooked") {
      var cooked = S.log.filter(function (e) { return e.status === "Cooked"; })
        .sort(function (a, b) { return String(b.cookedOn || "").localeCompare(String(a.cookedOn || "")); });
      if (!cooked.length) {
        el.innerHTML = seg + '<div class="card empty"><b>Nothing here yet.</b><p class="small">Dinners you mark as cooked show up here.</p></div>';
        return;
      }
      el.innerHTML = seg + '<div class="card">' + cooked.map(function (e) {
        var idea = e.ideaId ? ideaById(e.ideaId) : null;
        var fav = Boolean(idea && idea.favorite);
        var emoji = { Loved: "Loved it", Fine: "Fine", "Not again": "Not again" }[e.rating] || "";
        return '<div class="h-item"><div class="main"><div class="name">' + esc(e.name) + "</div>" +
          '<div class="sub">' + esc(fmtShort(e.cookedOn)) + (emoji ? " · " + emoji : "") + (e.leftoverIdea ? " · leftovers: " + esc(e.leftoverIdea.split(" — ")[0]) : "") + "</div></div>" +
          '<button class="heart' + (fav ? " on" : "") + '" data-heart="' + esc(e.id) + '">' + (fav ? "♥" : "♡") + "</button>" +
          (e.rating === "Not again" ? "" : addBtn("data-readd-entry", e.id, e.name)) + "</div>";
      }).join("") + "</div>";
      return;
    }

    var favs = S.ideas.filter(function (i) { return i.favorite && !i.neverSuggest; }).sort(function (a, b) { return a.name.localeCompare(b.name); });
    var toTry = S.ideas.filter(function (i) { return isToTry(i) && !i.favorite && !i.timesMade && !i.neverSuggest; });
    var tryHtml = (toTry.length
      ? '<div class="section-label">Saved to try</div><div class="card">' + toTry.map(function (i) {
          return '<div class="h-item"><div class="main"><div class="name">' + esc(i.name) + '</div><div class="sub">' + (i.recipe ? recipeLink(i) : "Not made yet") + "</div></div>" +
            addBtn("data-readd-idea", i.id, i.name) + "</div>";
        }).join("") + "</div>"
      : "");
    if (!favs.length) {
      el.innerHTML = seg + '<div class="card empty"><b>No favorites yet.</b><p class="small">Heart a dinner you loved and it\'s saved' + (S.remote ? " to Notion" : "") + ".</p></div>" + tryHtml;
      return;
    }
    el.innerHTML = seg + '<div class="card">' + favs.map(function (i) {
      return '<div class="h-item"><div class="main"><div class="name">' + esc(i.name) + "</div>" +
        '<div class="sub">' + (i.lastMade ? "Last made " + esc(fmtShort(i.lastMade)) : "Not made yet") + (i.timesMade ? " · made " + i.timesMade + "×" : "") + "</div></div>" +
        '<button class="heart on" data-unheart-idea="' + esc(i.id) + '">♥</button>' + addBtn("data-readd-idea", i.id, i.name) + "</div>";
    }).join("") + "</div>" + tryHtml;
  }

  // =====================================================================
  // Sheets
  // =====================================================================
  function openSheet(html) { $("sheetBody").innerHTML = html; $("sheet").hidden = false; }
  function closeSheet() { $("sheet").hidden = true; }
  $("sheet").addEventListener("click", function (e) { if (e.target === $("sheet")) { leftoverReq++; closeSheet(); } });

  function askRating(entry) {
    openSheet('<h2>How was ' + esc(entry.name) + "?</h2>" +
      '<p class="hint">How was it?</p><div class="choices">' +
      '<button data-rate="Loved">Loved it<small>Saves it to your favorites' + (S.remote ? " in Notion" : "") + "</small></button>" +
      '<button data-rate="Fine">It was fine<small>Might come back around later</small></button>' +
      '<button data-rate="Not again">Not again<small>We won\'t suggest it again</small></button></div>' +
      '<button class="btn block ghost" data-act="close-sheet">Cancel</button>');
    $("sheetBody").setAttribute("data-entry", entry.id);
  }

  function sideSheet(target) {
    var meal = target === "card" ? S.deck && S.deck.current : S.log.filter(function (x) { return x.id === target; })[0];
    if (!meal) return;
    var picks = builtInSides({ name: meal.name, comp: [], ingredients: meal.ingredients }).slice(0, 4)
      .concat(SIDES.filter(function (x) { return hasGroup(x.comp, "starch") && !dislikedIn(x).length; }).slice(0, 5));
    var seen = {};
    picks = picks.filter(function (x) { if (seen[x.name]) return false; seen[x.name] = true; return true; });
    openSheet("<h2>What should we have with " + esc(meal.name) + "?</h2>" +
      '<p class="hint">Type anything, or tap one.</p>' +
      '<form class="add-input" data-add="side"><input name="item" placeholder="e.g. mashed potatoes" autocomplete="off"><button class="btn small">Use it</button></form>' +
      '<div class="chips" style="margin-top:0.8rem">' + picks.map(function (x) { return '<button class="chip" data-pick-side="' + esc(x.name) + '">' + esc(x.name) + "</button>"; }).join("") + "</div>" +
      '<div class="row" style="margin-top:0.9rem"><button class="link-btn" data-pick-side="">No side</button><span class="spacer"></span><button class="btn small ghost" data-act="close-sheet">Cancel</button></div>');
    $("sheetBody").setAttribute("data-side-target", target);
    var inp = document.querySelector('form[data-add="side"] input');
    if (inp) inp.focus();
  }
  function applySide(text) {
    var target = $("sheetBody").getAttribute("data-side-target");
    closeSheet();
    var side = text ? makeSide(text) : null;
    if (target === "card") {
      if (S.deck && S.deck.current) S.deck.current.customSide = side;
      render();
      return;
    }
    var en = S.log.filter(function (x) { return x.id === target; })[0];
    if (!en) return;
    en.side = side ? sideText(side) : "";
    en.sideIngredients = side ? side.ingredients.slice() : [];
    render();
    act("setSide", { entryId: en.id, side: en.side, sideIngredients: en.sideIngredients }).catch(function () { loadWeek(); });
  }

  var leftoverReq = 0;
  function askLeftovers(entry, avoid) {
    var req = ++leftoverReq;
    var head = "<h2>Leftovers from " + esc(entry.name) + "</h2>" +
      '<p class="hint">Pick a way to use them up. It\'s saved on this dinner' + (S.remote ? " for both of you" : "") + ".</p>";
    var show = function (ideas, note) {
      if (req !== leftoverReq) return;
      openSheet(head + (note ? '<p class="small muted">' + esc(note) + "</p>" : "") + '<div class="choices">' +
        ideas.map(function (i) {
          return '<button data-pick-leftover="' + esc(i.name + (i.how ? " — " + i.how : "")) + '">' + esc(i.name) + (i.how ? "<small>" + esc(i.how) + "</small>" : "") + "</button>";
        }).join("") + "</div>" +
        '<form class="add-input" data-add="leftover"><input name="item" placeholder="Or type your own plan…" autocomplete="off"><button class="btn small ghost">Save</button></form>' +
        '<div class="row" style="margin-top:0.8rem">' + (S.ai ? '<button class="btn small ghost" data-act="more-leftovers">Other ideas</button>' : "") +
        '<span class="spacer"></span><button class="link-btn" data-act="close-sheet">No leftovers</button></div>');
      $("sheetBody").setAttribute("data-entry", entry.id);
      $("sheetBody").setAttribute("data-avoid", JSON.stringify((avoid || []).concat(ideas.map(function (i) { return i.name; }))));
    };
    var fallback = function () {
      var idea = entry.ideaId ? ideaById(entry.ideaId) : null;
      var known = (idea && idea.leftoverIdea) || (FALLBACK_LEFTOVERS[lc(entry.name)] || {}).idea;
      var list = [];
      if (known) list.push({ name: known, how: "" });
      list.push({ name: "Lunch bowls", how: "Pack it over rice or greens for lunches the next day or two." });
      list.push({ name: "Wraps or quesadillas", how: "Chop it up, add cheese, and crisp it in a tortilla." });
      return list;
    };
    if (!S.ai) { show(fallback()); return; }
    openSheet(head + '<div class="loading-card"><div class="spinner"></div>Thinking of ways to use them…</div>');
    $("sheetBody").setAttribute("data-entry", entry.id);
    var idea = entry.ideaId ? ideaById(entry.ideaId) : null;
    api("/api/suggest", {
      method: "POST",
      body: { mode: "leftovers", dish: entry.name, ingredients: entry.ingredients || (idea && idea.ingredients) || [], have: staples(), avoid: avoid || [] }
    }).then(function (res) {
      show(res.ideas && res.ideas.length ? res.ideas : fallback());
    }).catch(function (err) {
      if (err && err.passcode) { askPasscode(); return; }
      show(fallback(), "Couldn't reach Claude, so here are a few standbys.");
    });
  }

  function askPasscode() {
    openSheet("<h2>Enter your passcode</h2><p class=\"hint\">This planner is locked. Use the passcode you set as APP_PASSCODE in Vercel.</p>" +
      '<form data-add="passcode"><input type="password" name="item" placeholder="Passcode" autocomplete="current-password"><button class="btn block">Unlock</button></form>');
  }

  // =====================================================================
  // Events
  // =====================================================================
  document.querySelector(".tabbar").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-tab]");
    if (!b) return;
    S.tab = b.getAttribute("data-tab");
    S.weekView = "list";
    render();
    window.scrollTo(0, 0);
  });

  $("homeLink").addEventListener("click", function () { S.tab = "home"; S.weekView = "list"; render(); window.scrollTo(0, 0); });
  $("prevWeek").addEventListener("click", function () { switchWeek(-7); });
  $("nextWeek").addEventListener("click", function () { switchWeek(7); });
  $("weekNav").addEventListener("click", function (e) {
    var b = e.target.closest("[data-week-jump]");
    if (!b || !S.store || S.loading) return;
    var to = b.getAttribute("data-week-jump");
    switchWeek(Math.round((parseIso(to) - parseIso(S.weekOf)) / 86400000));
    S.tab = "plan";
    render();
    window.scrollTo(0, 0);
  });
  function switchWeek(n) {
    if (!S.store || S.loading) return;
    if (saveTimer) saveWeekNow();
    S.weekOf = addDays(S.weekOf, n);
    S.weekView = "list";
    S.recipes = {};
    save("mp:weekOf", S.weekOf);
    loadWeek();
  }

  document.addEventListener("input", function (e) {
    if (e.target.id === "vibe") {
      S.week.vibe = e.target.value;
      saveWeekSoon();
    }
  });

  document.addEventListener("submit", function (e) {
    var form = e.target.closest("form[data-add]");
    if (!form) return;
    e.preventDefault();
    var input = form.querySelector("input[name=item]");
    var val = input.value.trim();
    if (!val) return;
    var kind = form.getAttribute("data-add");
    if (kind === "passcode") {
      save("mp:passcode", val);
      closeSheet();
      S.loading = true;
      start();
      return;
    }
    if (kind === "grocery") {
      var extra = load("mp:grocery-extra:" + S.weekOf, []);
      extra.push(val);
      save("mp:grocery-extra:" + S.weekOf, extra);
      render();
      return;
    }
    if (kind === "leftover") { saveLeftover($("sheetBody").getAttribute("data-entry"), val); return; }
    if (kind === "direction") { steer(val); return; }
    if (kind === "side") { applySide(val); return; }
    if (kind === "dislike") { closeSheet(); addDislike(val); return; }
    if (kind === "dislikes") { addDislike(val); return; }
    if (kind === "pick") { addOwnPick(val); return; }
    if (kind === "want") {
      if (!wants().some(function (x) { return lc(x) === lc(val); })) S.week.wants = wants().concat([val]);
      saveWeekSoon(); render();
      var wi = document.querySelector('form[data-add="want"] input'); if (wi) wi.focus();
      return;
    }
    if (kind === "tacoKind") { setTacoKind(val); return; }
    if (kind === "meats") S.week.meats = uniq(meats().concat([val]));
    else if (kind === "staples") S.week.staples = uniq(staples().concat([val]));
    else S.week[kind] = uniq(S.week[kind].concat([val]));
    saveWeekSoon();
    render();
    var again = document.querySelector('form[data-add="' + kind + '"] input');
    if (again) again.focus();
  });

  function saveLeftover(entryId, plan) {
    closeSheet();
    var en = S.log.filter(function (x) { return x.id === entryId; })[0];
    if (en) en.leftoverIdea = plan;
    render();
    act("setLeftover", { entryId: entryId, idea: plan }).then(function () { toast("Leftovers plan saved"); render(); }).catch(function () {});
  }

  document.addEventListener("change", function (e) {
    var pick = e.target.getAttribute("data-recipe-pick");
    if (pick) {
      var skipList = load(recipeSkipKey(), []).filter(function (k) { return k !== pick; });
      if (!e.target.checked) skipList.push(pick);
      save(recipeSkipKey(), skipList);
      loadRecipes();
      render();
      return;
    }
    var key = e.target.getAttribute("data-grocery");
    if (!key) return;
    var list = load("mp:grocery:" + S.weekOf, []).filter(function (k) { return k !== key; });
    if (e.target.checked) list.push(key);
    save("mp:grocery:" + S.weekOf, list);
    var g = groceryItems();
    var left = g.items.filter(function (it) { return list.indexOf(it.key) === -1; }).length;
    var hint = document.querySelector("#tab-groceries .hint");
    if (hint) hint.textContent = left + " of " + g.items.length + " left to get";
  });

  document.addEventListener("click", function (e) {
    var t = e.target.closest("button, [data-goto]");
    if (!t || t.closest(".tabbar") || t.id === "prevWeek" || t.id === "nextWeek") return;
    var a = function (name) { return t.getAttribute(name); };
    var w = S.week;

    if (a("data-toggle-have")) {
      var p = a("data-toggle-have");
      var has = w.have.some(function (h) { return lc(h) === lc(p); });
      w.have = has ? w.have.filter(function (h) { return lc(h) !== lc(p); }) : w.have.concat([p]);
      saveWeekSoon(); render(); return;
    }
    if (a("data-remove-have")) { w.have = w.have.filter(function (h) { return h !== a("data-remove-have"); }); saveWeekSoon(); render(); return; }
    if (a("data-remove-use")) { w.useUp = w.useUp.filter(function (h) { return h !== a("data-remove-use"); }); saveWeekSoon(); render(); return; }
    if (a("data-remove-dislike")) { w.dislikes = dislikes().filter(function (h) { return h !== a("data-remove-dislike"); }); saveWeekSoon(); render(); return; }
    if (a("data-swap-side")) {
      var sw = S.log.filter(function (x) { return x.id === a("data-swap-side"); })[0];
      if (!sw) return;
      var idea0 = sw.ideaId ? ideaById(sw.ideaId) : null;
      var opts = builtInSides({ name: sw.name, comp: (sw.comp && sw.comp.length) ? sw.comp : ((idea0 && idea0.comp) || []), ingredients: sw.ingredients });
      if (!opts.length) opts = SIDES.filter(function (x) { return hasGroup(x.comp, "veg") && !dislikedIn(x).length; });
      var cur = lc((sw.side || "").split(" — ")[0]);
      var at = -1;
      opts.forEach(function (o, i) { if (lc(o.name) === cur) at = i; });
      var nxt = opts[(at + 1) % opts.length];
      sw.side = sideText(nxt); sw.sideIngredients = nxt.ingredients.slice();
      render();
      act("setSide", { entryId: sw.id, side: sw.side, sideIngredients: sw.sideIngredients }).catch(function () { loadWeek(); });
      return;
    }
    if (a("data-remove-side")) {
      $("sheetBody").setAttribute("data-side-target", a("data-remove-side"));
      applySide("");
      return;
    }
    if (a("data-side-sheet")) { sideSheet(a("data-side-sheet")); return; }
    if (t.hasAttribute("data-pick-side")) { applySide(a("data-pick-side")); return; }
    if (a("data-steer")) { steer(a("data-steer")); return; }
    if (a("data-dislike-pick")) { closeSheet(); addDislike(a("data-dislike-pick")); return; }
    if (a("data-remove-meat")) { w.meats = meats().filter(function (h) { return h !== a("data-remove-meat"); }); saveWeekSoon(); render(); return; }
    if (a("data-leftovers")) {
      var le = S.log.filter(function (x) { return x.id === a("data-leftovers"); })[0];
      if (le) askLeftovers(le);
      return;
    }
    if (a("data-pick-leftover")) { saveLeftover($("sheetBody").getAttribute("data-entry"), a("data-pick-leftover")); return; }
    if (a("data-remove-staple")) { w.staples = staples().filter(function (h) { return h !== a("data-remove-staple"); }); saveWeekSoon(); render(); return; }
    if (a("data-vibe")) {
      var v = a("data-vibe");
      var at = lc(w.vibe).indexOf(lc(v));
      if (at !== -1) {
        // Tapping a chosen mood again takes it back out.
        w.vibe = (w.vibe.slice(0, at) + w.vibe.slice(at + v.length)).replace(/^[\s.,]+|[\s,]+$/g, "").replace(/\.\s*\./g, ".").trim();
      } else {
        w.vibe = w.vibe ? w.vibe.replace(/\s*$/, "") + (/[.!]$/.test(w.vibe.trim()) ? " " : ". ") + v : v;
      }
      saveWeekSoon(); render(); return;
    }
    if (a("data-saved-step")) {
      w.savedPerWeek = Math.min(TOTAL, Math.max(0, w.savedPerWeek + Number(a("data-saved-step"))));
      saveWeekSoon(); render(); return;
    }
    if (a("data-decide")) { decide(a("data-decide")); return; }
    if (a("data-goto")) { S.tab = a("data-goto"); render(); window.scrollTo(0, 0); return; }
    if (a("data-goto-deck")) { S.tab = "plan"; startDeck(); return; }
    if (a("data-hview")) { S.historyView = a("data-hview"); render(); return; }

    if (a("data-cook")) {
      var entry = S.log.filter(function (x) { return x.id === a("data-cook"); })[0];
      if (entry) askRating(entry);
      return;
    }
    if (a("data-rate")) {
      var id = $("sheetBody").getAttribute("data-entry");
      var rating = a("data-rate");
      closeSheet();
      var target = S.log.filter(function (x) { return x.id === id; })[0];
      if (target) { target.status = "Cooked"; target.rating = rating; target.cookedOn = isoLocal(new Date()); render(); }
      act("cooked", { entryId: id, rating: rating, cookedOn: isoLocal(new Date()) }).then(function () {
        if (rating === "Loved") toast("Added to favorites");
        render();
      }).catch(function () { loadWeek(); });
      if (target && !target.leftoverIdea) askLeftovers(target);
      return;
    }
    if (a("data-heart")) {
      var he = S.log.filter(function (x) { return x.id === a("data-heart"); })[0];
      if (!he) return;
      var hi = he.ideaId ? ideaById(he.ideaId) : null;
      var value = !(hi && hi.favorite);
      if (hi) hi.favorite = value;
      render();
      act("favorite", { entryId: he.id, value: value }).then(function () {
        if (value) toast("Added to favorites");
        render();
      }).catch(function () { loadWeek(); });
      return;
    }
    if (a("data-unheart-idea")) {
      var ui = ideaById(a("data-unheart-idea"));
      if (ui) ui.favorite = false;
      render();
      act("favoriteIdea", { ideaId: a("data-unheart-idea"), value: false }).then(render).catch(function () { loadWeek(); });
      return;
    }
    if (t.hasAttribute("data-tonight")) {
      save(tonightKey(), a("data-tonight") || null); render(); return;
    }
    if (a("data-move-next")) {
      var mv = S.log.filter(function (x) { return x.id === a("data-move-next"); })[0];
      closeSheet();
      if (mv) {
        mv.weekOf = addDays(thisMonday(), 7);
        toast(mv.name + " moved to next week");
        render();
        act("moveToWeek", { entryId: mv.id, weekOf: mv.weekOf }).then(render).catch(function () { loadWeek(); });
      }
      return;
    }
    if (a("data-pantry-add")) {
      w.useUp = uniq(w.useUp.concat([a("data-pantry-add")]));
      saveWeekSoon(); render(); return;
    }
    if (a("data-home-go")) { var hg = a("data-home-go").split("|"); goWeek(hg[0], hg[1]); return; }
    if (t.hasAttribute("data-step")) {
      if (saveTimer) saveWeekNow();
      S.planStep = +a("data-step"); render(); window.scrollTo(0, 0); return;
    }
    if (a("data-want")) {
      var wv = a("data-want");
      var cur = wants();
      w.wants = cur.some(function (x) { return lc(x) === lc(wv); }) ? cur.filter(function (x) { return lc(x) !== lc(wv); }) : cur.concat([wv]);
      saveWeekSoon(); render(); return;
    }
    if (a("data-remove-want")) {
      w.wants = wants().filter(function (x) { return x !== a("data-remove-want"); });
      saveWeekSoon(); render(); return;
    }
    if (a("data-remove-pick")) {
      var rp = S.log.filter(function (x) { return x.id === a("data-remove-pick"); })[0];
      if (!rp) return;
      S.log = S.log.filter(function (x) { return x.id !== rp.id; });
      render();
      act("removeFromWeek", { entryId: rp.id }).catch(function () { loadWeek(); });
      return;
    }
    if (a("data-taco-kind")) { setTacoKind(a("data-taco-kind")); return; }
    if (a("data-taco")) {
      if (a("data-taco") === "toggle") {
        if (w.tacoNight === "off") { w.tacoNight = "on"; ensureTacos(); }
        else { w.tacoNight = "off"; toast("Taco night is off"); }
      } else if (a("data-taco") === "skip") {
        var sk = tacoEntry();
        w.tacoNight = "skip";
        if (sk) {
          S.log = S.log.filter(function (x) { return x.id !== sk.id; });
          act("removeFromWeek", { entryId: sk.id }).catch(function () { loadWeek(); });
        }
      } else if (a("data-taco") === "add") { w.tacoNight = "on"; tacoAdding[S.weekOf] = false; ensureTacos(); }
      saveWeekSoon(); render();
      return;
    }
    if (a("data-remove")) {
      var re = S.log.filter(function (x) { return x.id === a("data-remove"); })[0];
      if (!re) return;
      if (isTaco(re)) { w.tacoNight = "skip"; saveWeekSoon(); }
      toast("Took off " + re.name);
      S.log = S.log.filter(function (x) { return x.id !== re.id; });
      render();
      act("removeFromWeek", { entryId: re.id }).catch(function () { loadWeek(); });
      return;
    }
    if (a("data-readd-entry") || a("data-readd-idea")) {
      var meal;
      if (a("data-readd-entry")) {
        var src = S.log.filter(function (x) { return x.id === a("data-readd-entry"); })[0];
        meal = Object.assign(mealPayload(src), { source: src.ideaId ? "Saved" : "New idea", why: "Added back." });
      } else {
        var card = savedCard(ideaById(a("data-readd-idea")));
        meal = Object.assign(mealPayload(card), { why: "Added back." });
      }
      if (weekEntries().length >= TOTAL && !confirm("You already have " + TOTAL + " dinners this week. Add it anyway?")) return;
      act("addToWeek", { weekOf: S.weekOf, meal: meal }).then(function () { toast("Added to this week"); render(); }).catch(function () {});
      return;
    }

    switch (a("data-act")) {
      case "start-deck": startDeck(); break;
      case "edit-inputs": S.planMode = "inputs"; S.planStep = 0; S.inputsOpen = true; render(); break;
      case "retry": S.loading = true; S.error = null; start(); break;
      case "retry-ai": case "more-ai": S.deck.aiRounds = 0; S.deck.aiError = null; fetchIdeas(); render(); break;
      case "close-sheet": leftoverReq++; closeSheet(); break;
      case "steer": S.deck.steer = true; render(); break;
      case "saved-on": S.deck.savedOff = false; S.deck.savedPasses = 0; S.deck.saved = rankSaved().filter(function (x) { return !S.deck.shown[lc(x.name)]; }); if (!S.deck.current) nextCard(); render(); break;
      case "remove-side": if (S.deck && S.deck.current) { S.deck.current.customSide = null; render(); } break;
      case "swap-side": if (S.deck && S.deck.current) { S.deck.current.sideIndex = (S.deck.current.sideIndex || 0) + 1; render(); } break;
      case "keep-going": steer(""); break;
      case "dislike":
        var dc = S.deck && S.deck.current;
        openSheet("<h2>What don't you like?</h2><p class=\"hint\">We won't show dinners with it again.</p>" +
          '<div class="chips">' + (dc ? (dc.ingredients || []) : []).map(function (x) { return '<button class="chip" data-dislike-pick="' + esc(x) + '">' + esc(x) + "</button>"; }).join("") + "</div>" +
          '<form class="add-input" data-add="dislike"><input name="item" placeholder="Something else, e.g. Beans" autocomplete="off"><button class="btn small">Add</button></form>' +
          '<button class="btn block ghost" style="margin-top:0.8rem" data-act="close-sheet">Cancel</button>');
        break;
      case "edit-meats": S.editMeats = !S.editMeats; render(); break;
      case "reset-meats": w.meats = DEFAULT_MEATS.slice(); saveWeekSoon(); render(); break;
      case "recipes": S.weekView = "recipes"; loadRecipes(); render(); window.scrollTo(0, 0); break;
      case "recipes-back": S.weekView = "list"; render(); break;
      case "print": printWhenReady(); break;
      case "more-leftovers":
        var lid = $("sheetBody").getAttribute("data-entry");
        var lentry = S.log.filter(function (x) { return x.id === lid; })[0];
        if (lentry) askLeftovers(lentry, JSON.parse($("sheetBody").getAttribute("data-avoid") || "[]"));
        break;
      case "eating-out": eatingOut(); break;
      case "see-to-try": S.tab = "history"; S.historyView = "favorites"; render(); window.scrollTo(0, 0); break;
      case "pantry-dismiss": save("mp:pantry-dismiss:" + S.weekOf, load("mp:pantry-dismiss:" + S.weekOf, []).concat(pantryLeft())); render(); break;
      case "carry-over":
        weekEntries(addDays(S.weekOf, -7)).filter(function (x) { return x.status === "Planned"; }).forEach(function (x) {
          x.weekOf = S.weekOf;
          act("moveToWeek", { entryId: x.id, weekOf: S.weekOf }).catch(function () { loadWeek(); });
        });
        render();
        break;
      case "copy-groceries":
        var g = groceryItems();
        var checked = load("mp:grocery:" + S.weekOf, []);
        var lines = [];
        CATEGORY_ORDER.forEach(function (cat) {
          var items = g.items.filter(function (it) { return categorize(it.name) === cat && checked.indexOf(it.key) === -1; });
          if (!items.length) return;
          lines.push(cat.toUpperCase());
          items.forEach(function (it) { lines.push("☐ " + it.name); });
          lines.push("");
        });
        var text = "Groceries for the week of " + fmtShort(S.weekOf) + "\n\n" + (lines.join("\n").trim() || "Nothing left to buy!");
        var copyIt = function () {
          if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast("Copied! Paste it in a text."); });
        };
        // On phones this opens the share sheet (Messages, Notes, AirDrop…).
        if (navigator.share) navigator.share({ title: "Grocery list", text: text }).catch(function (err) { if (!err || err.name !== "AbortError") copyIt(); });
        else copyIt();
        break;
      case "clear-checked":
        save("mp:grocery:" + S.weekOf, []);
        render();
        break;
    }
  });

  start();
})();
