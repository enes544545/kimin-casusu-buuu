// Oyunun bütün kuralları. Ağ ve depolama bilmez; durum düz bir JSON nesnesidir.
import { PLACES, placeById, hintsFor, DARES } from "../public/data.js";

export const VOTE_MS = 45e3, SPOT_MS = 9e3, ESCAPE_MS = 20e3, METER_MS = 10e3, ONEWORD_MS = 60e3;
const METER_AT = [0.25, 0.6];
export const MIN = 3, MAX = 8, MAX_SHOTS = 4;

const rnd = n => { // önyargısız rastgele tam sayı
  const a = new Uint32Array(1), lim = 2 ** 32 - (2 ** 32 % n);
  do crypto.getRandomValues(a); while (a[0] >= lim);
  return a[0] % n;
};
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// pub: herkese açık (YouTube) kopya; Shot Modu yok, özel mekân adı yok.
export const newGame = (code, now, speed = 1, pub = false) => ({ code, pub, created: now, speed, phase: "lobby", minutes: 8, round: 0, used: [], players: [], r: null });

const find = (g, id) => g.players.find(p => p.id === id);
export const hostId = g => (g.players.find(p => p.on) || g.players[0])?.id;
const active = g => g.r.order.map(id => find(g, id)).filter(Boolean);

export function join(g, token, name, avatar) {
  let p = g.players.find(p => p.token === token);
  if (p) { p.on = true; return p; }
  name = String(name || "").replace(/\s+/g, " ").trim().slice(0, 14);
  if (!name) throw new Error("Bir isim yazmalısın");
  if (g.players.length >= MAX) throw new Error("Oda dolu");
  if (g.players.some(p => p.name.toLocaleLowerCase("tr") === name.toLocaleLowerCase("tr"))) throw new Error("Bu isim alınmış, başka bir isim seç");
  avatar = Math.abs(avatar | 0) % 12;
  while (g.players.some(p => p.avatar === avatar)) avatar = (avatar + 1) % 12; // herkesin yüzü farklı olsun
  p = { id: "p" + (g.seq = (g.seq || 0) + 1), token, name, avatar, score: 0, on: true };
  g.players.push(p);
  return p;
}

function start(g, now) {
  const on = shuffle(g.players.filter(p => p.on));
  if (on.length < MIN) throw new Error(`En az ${MIN} kişi gerekli`);
  if (g.used.length > PLACES.length - 5) g.used = g.used.slice(-5);
  const pool = PLACES.filter(p => !g.used.includes(p.id));
  const place = pool[rnd(pool.length)];
  g.used.push(place.id);
  const spy = on[rnd(on.length)].id;
  const roles = {}, hints = {}, bag = shuffle([0, 1, 2, 3, 4]), qs = shuffle(hintsFor(place));
  on.filter(p => p.id !== spy).forEach((p, i) => { roles[p.id] = bag[i % 5]; hints[p.id] = qs[i]; });
  const len = g.minutes * 60e3 / g.speed;
  g.round++;
  g.phase = "play";
  g.r = { place: place.id, spy, order: on.map(p => p.id), roles, hints, asked: {}, start: now, end: now + len,
    meters: METER_AT.map(f => now + len * f), first: on[rnd(on.length)].id, sus: {}, ready: {}, votes: {}, power: null, removed: [], oneWord: 0, fake: false, res: null };
}

const toVote = (g, now) => { g.phase = "vote"; g.r.end = now + VOTE_MS; };

function countVotes(g, now) {
  const n = {};
  for (const t of Object.values(g.r.votes)) n[t] = (n[t] || 0) + 1;
  const top = Object.entries(n).sort((a, b) => b[1] - a[1]);
  const accused = top.length && (!top[1] || top[1][1] < top[0][1]) ? top[0][0] : null;
  g.r.accused = accused;
  g.r.caught = accused === g.r.spy;
  g.phase = "spot";
  g.r.end = now + SPOT_MS;
}

