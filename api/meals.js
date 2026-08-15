const NOTION_VERSION = "2022-06-28";
const DEFAULT_DATABASE_ID = "3bd698d5a9c080d5ab2ffb8a60bfcce9";
const PLANNER_MEAL_TYPES = ["breakfast", "lunch", "dinner"];

function titleCase(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function mapNotionPageToMeal(page) {
  const props = page.properties || {};
  const name = (props.Name && props.Name.title && props.Name.title[0] && props.Name.title[0].plain_text) || "";
  const mealTypes = ((props.Meal && props.Meal.multi_select) || [])
    .map((o) => o.name.toLowerCase())
    .filter((t) => PLANNER_MEAL_TYPES.indexOf(t) !== -1);
  const key = ((props["Key Ingredients"] && props["Key Ingredients"].multi_select) || []).map((o) => o.name);
  const comp = ((props["Food Groups"] && props["Food Groups"].multi_select) || []).map((o) => o.name.toLowerCase());
  const effort = (props.Effort && props.Effort.select && props.Effort.select.name || "medium").toLowerCase();
  const favorite = (props.Favorite && props.Favorite.checkbox) || false;
  const link = (props.Link && props.Link.rich_text && props.Link.rich_text[0] && props.Link.rich_text[0].plain_text) || null;
  const tags = ((props.Tags && props.Tags.multi_select) || []).map((o) => o.name);
  return { name, mealTypes, key, comp, effort, favorite, link, tags, notionId: page.id };
}

async function queryAllMeals(token, databaseId) {
  let results = [];
  let cursor;
  do {
    const r = await fetch(`https://api.notion.com/v1/databases/${databaseId}/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Notion-Version": NOTION_VERSION,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(cursor ? { start_cursor: cursor, page_size: 100 } : { page_size: 100 })
    });
    if (!r.ok) {
      const text = await r.text();
      throw new Error(`Notion query failed: ${r.status} ${text}`);
    }
    const data = await r.json();
    results = results.concat(data.results);
    cursor = data.has_more ? data.next_cursor : undefined;
  } while (cursor);
  return results.map(mapNotionPageToMeal).filter((m) => m.name);
}

async function createMealPage(token, databaseId, meal) {
  const properties = {
    Name: { title: [{ text: { content: meal.name } }] },
    Meal: { multi_select: (meal.mealTypes || []).map((t) => ({ name: titleCase(t) })) },
    "Key Ingredients": { multi_select: (meal.key || []).map((k) => ({ name: k })) },
    "Food Groups": { multi_select: (meal.comp || []).map((c) => ({ name: titleCase(c) })) },
    Effort: { select: { name: titleCase(meal.effort || "medium") } }
  };
  const r = await fetch("https://api.notion.com/v1/pages", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Notion-Version": NOTION_VERSION,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ parent: { database_id: databaseId }, properties })
  });
  if (!r.ok) {
    const text = await r.text();
    throw new Error(`Notion create failed: ${r.status} ${text}`);
  }
  return mapNotionPageToMeal(await r.json());
}

module.exports = async (req, res) => {
  const token = process.env.NOTION_TOKEN;
  const databaseId = (process.env.NOTION_DATABASE_ID || DEFAULT_DATABASE_ID).replace(/-/g, "");

  if (!token) {
    res.status(200).json({ configured: false, meals: [] });
    return;
  }

  try {
    if (req.method === "GET") {
      const meals = await queryAllMeals(token, databaseId);
      res.status(200).json({ configured: true, meals });
      return;
    }

    if (req.method === "POST") {
      const body = req.body && typeof req.body === "object" ? req.body : JSON.parse(req.body || "{}");
      if (!body.name || typeof body.name !== "string") {
        res.status(400).json({ error: "Meal name is required" });
        return;
      }
      const meal = await createMealPage(token, databaseId, body);
      res.status(201).json({ meal });
      return;
    }

    res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
