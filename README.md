# What's for Dinner

A small phone-friendly app for picking **5 dinners a week** by saying yes or no to suggestions, instead of coming up with ideas from scratch.

0. **Home** — this week and next week side by side: what's planned, what's been cooked, and buttons to keep planning, see the dinners, or open the grocery list for either week.
1. **Planning** (from the buttons on Home) — one question per screen, with Back and Next: what meat you have, anything to use up (plus anything probably left from last week), anything you want this week (one box: a dinner like "salmon tortellini", an ingredient, or a mood like "soup"; suggestions work these in first and tell you "You asked for…"), and taco night (pick the kind, or skip it this week). Then tap **Show me dinners** and go through suggestions. Once a week has dinners, **Keep planning** skips the questions and goes straight to suggestions (**Edit answers** opens them again) one card at a time: **Yes**, **Not this week**, or **Never**. Each card says why it was suggested, flags dinners that use up things that will spoil, and links the recipe. Every dinner comes with an easy side (a vegetable, salad or starch) unless it's already a full meal like a soup or casserole; tap **Swap** for a different one, or **Change** / **+ Add a side** to type your own ("mashed potatoes") on any dinner, even ones that don't need a side. The ✕ next to a side removes it. New recipes from the web are only suggested if they're rated 4.3★ or higher with at least 10 reviews; the app checks the rating on the recipe's own page when it can. **Taco night** is one of the 5 dinners each week unless you skip it (last step of Plan, or turn it off there). It adds nothing to the grocery list, so add what you need yourself. Next week starts with the same tacos. Take it off a week to skip just that week, or turn it off under **Every week ✓**. Meals you pass on rotate to the back for about four weeks (tracked in Notion as **Last Passed**), so a different set comes up first next time. If you pass on 9 of your saved meals in a row, the app switches to new recipes only (you can switch back). Saying **Not this week** to a new recipe still saves it to Meal Ideas tagged "To try", so it can come back in a later week. Under each card: **This reminds me — we don't like…** (adds a food to your never list, kept under Settings), and **Change direction**. After 12 ideas without filling the week, the app asks which direction to go (lighter, Mexican, quicker, or your own words) and looks for different recipes. Under Use up, **Left from last week?** suggests things that are probably still around: last week's use-up items no cooked dinner used, and groceries you checked off for dinners that didn't get made. Tap to add them. Once a dinner you picked uses something on hand (say, the head of broccoli), later suggestions stop counting on it, and any card that would need more of it says so.
2. **Week** — your 5 dinners, in any order. Dinners that use up perishables are flagged to cook first. Tap **Cooked it** and rate it: Loved it (saved to favorites), Fine, or Not again (never suggested again). Then pick a way to use the leftovers; the plan is saved on that dinner. **Print recipes** puts every recipe you need for the week on one printable page (uncheck the ones you know). Dinners that didn't get made can be moved to the next week.
3. **Groceries** — built from the week's dinners, minus what you have and your staples. If two dinners need the same thing you have, the second one's share goes on the list. **Share list** sends it by text, Notes or any app on your phone.
On the Week tab, **Plan next week →** jumps ahead (and **← This week** jumps back).

4. **History** — everything you've cooked, with ratings, your favorites, and the ideas you saved to try. Add any of them back to this week in one tap.

You can add it to your phone's home screen (Share → Add to Home Screen) and it opens full screen like an app.

## Running it

It's a static site plus two small serverless functions — no build step. Deploy the repo to Vercel as-is.

**With no setup**, it works on one device: your 30 saved dinners are built in, and everything is stored in that browser. Suggestions come only from your saved dinners.

### Turn on Notion sync (shared between phones)

1. Create an internal integration at [notion.so/my-integrations](https://www.notion.so/my-integrations) and copy its secret.
2. In Notion, open the **Meal Ideas** page (the page that contains your Meal Ideas database), click **···** → **Connections**, and add the integration. It has to be the page, not just the database, so the app can create two new databases next to it.
3. In Vercel → Settings → Environment Variables, add `NOTION_TOKEN` with the secret, then redeploy.

The first time it runs, the app:

- adds a few fields to **Meal Ideas**: Leftover Idea, Leftover Ingredients, Last Made, Times Made, Never Suggest. Your existing meals and fields are left as they are.
- creates **Meal Log** (every dinner you planned or cooked, with ratings and leftover plans, so it doubles as your history) and **Weekly Plans** (your meat list, what you had on hand, what to use up, and the week's vibe) inside the Meal Ideas page.

Hearting a dinner, or rating it "Loved it", adds it to Meal Ideas as a favorite. To let a "Never" meal back in, uncheck **Never Suggest** on it in Meal Ideas, or delete its "Never" row in Meal Log.

### Turn on new ideas from Claude

Add `ANTHROPIC_API_KEY` in Vercel (from [console.anthropic.com](https://console.anthropic.com)) and redeploy. Claude then searches the web for real recipes that use what you have and fit the week, and writes a leftover meal for each. By default, each week is 2 of your saved meals plus 3 new ideas; change the mix under **Settings** on the Plan tab. Each batch of ideas costs a few cents (up to 5 web searches at $10 per 1,000, plus tokens).

### Lock it with a passcode (recommended)

Once Notion or Claude is connected, anyone who finds the URL could read your meals or use your API key. Add `APP_PASSCODE` in Vercel with any passcode you like; the app asks for it once on each phone.

### All settings

| Variable | Needed for |
|---|---|
| `NOTION_TOKEN` | Syncing meals, history and weekly plans through Notion |
| `ANTHROPIC_API_KEY` | New recipe ideas from the web |
| `APP_PASSCODE` | Locking the app (recommended once either of the above is set) |
| `NOTION_DATABASE_ID` | Only if you use a different Meal Ideas database |
| `MEAL_LOG_DATABASE_ID`, `WEEKLY_PLANS_DATABASE_ID` | Only if the integration can't reach the Meal Ideas page, so the app can't create these itself |
| `ANTHROPIC_MODEL` | Optional; defaults to `claude-sonnet-5-6` |

## Files

- `index.html` — the whole app
- `api/state.js` — reads and saves meals, the week, and history in Notion
- `api/suggest.js` — asks Claude (with web search) for new dinner ideas, and for leftover ideas
- `api/recipe.js` — reads a recipe from its page for printing, or has Claude write one
- `api/_notion.js`, `api/_claude.js`, `api/_auth.js` — shared helpers
- `manifest.webmanifest`, `icon*.png`, `icon.svg` — home-screen app icon

## How the code is organized

- `index.html` is the page, `styles.css` the colors and fonts, `app.js` everything the app does.
- `api/` holds the server functions Vercel runs (Notion, Claude, recipes).
- `tests/` has browser tests. `tests/devserver.js` runs the app on your computer with a fake Notion and a fake Claude, so tests never touch your real data or cost anything.

## Running the tests

```
npm install --no-save playwright
npx playwright install chromium
npm test              # all of them
npm test -- skip      # just the ones with "skip" in the name
```

GitHub runs the same tests on every push (see the Actions tab) and marks the commit with a red X if something broke.