function finish(g, how, guess = null) {
  const r = g.r, gain = {};
  const spyWins = how === "escaped" || how === "guessed" || how === "stole";
  if (spyWins) gain[r.spy] = how === "stole" ? 2 : 3;
  else for (const p of active(g)) if (p.id !== r.spy) gain[p.id] = r.votes[p.id] === r.spy ? 2 : 1;
  for (const id in gain) { const p = find(g, id); if (p) p.score += gain[id]; }
  r.res = { how, guess, gain, spyWins };
  for (const p of active(g)) { // gece sonu unvanları için
    const add = (k, n = 1) => { p.st[k] = (p.st[k] || 0) + n; }, got = Object.values(r.votes).filter(v => v === p.id).length;
    p.st ??= {};
    add("rounds");
    if (r.ready[p.id]) add("rush");
    if (p.id === r.spy) { add(spyWins ? "escaped" : "failed"); if (how === "stole") add("stole"); continue; }
    if (got) add("blamed", got);
    if (r.votes[p.id]) add(r.votes[p.id] === r.spy ? "right" : "wrong");
    if (r.asked[p.id]) add("hints");
  }
  if (g.shots) shots(g, how);
  g.phase = "result";
  r.end = 0;
}

/* ---- Shot Modu ---- */
// Bir turda kişi başı en fazla bir kez; alkolsüz seçene ve gecelik sınırı dolana ceza çıkar.
function pour(g, id) {
  const p = find(g, id), list = g.r.pour.list;
  if (!p || list.some(x => x.id === id)) return;
  const full = p.drink === "shot" && (p.shots || 0) >= MAX_SHOTS;
  const kind = full || p.drink === "none" ? "dare" : p.drink === "shot" ? "shot" : "sip";
  const x = { id, kind };
  if (kind === "dare") {
    g.dares = g.dares?.length ? g.dares : shuffle(DARES.map((_, i) => i));
    Object.assign(x, { dare: DARES[g.dares.pop()], full });
  } else { (p.st ??= {}).drank = (p.st.drank || 0) + 1; if (kind === "shot") p.shots = (p.shots || 0) + 1; }
  list.push(x);
}
const thirsty = (g, k) => k.from.filter(id => !g.r.pour.list.some(x => x.id === id) && find(g, id));
function shots(g, how) {
  const r = g.r, voters = t => r.order.filter(id => r.votes[id] === t);
  r.pour = { list: [], picks: [] };
  if (how === "caught" || how === "missed") pour(g, r.spy);
  else if (how === "escaped") r.order.filter(id => id !== r.spy && r.votes[id] && r.votes[id] !== r.spy).forEach(id => pour(g, id));
  else if (how === "guessed") r.order.filter(id => id !== r.spy).forEach(id => pour(g, id));
  else r.pour.picks.push({ by: r.spy, why: "spy", from: r.order.filter(id => id !== r.spy) });
  const blamed = r.order.filter(id => id !== r.spy && voters(id).length).sort((a, b) => voters(b).length - voters(a).length)[0];
  if (blamed) r.pour.picks.push({ by: blamed, why: "revenge", from: voters(blamed) });
  r.pour.picks = r.pour.picks.filter(k => thirsty(g, k).length);
}

