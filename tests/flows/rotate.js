// needs: MORE_IDEAS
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
  const firstSaved = await page.textContent(".suggestion h3");
  // Pass on saved meals only; let new ideas go by with skip too but count saved.
  let savedPassed = 0, seq = [];
  for (let i = 0; i < 30 && savedPassed < 9; i++) {
    await page.waitForSelector(".suggestion h3");
    const isSaved = (await page.locator(".badge.saved, .badge.fav").count()) > 0;
    seq.push((isSaved ? "S:" : "N:") + (await page.textContent(".suggestion h3")));
    await page.click('[data-decide="skip"]');
    if (isSaved) savedPassed++;
    await page.waitForTimeout(200);
    if (await page.locator("text=What are you in the mood for?").count()) await page.click('[data-act="keep-going"]');
  }
  console.log(seq.join(" | "));
  await page.waitForSelector("text=New recipes only", { timeout: 25000 });
  assert(true, "switched to new recipes after 9 saved passes");
  await page.screenshot({ path: "shot9-newonly.png" });
  const after = [];
  for (let i = 0; i < 3; i++) {
    if (!(await page.locator(".suggestion h3").count())) break;
    after.push(((await page.locator(".badge.new").count()) ? "N:" : "S:") + await page.textContent(".suggestion h3"));
    await page.click('[data-decide="skip"]'); await page.waitForTimeout(300);
  }
  assert(after.length && after.every((x) => x.startsWith("N:")), "only new recipes afterwards: " + after.join(" | "));
  const b = await (await fetch(BASE + "/__calls")).json();
  const passedIdeas = Object.values(b.pages).filter((p) => p.properties["Last Passed"] && p.properties["Last Passed"].date);
  assert(passedIdeas.length >= 9, "Last Passed saved in Notion for " + passedIdeas.length + " meals");
  // Next week: the meals passed on should rotate to the back.
  await page.click("#homeLink"); await page.click(".home-more");
  await page.waitForSelector(".step h2");
  await page.locator('[data-step="3"]').first().click(); await page.click('[data-act="start-deck"]');
  await page.waitForSelector(".suggestion h3");
  const nextFirst = await page.textContent(".suggestion h3");
  assert(!seq.concat(after).some((x) => x.slice(2) === nextFirst), "next week starts with something not passed on: " + nextFirst + " (last week started with " + firstSaved + ")");
  console.log("page errors:", errors); if (errors.length) process.exitCode = 1;
  await browser.close();
})();
