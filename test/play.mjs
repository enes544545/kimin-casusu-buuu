// Altı telefonla gerçek bir oyun: önce `npx wrangler dev --port 8799 --var FAST:12`
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire("/opt/")("playwright");
const URL_ = process.env.URL_ || "http://localhost:8799", names = ["Enes", "Ali", "Ayşe", "Can", "Ece", "Mert"];
mkdirSync("shots", { recursive: true });
const b = await chromium.launch(), ph = [], errs = [];
for (const n of names) { const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on("pageerror", e => errs.push(n + ": " + e)); p.on("console", m => m.type() === "error" && errs.push(n + ": " + m.text())); p.n = n; ph.push(p); }
const shot = (p, n) => p.screenshot({ path: `shots/${n}.png` });
const all = f => Promise.all(ph.map(f));
await ph[0].goto(URL_); await ph[0].fill("#name", names[0]); await ph[0].waitForTimeout(400); await shot(ph[0], "1-giris");
await ph[0].click("[data-a=new]"); await ph[0].waitForSelector(".code");
const code = await ph[0].textContent(".code");
for (const [i, p] of ph.entries()) if (i) { await p.goto(`${URL_}/?oda=${code}`); await p.click(`[data-a=av][data-v="${i * 2 - 1}"]`); await p.fill("#name", p.n); await p.click("[type=submit]"); await p.waitForSelector(".code"); }
await ph[0].waitForFunction(() => document.querySelectorAll(".pl").length === 6); await ph[0].click('[data-a=shots][data-v="1"]'); await all(p => p.waitForSelector("[data-a=drink]")); await ph[1].click("[data-a=drink][data-v=shot]"); await ph[2].click("[data-a=drink][data-v=none]"); await ph[2].waitForSelector('[data-a=drink][data-v=none][aria-pressed=true]');
await ph[0].screenshot({ path: "shots/2-lobi.png", fullPage: true });
for (const round of [1, 2]) {
  await ph[0].click("[data-a=start]");
  await all(p => p.waitForSelector(".sheet"));
  const txt = await all(p => p.textContent(".sheet")), si = txt.findIndex(t => t.includes("Casus sensin")), spy = ph[si], rest = ph.filter(p => p !== spy);
  assert.equal(txt.filter(t => t.includes("Casus sensin")).length, 1);
  const place = await rest[0].textContent(".sheet h2");
  await all(async p => { await p.click("[data-a=hint]"); await p.waitForSelector(".hintq"); });
  const hs = await Promise.all(rest.map(p => p.textContent(".hintq"))); assert.equal(new Set(hs).size, 5); console.log("yer:", place, "| casus:", spy.n, "|", hs.join(" "));
  if (round === 1) { await rest[0].waitForLoadState("networkidle"); await shot(rest[0], "3-kart"); await shot(spy, "4-casus"); }
  await spy.click(`[data-a=pow][data-v=${round === 1 ? "erase" : "word"}]`); await spy.waitForFunction(() => !document.querySelector(".pow"));
  await all(p => p.click("[data-a=close]"));
  if (round === 1) {
    assert.equal(await spy.locator(".tile.no").count(), 3);
    await rest[0].reload(); await rest[0].waitForSelector(".sheet"); await rest[0].click("[data-a=close]"); // yenileme oyunu bozmaz
    for (const i of [1, 4]) await rest[0].locator("#brd .tile").nth(i).click();
  }
  for (const p of rest) await p.locator("[data-a=sus]", { hasText: spy.n }).click();
  await rest[0].waitForSelector("#meter"); await rest[0].waitForTimeout(600); await shot(rest[0], round === 1 ? "5-oyun" : "5b-tek-kelime");
  await all(p => p.waitForFunction(() => document.querySelector("[data-a=vote]"), null, { timeout: 60000 }));
  const wrong = rest[1];
  for (const p of ph) await p.locator("[data-a=vote]", { hasText: (round === 1 ? (p === spy ? wrong : spy) : (p === wrong ? spy : wrong)).n }).click({ timeout: 3000 }).then(() => p === rest[0] && round === 1 && shot(p, "6-oylama"));
  await rest[0].waitForSelector(".crew .lit"); await rest[0].waitForTimeout(1500); await shot(rest[0], "7a-sahne" + round);
  await rest[0].waitForSelector(".boo"); await rest[0].waitForTimeout(700); await shot(rest[0], "7b-sahne" + round);
  if (round === 1) { await spy.waitForSelector("[data-a=last]", { timeout: 15000 }); await shot(spy, "8-kacis"); await spy.locator("[data-a=last]").filter({ hasNotText: place }).first().click(); }
  await all(p => p.waitForSelector(".res", { timeout: 15000 })); await all(p => p.waitForSelector(".pour"));
  if (round === 2) { await wrong.waitForSelector("[data-a=pour]"); await wrong.screenshot({ path: "shots/9-intikam.png", fullPage: true }); await wrong.click("[data-a=pour]"); await rest[0].waitForFunction(() => document.querySelectorAll(".po").length === 5); }
  await rest[0].screenshot({ path: `shots/9-sonuc${round}.png`, fullPage: true });
  console.log(await ph[0].textContent("#app h2"));
}
await ph[0].click("[data-a=final]"); await all(p => p.waitForSelector(".aw")); await ph[0].waitForTimeout(4200); await ph[0].screenshot({ path: "shots/10-unvanlar.png", fullPage: true });
console.log((await ph[0].locator(".aw").allTextContents()).join(" | "));
for (const p of ph) assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "yatay taşma");
console.log("hatalar:", errs); await b.close(); process.exit(errs.length ? 1 : 0);