// Sırayla: her unvan, o işi en çok yapan ve henüz unvanı olmayan oyuncuya gider.
const TITLES = [
  ["drank", "Gecenin Süngeri", n => `${n} kez içti`],
  ["escaped", "Usta Casus", n => `Casusken ${n} kez kazandı`],
  ["failed", "En Kötü Yalancı", n => `Casusken ${n} kez kaybetti`],
  ["right", "Dedektif", n => `Casusu ${n} kez doğru bildi`],
  ["blamed", "Boş Yere Suçlanan", n => `Masumken ${n} oy yedi`],
  ["wrong", "Masum Avcısı", n => `${n} kez masum birine oy verdi`],
  ["hints", "İpucu Bağımlısı", n => `${n} kez ipucu istedi`],
  ["rush", "Sabırsız", n => `${n} kez oylamayı erken istedi`],
];
export function titles(g) {
  const out = {}, pool = g.players.filter(p => p.st?.rounds);
  for (const [k, name, why] of TITLES) {
    const best = pool.filter(p => !out[p.id] && p.st[k]).sort((a, b) => b.st[k] - a.st[k])[0];
    if (best) out[best.id] = { k, name, why: why(best.st[k]) };
  }
  for (const p of pool) out[p.id] ??= p.st.blamed ? { k: "calm", name: "Masanın Direği", why: `${p.st.rounds} tur boyunca masadaydı` } : { k: "ghost", name: "Görünmez", why: "Masumken hiç oy yemedi" };
  return out;
}

export function tick(g, now) {
  if (!g.r) return;
  const live = active(g).filter(p => p.on);
  if (g.phase === "play" && (now >= g.r.end || (live.length && live.filter(p => g.r.ready[p.id]).length > live.length / 2))) toVote(g, now);
  if (g.phase === "vote" && (now >= g.r.end || (live.length && live.every(p => g.r.votes[p.id])))) countVotes(g, now);
  else if (g.phase === "spot" && now >= g.r.end) {
    if (g.r.caught) { g.phase = "escape"; g.r.end = now + ESCAPE_MS; } else finish(g, "escaped");
  } else if (g.phase === "escape" && now >= g.r.end) finish(g, "caught");
}

export function nextEvent(g, now) {
  if (!g.r || !g.r.end) return null;
  const t = [g.r.end];
  if (g.phase === "play") t.push(...g.r.meters.flatMap(m => [m, m + METER_MS]), g.r.oneWord);
  const next = t.filter(x => x > now);
  return next.length ? Math.min(...next) : now;
}

export function act(g, pid, m, now) {
  const r = g.r, inRound = r?.order.includes(pid), isSpy = r?.spy === pid, host = hostId(g) === pid;
  const target = id => inRound && id !== pid && r.order.includes(id);
  switch (m.t) {
    case "start": if (host && ["lobby", "result", "final"].includes(g.phase)) start(g, now); break;
    case "minutes": if (host && g.phase !== "play" && [5, 8, 10].includes(m.v)) g.minutes = m.v; break;
    case "shots": if (host && !g.pub && (g.phase === "lobby" || g.phase === "result")) g.shots = !!m.v; break;
    case "drink": if (["shot", "sip", "none"].includes(m.v)) { const p = find(g, pid); if (p) p.drink = m.v; } break;
    case "pour": {
      const k = g.phase === "result" && r.pour?.picks.find(k => k.by === pid && thirsty(g, k).includes(m.id));
      if (!k) break;
      r.pour.picks = r.pour.picks.filter(x => x !== k);
      pour(g, m.id);
      r.pour.list.at(-1).by = pid;
      r.pour.picks = r.pour.picks.filter(k => thirsty(g, k).length);
      break;
    }
    case "kick": if (host && g.phase === "lobby" && m.id !== pid) g.players = g.players.filter(p => p.id !== m.id); break;
    case "final": if (host && g.phase === "result") g.phase = "final"; break;
    case "reset": if (host && g.phase === "final") { for (const p of g.players) { p.score = 0; p.st = {}; } g.round = 0; g.phase = "lobby"; g.r = null; } break;
    case "leave": // tur ortasında oyuncu silinmez, yoksa casus kaybolabilir
      if (!["lobby", "result", "final"].includes(g.phase) && inRound) throw new Error("Tur bitince çıkabilirsin");
      g.players = g.players.filter(p => p.id !== pid);
      if (r?.pour) r.pour.picks = r.pour.picks.filter(k => k.by !== pid && thirsty(g, k).length);
      break;
    case "lobby": if (host && (g.phase === "result" || g.phase === "final")) { g.phase = "lobby"; g.r = null; } break;
    case "suspect": if (g.phase === "play" && target(m.id)) { if (r.sus[pid] === m.id) delete r.sus[pid]; else r.sus[pid] = m.id; } break;
    case "ready": if (g.phase === "play" && inRound) r.ready[pid] = !r.ready[pid]; break;
    case "hint": if (g.phase === "play" && inRound) r.asked[pid] = true; break;
    case "vote": if (g.phase === "vote" && target(m.id)) r.votes[pid] = m.id; break;
    case "power":
      if (g.phase !== "play" || !isSpy || r.power) break;
      if (m.v === "erase") r.removed = shuffle(PLACES.map(p => p.id).filter(id => id !== r.place)).slice(0, 3);
      else if (m.v === "meter") { if (!r.meters.some(t => t > now)) throw new Error("Bu tur başka metre yok"); r.fake = r.meters.find(t => t > now); }
      else if (m.v === "word") r.oneWord = now + ONEWORD_MS;
      else break;
      r.power = m.v;
      break;
    case "guess":
      if (!isSpy || !placeById[m.id]) break;
      if (g.phase === "play") finish(g, m.id === r.place ? "guessed" : "missed", m.id);
      else if (g.phase === "escape") finish(g, m.id === r.place ? "stole" : "caught", m.id);
      break;
  }
  tick(g, now);
}

