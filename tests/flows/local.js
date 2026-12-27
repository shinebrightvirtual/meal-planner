const { chromium, devices } = require("playwright");
const assert = (cond, msg) => { if (!cond) { console.log("FAIL:", msg); process.exitCode = 1; } else console.log("ok  :", msg); };

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices["iPhone 13"] });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/404|Failed to load/.test(m.text())) errors.push(m.text()); });

  await page.goto("http://localhost:8935/");
  await page.locator('.home-week').nth(1).locator('.actions .btn').click();
  await page.waitForSelector(".step h2");
  assert((await page.textContent("#syncDot")).includes("this device"), "local mode label");
  assert((await page.textContent("#weekLabel")) === "Week of Dec 28", "Sunday plans the coming week: " + await page.textContent("#weekLabel"));

  await page.click('[data-toggle-have="Ground beef"]');
  await page.locator('[data-step="1"]').first().click(); await page.fill('form[data-add="useUp"] input', "Spinach");
  await page.press('form[data-add="useUp"] input', "Enter");
  await page.locator('[data-step="2"]').first().click();
  await page.fill('form[data-add="want"] input', "soup"); await page.press('form[data-add="want"] input', "Enter");
  await page.screenshot({ path: "shot-plan.png", fullPage: true });
  await page.locator('[data-step="3"]').first().click(); await page.click('[data-act="start-deck"]');
  await page.waitForSelector(".suggestion h3");

  const seen = [];
  const first = await page.textContent(".suggestion h3");
  seen.push(first);
  const firstWhy = await page.textContent(".suggestion .why");
  console.log("     first card:", first, "|", firstWhy);
  assert(/ground beef|favorite|soup|one of ours/i.test(firstWhy + first), "first card reflects inputs");
  await page.screenshot({ path: "shot-deck.png", fullPage: true });

  // Never on the first, skip the second, then yes to five.
  await page.click('[data-decide="never"]');
  seen.push(await page.textContent(".suggestion h3"));
  await page.click('[data-decide="skip"]');
  for (let i = 0; i < 4; i++) { // taco night is the fifth
    seen.push(await page.textContent(".suggestion h3"));
    await page.click('[data-decide="yes"]');
  }
  assert(new Set(seen).size === seen.length, "no card repeats: " + seen.join(" | "));
  await page.waitForSelector("text=dinners picked");

  await page.click('.tabbar [data-tab="week"]');
  const weekNames = await page.$$eval(".meal-item h3", (els) => els.map((e) => e.textContent));
  assert(weekNames.length === 5, "5 dinners in week: " + weekNames.join(", "));
  assert(!weekNames.includes(seen[0]) && !weekNames.includes(seen[1]), "never/skip not in week");
  assert((await page.$$(".leftover")).length === 0, "no leftover blurbs on planned dinners");
  await page.screenshot({ path: "shot-week.png", fullPage: true });

  // Cook a non-favorite and love it.
  const target = weekNames.find((n) => n !== "Chicken and Rice" && n !== "Potstickers");
  const card = page.locator(".meal-item", { hasText: target });
  await card.locator("[data-cook]").click();
  await page.click('[data-rate="Loved"]');
  await page.waitForSelector("text=Leftovers from");
  const choices = await page.$$eval("[data-pick-leftover]", (b) => b.map((x) => x.textContent));
  assert(choices.length >= 2, "leftover ideas offered after cooking (no Claude): " + choices.join(" | "));
  await page.click("[data-pick-leftover] >> nth=0");
  await page.waitForTimeout(100);
  assert((await card.textContent()).includes("Leftovers plan:"), "picked leftover plan shows on the cooked dinner");
  // Edit the meat list.
  await page.click('.tabbar [data-tab="home"]'); await page.locator('.home-week').nth(1).locator('[data-home-go$="|plan"]').click();
  await page.click('[data-act="edit-inputs"]');
  await page.click('[data-act="edit-meats"]');
  await page.click('[data-remove-meat="Tofu"]');
  await page.fill('form[data-add="meats"] input', "Chicken tenders");
  await page.press('form[data-add="meats"] input', "Enter");
  await page.click('[data-act="edit-meats"]');
  assert(await page.locator('[data-toggle-have="Chicken tenders"]').count() === 1 && await page.locator('[data-toggle-have="Tofu"]').count() === 0, "meat list edited");
  await page.screenshot({ path: "shot-plan2.png", fullPage: true });
  await page.click('.tabbar [data-tab="week"]');
  assert(await card.locator(".heart.on").count() === 1, "loved dinner gets hearted: " + target);

  await page.click('.tabbar [data-tab="groceries"]');
  const grocery = await page.textContent("#tab-groceries");
  assert(!/\bGround beef\b/.test(grocery.split("Not on the list")[0]), "ground beef (have) excluded from list");
  assert(!/\bButter\b/.test(grocery.split("Not on the list")[0]), "butter (staple) excluded from list");
  await page.screenshot({ path: "shot-groceries.png", fullPage: true });

  await page.click('.tabbar [data-tab="history"]');
  assert((await page.textContent("#tab-history")).includes(target), "history lists the cooked dinner");
  await page.click('[data-hview="favorites"]');
  assert((await page.textContent("#tab-history")).includes(target), "loved dinner is now a favorite");
  await page.screenshot({ path: "shot-history.png", fullPage: true });

  // Persists across reload, and the blocked meal stays blocked.
  await page.reload();
  await page.waitForSelector(".home-week");
  await page.click('.tabbar [data-tab="week"]');
  assert((await page.$$(".meal-item")).length === 5, "week persists after reload");
  const local = await page.evaluate(() => JSON.parse(localStorage.getItem("mp:local")));
  const blocked = local.ideas.find((i) => i.name === seen[0]);
  assert(blocked && blocked.neverSuggest, "never-suggest persisted for " + seen[0]);

  console.log("page errors:", errors);
  if (errors.length) process.exitCode = 1;
  await browser.close();
})();
