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

const shotRound = (g, votes, guess) => { // votes(id, spy, others) -> hedef
  let now = g.r.start + 480e3; const spy = g.r.spy, o = others(g); tick(g, now);
  g.r.order.forEach(id => act(g, id, { t: "vote", id: votes(id, spy, o) }, now)); tick(g, now += 10e3);
  if (g.phase === "escape") act(g, spy, { t: "guess", id: guess ? g.r.place : PLACES.find(p => p.id !== g.r.place).id }, now);
  assert.equal(g.phase, "result"); return { spy, o, now };
};
test("Shot Modu: yakalanan casus içer, masum intikam alır, turda en fazla bir", () => {
  const g = setup(); g.shots = true;
  const { spy, o, now } = shotRound(g, (id, spy, o) => id === spy ? o[0] : id === o[1] ? o[0] : spy, false);
  assert.deepEqual(g.r.pour.list, [{ id: spy, kind: "sip" }]);
  assert.deepEqual(view(g, o[0], now).pour.picks, [{ by: o[0], why: "revenge", from: [o[1]] }]);
  act(g, o[2], { t: "pour", id: o[1] }, now); assert.equal(g.r.pour.list.length, 1); // seçme hakkı yok
  act(g, o[0], { t: "pour", id: o[3] }, now); assert.equal(g.r.pour.list.length, 1); // oy vermeyene olmaz
  act(g, o[0], { t: "pour", id: o[1] }, now); act(g, o[0], { t: "pour", id: o[1] }, now);
  assert.equal(g.r.pour.list.length, 2); assert.equal(g.r.pour.picks.length, 0);
});
test("Shot Modu: casus kaçarsa yanlış oy verenler, yeri çalarsa casusun seçtiği içer", () => {
  let g = setup(); g.shots = true;
  let x = shotRound(g, (id, spy, o) => id === o[0] ? spy : o[0]);
  assert.deepEqual(new Set(g.r.pour.list.map(p => p.id)), new Set(x.o.slice(1)));
  g = setup(); g.shots = true;
  x = shotRound(g, (id, spy, o) => id === spy ? o[0] : spy, true);
  assert.equal(g.r.pour.list.length, 0); act(g, x.spy, { t: "pour", id: x.o[2] }, x.now); assert.equal(g.r.pour.list[0].id, x.o[2]);
});
test("Shot Modu: alkolsüze ceza, 4 shottan sonra ceza, sıfırlamak sınırı sıfırlamaz", () => {
  for (const [drink, shots, kind] of [["none", 0, "dare"], ["shot", 0, "shot"], ["shot", 4, "dare"], ["sip", 4, "sip"]]) {
    const g = setup(); g.shots = true; const p = g.players.find(p => p.id === g.r.spy);
    act(g, p.id, { t: "drink", v: drink }, 1); p.shots = shots;
    const { now } = shotRound(g, (id, spy, o) => id === spy ? o[0] : spy, false);
    assert.equal(g.r.pour.list[0].kind, kind); assert.equal(!!g.r.pour.list[0].dare, kind === "dare");
    const before = p.shots; act(g, g.players[0].id, { t: "final" }, now); act(g, g.players[0].id, { t: "reset" }, now); assert.equal(p.shots, before);
  }
  const g = setup(); shotRound(g, (id, spy, o) => id === spy ? o[0] : spy, false); assert.equal(view(g, g.r.spy, 0).pour, null); // kapalıyken yok
});
test("Shot Modu: casus tur ortasında yeri bilirse casus hariç herkes içer, bilemezse casus içer", () => {
  for (const right of [true, false]) {
    const g = setup(); g.shots = true;
    act(g, g.r.spy, { t: "guess", id: right ? g.r.place : PLACES.find(p => p.id !== g.r.place).id }, 1000);
    assert.deepEqual(new Set(g.r.pour.list.map(p => p.id)), new Set(right ? others(g) : [g.r.spy]));
    assert.equal(g.r.pour.picks.length, 0);
  }
});
test("herkese açık kopyada Shot Modu açılamaz, özel kopyada açılır", () => {
  for (const pub of [true, false]) {
    const g = newGame("TEST", 0, 1, pub); const p = join(g, "token-token-token-1", "A", 1);
    act(g, p.id, { t: "shots", v: true }, 0); assert.equal(!!g.shots, !pub); assert.equal(view(g, p.id, 0).pub, pub);
  }
});
test("odadan çıkma: kurucu çıkınca kuruculuk geçer, tur ortasında çıkılmaz", () => {
  const g = setup(), host = g.players[0].id;
  assert.throws(() => act(g, host, { t: "leave" }, 1)); assert.equal(g.players.length, 6);
  act(g, g.r.spy, { t: "guess", id: g.r.place }, 1); act(g, host, { t: "leave" }, 2);
  assert.equal(g.players.length, 5); const h = view(g, g.players[0].id, 2).host; assert.equal(h, g.players[0].id);
  act(g, h, { t: "start" }, 3); assert.equal(g.phase, "play"); assert.equal(g.r.order.length, 5);
});
