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
  // Find a balanced saved meal with no side (Beef stew / Sausage soup / Tacos).
  for (let i = 0; i < 10 && !(await page.locator('.suggestion [data-side-sheet="card"]', { hasText: "+ Add a side" }).count()); i++) {
    await page.click('[data-decide="skip"]'); await page.waitForTimeout(200);
  }
  const name = await page.textContent(".suggestion h3");
  await page.click('[data-side-sheet="card"]');
  await page.screenshot({ path: "shot6-sheet.png" });
  await page.fill('form[data-add="side"] input', "mashed potatoes");
  await page.press('form[data-add="side"] input', "Enter");
  const line = await page.textContent(".suggestion .side-line");
  assert(/Mashed potatoes/.test(line) && /Boil until tender/.test(line), name + " now with: " + line);
  await page.screenshot({ path: "shot6-card.png" });
  await page.click('[data-decide="yes"]');
  await page.waitForTimeout(600);
  await page.click('.tabbar [data-tab="week"]');
  const card = page.locator(".meal-item", { hasText: name });
  assert(/Mashed potatoes/.test(await card.textContent()), "side kept on This week");
  await card.locator("[data-side-sheet]").click();
  await page.fill('form[data-add="side"] input', "corn on the cob");
  await page.press('form[data-add="side"] input', "Enter");
  await page.waitForTimeout(500);
  assert(/Corn on the cob/.test(await card.textContent()), "write-in side changed on This week");
  const b = await (await fetch(BASE + "/__calls")).json();
  const logId = Object.keys(b.dbs).find((k) => b.dbs[k].title === "Meal Log");
  const row = Object.values(b.pages).find((p) => p.parent.database_id === logId && p.properties.Name.title[0].text.content === name);
  assert(row.properties.Side.rich_text[0].text.content === "Corn on the cob", "write-in side saved to Notion");
  await card.locator("[data-side-sheet]").click();
  await page.click('[data-pick-side=""]');
  await page.waitForTimeout(300);
  assert(/\+ Add a side/.test(await card.textContent()), "No side clears it");
  await page.click('.tabbar [data-tab="groceries"]');
  console.log("page errors:", errors); if (errors.length) process.exitCode = 1;
  await browser.close();
})();
