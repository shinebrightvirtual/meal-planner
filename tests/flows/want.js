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
  assert(!(await page.locator(".tonight").count()), "no Tonight card");
  await page.screenshot({ path: "shot17-home.png" });
  await page.locator('.home-week').nth(1).locator('.actions .btn').click();
  await page.waitForSelector(".step h2");
  const qs = [];
  for (let i = 0; i < 6; i++) { qs.push(await page.textContent(".step h2")); const nx = page.locator('.step-nav [data-step="' + (i + 1) + '"]'); if (!(await nx.count())) break; await nx.click(); }
  console.log("     steps:", qs.join(" | "));
  assert(qs.length === 4 && qs[2] === "Anything you want this week?", "4 steps, one 'want' step");
  await page.locator('[data-step="2"]').first().click();
  for (const x of ["salmon tortellini", "something with steak"]) { await page.fill('form[data-add="want"] input', x); await page.press('form[data-add="want"] input', "Enter"); await page.waitForTimeout(300); }
  assert(await page.locator('[data-remove-want="salmon tortellini"]').count() === 1, "wants listed");
  await page.screenshot({ path: "shot17-want.png" });
  await page.locator('[data-step="3"]').first().click();
  await page.click('[data-act="start-deck"]');
  await page.waitForSelector(".suggestion h3");
  await page.waitForTimeout(1500);
  const calls = JSON.stringify(await (await fetch(BASE + "/__calls")).json());
  assert(/They specifically asked for: salmon tortellini; something with steak/.test(calls), "Claude gets the wants");
  await page.screenshot({ path: "shot17-deck.png" });
  // desktop
  const d = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  await d.addInitScript(() => localStorage.setItem("mp:passcode", JSON.stringify("1234")));
  await d.goto(BASE + "/"); await d.waitForSelector(".home-week"); await d.waitForTimeout(500);
  const boxes = await d.$$eval(".home-grid .home-week", (els) => els.map((e) => e.getBoundingClientRect().top));
  assert(boxes.length >= 2 && boxes[1] > boxes[0] + 50, "desktop: weeks stacked in one column");
  await d.screenshot({ path: "shot17-desktop.png" });
  console.log("page errors:", errors); if (errors.length) process.exitCode = 1;
  await browser.close();
})();
