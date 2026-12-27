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
  await page.waitForSelector(".home-week");
  await page.screenshot({ path: "shot18-home.png" });
  assert((await page.evaluate(() => getComputedStyle(document.getElementById("homeLink")).fontFamily)).includes("Boogaloo"), "title uses Boogaloo");
  // Plan next week: only tacos so far, so questions show
  await page.locator('.home-week').nth(1).locator('.actions .btn').click();
  await page.waitForSelector(".step h2");
  assert(true, "week with only tacos still asks the questions");
  await page.locator('[data-step="3"]').first().click();
  await page.click('[data-act="start-deck"]');
  await page.waitForSelector(".suggestion h3");
  await page.click('[data-decide="yes"]');
  await page.waitForTimeout(800);
  // go home, then Keep planning should skip the questions
  await page.click("#homeLink"); await page.waitForTimeout(400);
  await page.screenshot({ path: "shot18-home2.png" });
  await page.locator('.home-week').nth(1).locator('.actions .btn').click();
  await page.waitForTimeout(800);
  assert(!(await page.locator(".step h2").count()) && (await page.locator(".suggestion h3").count()), "Keep planning skips straight to suggestions");
  await page.screenshot({ path: "shot18-deck.png" });
  await page.click('[data-act="edit-inputs"]'); await page.waitForTimeout(300);
  assert(await page.locator(".step h2").count(), "Edit answers opens the questions");
  // X-ing a dinner off the week happens right away, no "are you sure?"
  let dialogs = 0; page.on("dialog", (dg) => { dialogs++; dg.accept(); });
  await page.click('.tabbar [data-tab="week"]'); await page.waitForSelector("[data-remove]");
  const before = await page.locator("[data-remove]").count();
  await page.locator("[data-remove]").first().click(); await page.waitForTimeout(500);
  assert(dialogs === 0 && (await page.locator("[data-remove]").count()) === before - 1, "X removes a dinner without asking");
  const d = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  await d.addInitScript(() => localStorage.setItem("mp:passcode", JSON.stringify("1234")));
  await d.goto(BASE + "/"); await d.waitForSelector(".home-week"); await d.waitForTimeout(600);
  await d.screenshot({ path: "shot18-desktop.png" });
  console.log("page errors:", errors); if (errors.length) process.exitCode = 1;
  await browser.close();
})();
