import test from "node:test";
import assert from "node:assert/strict";
import { PLACES, HINTS, hintsFor } from "../public/data.js";
import { newGame, join, act, tick, view, nextEvent } from "../src/game.js";

const setup = (n = 6) => {
  const g = newGame("TEST", 0);
  for (let i = 0; i < n; i++) join(g, "token-token-token-" + i, "Oyuncu" + i, i);
  act(g, g.players[0].id, { t: "start" }, 0);
  return g;
};
const others = g => g.r.order.filter(id => id !== g.r.spy);

test("30 yer, 5'er rol, her ipucu en az 8 yere uyar", () => {
  assert.equal(PLACES.length, 30);
  assert.equal(new Set(PLACES.map(p => p.id)).size, 30);
  for (const p of PLACES) { assert.equal(p.roles.length, 5, p.name); assert.ok(hintsFor(p).length >= 8); }
  for (const h of HINTS) assert.ok(PLACES.filter(p => hintsFor(p).includes(h.q)).length >= 8, h.q);
});
test("herkese farklı rol ve ipucu, tek casus", () => {
  for (let i = 0; i < 300; i++) {
    const g = setup(), o = others(g);
    assert.equal(o.length, 5);
    assert.equal(new Set(o.map(id => g.r.roles[id])).size, 5);
    assert.equal(new Set(o.map(id => g.r.hints[id])).size, 5);
  }
});
test("casusa yer, diğerlerine casus sızmaz", () => {
  const g = setup();
  act(g, g.r.spy, { t: "hint" }, 1);
  const s = JSON.stringify(view(g, g.r.spy, 1));
  assert.ok(!s.includes(g.r.place)); assert.ok(!s.includes('"q"'));
  for (const id of others(g)) { const v = JSON.stringify(view(g, id, 1)); assert.ok(!v.includes('"spy"')); assert.ok(!v.includes("token")); }
  others(g).forEach(id => act(g, id, { t: "vote", id: g.r.spy }, 1));
  tick(g, 480e3); assert.equal(g.phase, "vote");
  g.r.order.forEach(id => act(g, id, { t: "vote", id: id === g.r.spy ? others(g)[0] : g.r.spy }, 480e3 + 1));
  assert.equal(g.phase, "spot");
  tick(g, 490e3); assert.equal(g.phase, "escape");
  assert.ok(!JSON.stringify(view(g, g.r.spy, 490e3)).includes(g.r.place));
});
test("yakalanan casus yeri bilirse çalar, bilemezse kaybeder", () => {
  for (const right of [true, false]) {
    const g = setup(); tick(g, 480e3);
    g.r.order.forEach(id => act(g, id, { t: "vote", id: id === g.r.spy ? others(g)[0] : g.r.spy }, 480e3));
    tick(g, 490e3);
    act(g, g.r.spy, { t: "guess", id: right ? g.r.place : PLACES.find(p => p.id !== g.r.place).id }, 491e3);
    assert.equal(g.phase, "result"); assert.equal(g.r.res.spyWins, right);
    const sc = id => g.players.find(p => p.id === id).score;
    assert.equal(sc(g.r.spy), right ? 2 : 0); assert.equal(sc(others(g)[0]), right ? 0 : 2);
  }
});
test("berabere oylamada casus kaçar", () => {
  const g = setup(); tick(g, 480e3); const o = others(g);
  act(g, o[0], { t: "vote", id: g.r.spy }, 480e3); act(g, o[1], { t: "vote", id: o[2] }, 480e3);
  tick(g, 526e3); assert.equal(g.phase, "spot"); tick(g, 536e3);
  assert.equal(g.r.res.how, "escaped");
});
test("güç bir kez, yalnızca casusa; doğru yer silinmez", () => {
  const g = setup();
  act(g, others(g)[0], { t: "power", v: "erase" }, 1); assert.equal(g.r.power, null);
  act(g, g.r.spy, { t: "power", v: "erase" }, 1); act(g, g.r.spy, { t: "power", v: "word" }, 2);
  assert.equal(g.r.power, "erase"); assert.equal(g.r.removed.length, 3); assert.ok(!g.r.removed.includes(g.r.place)); assert.equal(g.r.oneWord, 0);
});
test("metre iki kez görünür, sahte metre ters gösterir", () => {
  for (const fake of [false, true]) {
    const g = setup(); others(g).forEach(id => act(g, id, { t: "suspect", id: g.r.spy }, 1));
    if (fake) act(g, g.r.spy, { t: "power", v: "meter" }, 1);
    const [a, b] = g.r.meters, id = others(g)[0];
    assert.equal(view(g, id, a - 1).meter, null);
    assert.equal(view(g, id, a + 1).meter.v, fake ? 0.1 : 1);
    assert.equal(view(g, id, a + 10e3).meter, null);
    assert.equal(view(g, id, b + 1).meter.v, 1);
    assert.equal(nextEvent(g, 1), a);
  }
});
test("yarıdan fazlası hazırsa oylama erken başlar; tekrar giren aynı oyuncudur", () => {
  const g = setup();
  g.r.order.slice(0, 3).forEach(id => act(g, id, { t: "ready" }, 1)); assert.equal(g.phase, "play");
  act(g, g.r.order[3], { t: "ready" }, 1); assert.equal(g.phase, "vote");
  assert.equal(join(g, "token-token-token-2", "Başka").name, "Oyuncu2"); assert.equal(g.players.length, 6);
});
test("aynı karakteri seçenler farklı yüz alır", () => {
  const g = newGame("TEST", 0);
  for (let i = 0; i < 8; i++) join(g, "token-token-token-" + i, "O" + i, 11);
  assert.equal(new Set(g.players.map(p => p.avatar)).size, 8);
});
test("gece sonu unvanları gerçek oylardan çıkar, kimse unvansız kalmaz", () => {
  const g = setup(), host = g.players[0].id, spies = {};
  let now = 0;
  for (let i = 0; i < 4; i++) {
    if (i) act(g, host, { t: "start" }, now);
    const spy = g.r.spy, o = others(g); spies[spy] = 1;
    tick(g, now += 480e3);
    g.r.order.forEach(id => act(g, id, { t: "vote", id: id === spy ? o[0] : id === o[0] ? o[1] : spy }, now));
    tick(g, now += 10e3); tick(g, now += 21e3); assert.equal(g.phase, "result");
  }
  act(g, g.players[1].id, { t: "final" }, now); assert.equal(g.phase, "result"); // yalnızca kurucu
  act(g, host, { t: "final" }, now);
  const t = view(g, host, now).titles;
  assert.equal(Object.keys(t).length, 6);
  const liar = Object.entries(t).find(([, x]) => x.name === "En Kötü Yalancı"); assert.ok(spies[liar[0]]);
  assert.ok(!Object.values(t).some(x => x.name === "Usta Casus"));
  act(g, host, { t: "reset" }, now); assert.equal(g.phase, "lobby"); assert.ok(g.players.every(p => p.score === 0));
});
