// One-time helper: creates the starter breakfast/lunch meals as pages in the
// "Meal Ideas" Notion database. Safe to re-run — it skips any name that
// already exists in the database.
//
// Usage:
//   NOTION_TOKEN=secret_xxx node scripts/seed-notion.mjs
//
// Requires Node 18+ (for global fetch).

const NOTION_VERSION = "2022-06-28";
const DATABASE_ID = process.env.NOTION_DATABASE_ID || "3bd698d5a9c080d5ab2ffb8a60bfcce9";
const TOKEN = process.env.NOTION_TOKEN;

if (!TOKEN) {
  console.error("Set NOTION_TOKEN before running this script.");
  process.exit(1);
}

const NEW_MEALS = [
  { name: "Eggs and toast", mealTypes: ["breakfast"], key: ["Eggs", "Bread", "Butter"], comp: ["protein", "starch"], effort: "easy" },
  { name: "Overnight oats", mealTypes: ["breakfast"], key: ["Oats", "Milk", "Peanut butter", "Berries"], comp: ["starch", "dairy", "protein", "fruit"], effort: "easy" },
  { name: "Greek yogurt with granola", mealTypes: ["breakfast"], key: ["Greek yogurt", "Granola", "Honey", "Berries"], comp: ["dairy", "protein", "starch", "fruit"], effort: "easy" },
  { name: "Breakfast burrito", mealTypes: ["breakfast"], key: ["Eggs", "Sausage", "Cheese", "Tortilla"], comp: ["protein", "dairy", "starch"], effort: "medium" },
  { name: "Smoothie", mealTypes: ["breakfast"], key: ["Protein powder", "Banana", "Spinach", "Milk"], comp: ["protein", "fruit", "veg", "dairy"], effort: "easy" },
  { name: "Avocado toast with egg", mealTypes: ["breakfast"], key: ["Avocado", "Bread", "Eggs"], comp: ["veg", "starch", "protein"], effort: "easy" },
  { name: "Turkey and cheese roll-ups", mealTypes: ["lunch"], key: ["Turkey", "Cheese"], comp: ["protein", "dairy"], effort: "easy" },
  { name: "Tuna salad on toast", mealTypes: ["lunch"], key: ["Tuna", "Mayo", "Bread", "Celery"], comp: ["protein", "starch", "veg"], effort: "easy" },
  { name: "Egg salad sandwich", mealTypes: ["lunch"], key: ["Eggs", "Mayo", "Bread", "Lettuce"], comp: ["protein", "starch", "veg"], effort: "easy" },
  { name: "Chicken salad on croissant", mealTypes: ["lunch"], key: ["Chicken", "Mayo", "Croissant", "Grapes"], comp: ["protein", "starch", "fruit"], effort: "easy" },
  { name: "Quesadilla", mealTypes: ["lunch"], key: ["Tortilla", "Cheese", "Chicken"], comp: ["starch", "dairy", "protein"], effort: "easy" },
  { name: "Grilled cheese and tomato soup", mealTypes: ["lunch"], key: ["Bread", "Cheese", "Tomato"], comp: ["starch", "dairy", "veg"], effort: "easy" },
  { name: "Deli sandwich", mealTypes: ["lunch"], key: ["Deli meat", "Cheese", "Bread", "Lettuce", "Tomato"], comp: ["protein", "dairy", "starch", "veg"], effort: "easy" },
  { name: "Leftovers bowl", mealTypes: ["lunch", "dinner"], key: ["Leftover protein", "Rice", "Vegetables"], comp: ["protein", "starch", "veg"], effort: "easy" },
  { name: "Charcuterie plate", mealTypes: ["lunch"], key: ["Cured meats", "Cheese", "Crackers", "Grapes"], comp: ["protein", "dairy", "starch", "fruit"], effort: "easy" },
  { name: "Loaded baked potato", mealTypes: ["lunch"], key: ["Potato", "Cheese", "Bacon", "Sour cream", "Broccoli"], comp: ["starch", "dairy", "protein", "veg"], effort: "medium" }
];

function titleCase(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

async function existingNames() {
  const names = new Set();
  let cursor;
  do {
    const r = await fetch(`https://api.notion.com/v1/databases/${DATABASE_ID}/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        "Notion-Version": NOTION_VERSION,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(cursor ? { start_cursor: cursor, page_size: 100 } : { page_size: 100 })
    });
    if (!r.ok) throw new Error(`Query failed: ${r.status} ${await r.text()}`);
    const data = await r.json();
    for (const page of data.results) {
      const title = page.properties.Name?.title?.[0]?.plain_text;
      if (title) names.add(title);
    }
    cursor = data.has_more ? data.next_cursor : undefined;
  } while (cursor);
  return names;
}

async function createMeal(meal) {
  const properties = {
    Name: { title: [{ text: { content: meal.name } }] },
    Meal: { multi_select: meal.mealTypes.map((t) => ({ name: titleCase(t) })) },
    "Key Ingredients": { multi_select: meal.key.map((k) => ({ name: k })) },
    "Food Groups": { multi_select: meal.comp.map((c) => ({ name: titleCase(c) })) },
    Effort: { select: { name: titleCase(meal.effort) } }
  };
  const r = await fetch("https://api.notion.com/v1/pages", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      "Notion-Version": NOTION_VERSION,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ parent: { database_id: DATABASE_ID }, properties })
  });
  if (!r.ok) throw new Error(`Create failed for "${meal.name}": ${r.status} ${await r.text()}`);
}

const existing = await existingNames();
for (const meal of NEW_MEALS) {
  if (existing.has(meal.name)) {
    console.log(`Skipping "${meal.name}" — already exists.`);
    continue;
  }
  await createMeal(meal);
  console.log(`Created "${meal.name}".`);
}
console.log("Done.");