function meter(g, now) {
  const at = g.r.meters.find(t => now >= t && now < t + METER_MS);
  if (g.phase !== "play" || !at) return null;
  const n = {};
  for (const t of Object.values(g.r.sus)) n[t] = (n[t] || 0) + 1;
  let v = Math.max(0, ...Object.values(n)) / (g.r.order.length - 1);
  if (g.r.fake === at) v = v > 0.5 ? 0.1 : 0.9;
  return { v: Math.min(1, v), end: at + METER_MS };
}

// Bir oyuncunun görebileceği her şey. Casusun kimliği ve yer, zamanı gelmeden buradan çıkmaz.
export function view(g, pid, now) {
  const r = g.r, me = find(g, pid);
  const v = { now, code: g.code, phase: g.phase, round: g.round, minutes: g.minutes, pub: !!g.pub, shots: !!g.shots, drink: me?.drink || "sip", me: pid, host: hostId(g),
    players: g.players.map(p => ({ id: p.id, name: p.name, avatar: p.avatar, score: p.score, on: p.on })) };
  if (g.phase === "final") return { ...v, titles: titles(g) };
  if (!r || !me) return v;
  const inRound = r.order.includes(pid), isSpy = r.spy === pid, done = g.phase === "result";
  Object.assign(v, { order: r.order, end: r.end, inRound, first: r.first });
  if (inRound) {
    v.card = isSpy ? { spy: true, power: r.power, removed: r.removed, meterLeft: r.meters.some(t => t > now) } : { place: r.place, role: r.roles[pid] };
    v.hint = r.asked[pid] ? (isSpy ? { spy: true } : { q: r.hints[pid] }) : null;
    v.sus = r.sus[pid] || null;
    v.ready = !!r.ready[pid];
    v.vote = r.votes[pid] || null;
  }
  if (g.phase === "play") {
    v.readyCount = r.order.filter(id => r.ready[id]).length;
    v.meter = meter(g, now);
    v.meterNext = r.meters.find(t => t > now) || 0;
    v.oneWord = r.oneWord > now ? r.oneWord : 0;
  }
  if (g.phase === "vote") v.voted = Object.keys(r.votes);
  if (g.phase === "spot" || g.phase === "escape" || done) Object.assign(v, { spy: r.spy, accused: r.accused || null, caught: !!r.caught });
  if (done) Object.assign(v, { place: r.place, roles: r.roles, votes: r.votes, res: r.res, pour: r.pour ? { list: r.pour.list, picks: r.pour.picks.map(k => ({ ...k, from: thirsty(g, k) })) } : null });
  return v;
}
