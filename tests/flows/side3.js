const { chromium, devices } = require("playwright");
const assert = (c, m) => { if (!c) { console.log("FAIL:", m); process.exitCode = 1; } else console.log("ok  :", m); };
const BASE = "http://localhost:8936";
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices["iPhone 13"] });
  await ctx.addInitScript(() => localStorage.setItem("mp:passcode", JSON.stringify("1234")));
  const page = await ctx.newPage();
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(BASE + "/");
  await page.locator('.home-week').nth(1).locator('.actions .btn').click();
  await page.waitForSelector(".step h2");
  await page.locator('[data-step="3"]').first().click(); await page.click('[data-act="start-deck"]');
  await page.waitForSelector(".suggestion h3");
  while (!(await page.locator('.suggestion [data-act="remove-side"]').count())) { await page.click('[data-decide="skip"]'); await page.waitForTimeout(200); }
  await page.screenshot({ path: "shot7-card.png" });
  await page.click('.suggestion [data-act="remove-side"]');
  assert(await page.locator(".suggestion .side-line").count() === 0 && /\+ Add a side/.test(await page.textContent(".suggestion")), "× removes the side on the card");
  assert(await page.locator('[data-decide="later"]').count() === 0, "separate Save-to-list link is gone");
  await page.click('[data-decide="yes"]');
  await page.waitForTimeout(400);
  // Not this week on a new idea saves it.
  await page.waitForSelector(".badge.new", { timeout: 20000 }).catch(() => {});
  for (let i = 0; i < 6 && !(await page.locator(".badge.new").count()); i++) { await page.click('[data-decide="yes"]'); await page.waitForTimeout(300); }
  const n = await page.textContent(".suggestion h3");
  await page.click('[data-decide="skip"]');
  await page.waitForSelector("text=Saved for another week");
  await page.waitForTimeout(500);
  const b = await (await fetch(BASE + "/__calls")).json();
  const saved = Object.values(b.pages).find((p) => p.parent.database_id === "3bd698d5a9c080d5ab2ffb8a60bfcce9" && p.properties.Name.title[0].text.content === n);
  assert(saved && saved.properties.Tags.multi_select[0].name === "To try", "Not this week on a new recipe adds it to Meal Ideas as To try: " + n);
  await page.click('.tabbar [data-tab="week"]');
  const withSide = page.locator(".meal-item", { has: page.locator("[data-remove-side]") }).first();
  const nm = await withSide.locator("h3").textContent();
  await withSide.locator("[data-remove-side]").click();
  await page.waitForTimeout(500);
  const card = page.locator(".meal-item", { hasText: nm });
  assert(/\+ Add a side/.test(await card.textContent()), "× removes the side on This week: " + nm);
  console.log("page errors:", errors); if (errors.length) process.exitCode = 1;
  await browser.close();
})();
