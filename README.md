# Meal Planner

A single static `index.html` for planning breakfast, lunch, and dinner across the week, matching meals to what's in your fridge, and generating a grocery list. No build step, no framework.

## How it works without any setup

Open `index.html` (or deploy the repo to Vercel with zero config). The app ships with 46 starter meals embedded directly in the page and stores your week plan, fridge state, and grocery checklist in `localStorage`. The header shows "⚪ Local only" — everything works, it just isn't synced anywhere else.

## Optional: sync meals with Notion

The app can read and write meals from a real Notion database (a "Meal Ideas" database with `Name`, `Meal`, `Key Ingredients`, `Food Groups`, and `Effort` properties) instead of the embedded list. To turn this on:

1. Go to [notion.so/my-integrations](https://www.notion.so/my-integrations) and create a new internal integration. Copy its secret token.
2. Open your "Meal Ideas" database in Notion, click **···** → **Connections**, and add the integration you just created.
3. In your Vercel project settings, add an environment variable `NOTION_TOKEN` with that secret.
4. (Optional) If your database isn't the one this project defaults to, also set `NOTION_DATABASE_ID` to your database's ID.
5. Redeploy. The header will show "🟢 Synced with Notion", and meals added through the "Add your own meal" form will be created as pages in Notion automatically.

### Seeding the starter breakfast/lunch meals

The 16 starter breakfast/lunch meals are already embedded as local fallback data, but if you want them to exist as real pages in your Notion database too, run the included seed script once, locally, with your token:

```
NOTION_TOKEN=secret_xxx node scripts/seed-notion.mjs
```

It's idempotent — safe to re-run, it skips any meal name that already exists.

## Data model

Each meal has `name`, `key` (ingredients), `comp` (food groups present: `protein`, `starch`, `veg`, `fruit`, `dairy`), `effort` (`easy`/`medium`/`hard`), and `mealTypes` (`breakfast`/`lunch`/`dinner`). A meal is considered **balanced** if it has protein + starch + at least one of veg/fruit/dairy — this is shown as a badge everywhere meals appear, with a plain-language note on what's missing otherwise.

## Deploying

This is a static site with one serverless function (`api/meals.js`). Push to a Git repo and import it into Vercel — no build command or output directory needs to be configured.
