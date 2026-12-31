import { PLACES, placeById } from "./data.js";
import { tileArt, hero, card, spyCard, avatar as face3d, role, spy as spyImg, AVATARS } from "./art.js";
import qrcode from "./qrcode.js";

const $ = s => document.querySelector(s), app = $("#app"), layer = $("#layer");
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} } };
let s = null, ws, code = null, skew = 0, retry = 0, ackd = true, open = false, away = false;
let token = store.get("kcb-token");
if (!token) store.set("kcb-token", token = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join(""));
let avatar = +(store.get("kcb-av") ?? Math.floor(Math.random() * 12));
let crossed = new Set(), seenRound = 0, lastMeter = 0, aim = null, stageRun = 0, confirmGuess = null;
const now = () => Date.now() + skew;

/* ---- ses ---- */
let ac;
const unlock = () => { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== "running") ac.resume(); } catch {} };
addEventListener("pointerup", unlock);
const beep = (f, at = 0, d = .15, type = "triangle", v = .25) => { if (ac?.state !== "running") return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); };
const tune = (...n) => n.forEach((f, i) => beep(f, i * .13, .3));
const buzz = p => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); } catch {} };
let lock; const awake = async () => { try { if (s && document.visibilityState === "visible" && (!lock || lock.released)) lock = await navigator.wakeLock?.request("screen"); } catch {} };

/* ---- bağlantı ---- */
const send = m => ws?.readyState === 1 ? ws.send(JSON.stringify(m)) : toast("Bağlantı bekleniyor…");
let toastT; const toast = t => { $("#toast").textContent = t; $("#toast").classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => $("#toast").classList.remove("on"), 3200); };
function connect(c, name) {
  code = c; away = false;
  const w = ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/api/ws/${c}`);
  w.onopen = () => { ackd = true; w.send(JSON.stringify({ t: "join", token, name, avatar })); };
  w.onmessage = e => {
    if (w !== ws) return;
    const m = JSON.parse(e.data);
    ackd = true;
    if (m.t === "state") { retry = 0; $("#net").hidden = true; skew = m.s.now - Date.now(); s = m.s; if (s.pub) placeById.cajun.name = "Hamburgerci"; store.set("kcb-room", c); history.replaceState(null, "", "/?oda=" + c); render(); awake(); }
    else if (m.t === "error") { toast(m.msg); if (!s) leave(false); }
    else if (m.t === "gone") { toast("Böyle bir oda yok"); leave(); }
    else if (m.t === "kicked") { toast("Odadan çıkarıldın"); leave(); }
  };
  w.onclose = () => { if (w !== ws || away) return; if (s || retry < 3) { $("#net").hidden = !s; setTimeout(() => w === ws && !away && connect(c, name), Math.min(5000, 400 * 2 ** retry++)); } else { toast("Bağlanılamadı, tekrar dene"); leave(false); } };
}
function leave(forget = true) { away = true; const w = ws; ws = null; w?.close(); s = null; code = null; retry = 0; $("#net").hidden = true; if (forget) { store.set("kcb-room"); history.replaceState(null, "", "/"); } layer.innerHTML = ""; screen = ""; render(); }
setInterval(() => { if (ws?.readyState !== 1 || !s) return; if (!ackd) { ws.close(); ws.onclose?.(); return; } ackd = false; ws.send('{"t":"ping"}'); }, 12000);
document.addEventListener("visibilitychange", () => { if (document.visibilityState !== "visible") return; awake(); if (ws && s && ws.readyState > 1) { retry = 0; ws.onclose?.(); } });

/* ---- çizim yardımcıları ---- */
let screen = "";
const cached = new Map();
const put = (sel, html) => { const el = $(sel); if (el && cached.get(el) !== html) { cached.set(el, html); el.innerHTML = html; } };
const frame = (key, html, cls = "") => { if (screen === key) return; screen = key; app.className = cls; app.innerHTML = html; scrollTo(0, 0); };
const pl = id => s.players.find(p => p.id === id) || { name: "Ayrıldı", avatar: 0, score: 0 };
const face = p => `<div class="face">${face3d(p.avatar)}</div>`;
const tile = (p, act, cls = "") => `<button class="tile ${cls}" data-a="${act}" data-v="${p.id}" aria-label="${esc(p.name)}">${tileArt(p.id)}<b>${p.name}</b></button>`;
const isHost = () => s.host === s.me;
const left = () => Math.max(0, s.end - now());
const clock = () => { const t = Math.ceil(left() / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };

function render() {
  if (!s) return home();
  if (s.phase !== "play") { open = false; if (s.phase !== "lobby") $("#meter")?.remove(); layer.innerHTML = ""; }
  document.body.classList.toggle("hot", s.phase === "play" && left() < 60e3);
  if (s.phase === "lobby") lobby();
  else if (!s.inRound && s.phase !== "result" && s.phase !== "final") wait();
  else ({ play, vote, spot, escape: escapeScreen, result, final })[s.phase]();
}

function home() {
  document.body.className = "";
  const c = (new URLSearchParams(location.search).get("oda") || store.get("kcb-room") || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
  frame("home", `<div class="poster">${spyImg}</div>
  <form id="f"><h1>Kimin Casusu Buuu?</h1><p class="soft">Aranızdan biri yalan söylüyor.</p>
  <input id="name" maxlength="14" autocomplete="off" placeholder="Adın" aria-label="Adın" value="${esc(store.get("kcb-name") || "")}">
  <div class="avs" role="group" aria-label="Karakterini seç">${AVATARS.map((_, i) => `<button type="button" data-a="av" data-v="${i}" aria-label="Karakter ${i + 1}" aria-pressed="${i === avatar}">${face3d(i)}</button>`).join("")}</div>
  <div class="row"><input id="code" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Oda kodu" aria-label="Oda kodu" value="${c}"><button class="btn ${c ? "red" : ""}" type="submit">Katıl</button></div>
  <button class="btn ${c ? "" : "red"}" type="button" data-a="new">Yeni oda kur</button></form>`, "home");
  $(".avs [aria-pressed=true]")?.scrollIntoView({ block: "nearest", inline: "center" });
}

function lobby() {
  const url = `${location.origin}/?oda=${s.code}`;
  frame("lobby" + isHost(), `<section class="panel center"><p class="soft">Arkadaşların bu kodu okutsun</p><div class="qr" id="qr"></div><div class="code">${s.code}</div><button class="btn small" data-a="copy">Bağlantıyı kopyala</button></section>
  <h2 id="cnt"></h2><section class="people" id="ppl"></section>
  ${isHost() ? `<section class="panel"><p>Soru süresi</p><div class="seg" id="mins"></div></section>` : ""}<div id="shot"></div><div id="go"></div>${EXIT}`);
  put("#shot", shotPanel());
  const q = qrcode(0, "M"); q.addData(url); q.make(); put("#qr", q.createSvgTag({ scalable: true, margin: 0 }));
  put("#cnt", `${s.players.length} kişi geldi`);
  put("#ppl", s.players.map(p => `<div class="pl ${p.on ? "" : "off"}">${face(p)}${esc(p.name)}<small>${p.id === s.host ? "Kurucu" : p.on ? "Hazır" : "Bağlantı yok"}</small>${isHost() && p.id !== s.me ? `<button class="x" data-a="kick" data-v="${p.id}" aria-label="${esc(p.name)} oyuncusunu çıkar">×</button>` : ""}</div>`).join(""));
  put("#mins", [5, 8, 10].map(m => `<button data-a="min" data-v="${m}" aria-pressed="${m === s.minutes}">${m} dk</button>`).join(""));
  const n = s.players.filter(p => p.on).length;
  put("#go", isHost() ? `<button class="btn red" data-a="start" ${n < 3 ? "disabled" : ""}>${n < 3 ? "En az 3 kişi gerekli" : "Başlat"}</button>` : `<p class="center">${esc(pl(s.host).name)} oyunu başlatacak</p>`);
}

const SEG = (act, cur, o) => `<div class="seg">${o.map(([v, t]) => `<button data-a="${act}" data-v="${v}" aria-pressed="${v === cur}">${t}</button>`).join("")}</div>`;
const shotPanel = () => s.pub || (!isHost() && !s.shots) ? "" : `<section class="panel shotp"><div class="sh"><img src="/3d/tumbler-glass.webp" alt="" width="256" height="256"><div><h3>Shot Modu</h3><p class="soft">18 yaş ve üstü. Her tur sonunda kimin içeceği çıkar.</p></div></div>
  ${isHost() ? SEG("shots", s.shots ? "1" : "", [["", "Kapalı"], ["1", "Açık"]]) : ""}
  ${s.shots ? `<p>Sen ne içiyorsun?</p>${SEG("drink", s.drink, [["shot", "Shot"], ["sip", "Yudum"], ["none", "Alkolsüz"]])}<p class="soft">Alkolsüz seçene komik ceza çıkar. 4 shottan sonra herkese ceza gelir. Araba kullanacaksan alkolsüz seç.</p>` : ""}</section>`;
const DRINK = { shot: ["tumbler-glass", "1 shot"], sip: ["droplet", "1 yudum"], dare: ["game-die", "Ceza"] };
function pourPanel() {
  if (!s.pour) return "";
  const { list, picks } = s.pour, mine = picks.find(k => k.by === s.me);
  return `<section class="panel pour"><h3>Bu turun shotları</h3>${list.map(x => `<div class="po"><img src="/3d/${DRINK[x.kind][0]}.webp" alt="" width="256" height="256"><div><b>${esc(pl(x.id).name)}: ${DRINK[x.kind][1]}</b>${x.dare ? `<p>${esc(x.dare)}${x.full ? " (4 shot sınırı doldu)" : ""}</p>` : ""}${x.by ? `<p class="soft">${esc(pl(x.by).name)} seçti</p>` : ""}</div></div>`).join("")}
  ${mine ? `<p><b>${mine.why === "spy" ? "Kazandın! Kime içiriyorsun?" : "Boş yere suçlandın. İntikam zamanı, kime içiriyorsun?"}</b></p><div class="sus">${mine.from.map(id => `<button data-a="pour" data-v="${id}">${face(pl(id))}${esc(pl(id).name)}</button>`).join("")}</div>` : ""}
  ${picks.filter(k => k !== mine).map(k => `<p class="soft">${esc(pl(k.by).name)} ${k.why === "spy" ? "kime içireceğini" : "intikam için birini"} seçiyor…</p>`).join("")}${!list.length && !picks.length ? `<p class="soft">Bu tur kimse içmiyor.</p>` : ""}</section>`;
}

const EXIT = `<button class="btn ghost" data-a="exit">Odadan çık</button>`;
const wait = () => frame("wait", `<h2 class="center" style="margin-top:32vh">Bu tur devam ediyor</h2><p class="center">Bir sonraki tura katılacaksın.</p>${EXIT}`);

function play() {
  if (seenRound !== s.code + s.round) { seenRound = s.code + s.round; crossed = new Set(JSON.parse(store.get("kcb-x-" + seenRound) || "[]")); confirmGuess = null; open = true; lastMeter = 0; tune(392, 523, 659); buzz(200); }
  frame("play" + s.round, `<div class="top"><div class="clock" id="clk"></div><button class="btn w" data-a="card">Kartıma bak</button></div><div class="bar"><i id="bar"></i></div><div id="word"></div>
  <p>İlk soruyu <b>${esc(pl(s.first).name)}</b> sorsun.</p>
  <h3>Kimden şüpheleniyorsun?</h3><div class="sus" id="sus"></div><p class="soft" id="mnext"></p>
  <h3>Olmayan yerleri ele</h3><div class="board" id="brd"></div><div id="rdy"></div>`);
  put("#sus", s.order.filter(id => id !== s.me).map(id => `<button data-a="sus" data-v="${id}" aria-pressed="${s.sus === id}">${face(pl(id))}${esc(pl(id).name)}</button>`).join(""));
  if (!$("#brd").children.length) $("#brd").innerHTML = PLACES.map(p => tile(p, "x")).join("");
  const gone = s.card.removed || [];
  for (const t of $("#brd").children) t.classList.toggle("no", crossed.has(t.dataset.v) || gone.includes(t.dataset.v));
  put("#rdy", `<button class="btn ${s.ready ? "on" : ""}" data-a="ready">${s.ready ? "Oylamayı bekliyorsun" : "Oylamaya geçelim"} (${s.readyCount}/${Math.floor(s.order.length / 2) + 1})</button>`);
  if (open) sheet(); else layer.innerHTML = "";
  if (s.meter && lastMeter !== s.meter.end) {
    lastMeter = s.meter.end; const v = s.meter.v, d = document.createElement("div");
    d.id = "meter"; d.setAttribute("role", "status");
    d.innerHTML = `<p>Şüphe Metresi</p><h3>${v > .67 ? "Biri yakalanmak üzere!" : v > .34 ? "Şüpheler toplanıyor…" : "Kimse emin değil"}</h3><div class="gauge"><i style="left:${6 + v * 88}%"></i></div>`;
    $("#meter")?.remove(); document.body.append(d); tune(330, 311, 294, 277); buzz([120, 80, 120]);
  }
  if (!s.meter) $("#meter")?.remove();
  tickUI();
}

function sheet() {
  const c = s.card, p = c.spy ? null : placeById[c.place], job = p?.roles[c.role];
  const hint = !s.hint ? `<button class="btn small" data-a="hint">İpucu (1 hak)</button>` : `<div class="hintq">${s.hint.spy ? "Sana ipucu yok, casus! Uydur bir şey." : `“${esc(s.hint.q)}”`}</div>`;
  const done = { erase: "3 yanlış yer tahtandan silindi.", meter: "Sıradaki Şüphe Metresi yalan söyleyecek.", word: "Herkes 1 dakika tek kelimeyle konuşuyor." };
  let body;
  if (!c.spy) body = `<p class="soft">Buradasın</p><h2>${p.name}</h2><p style="font-size:19px">Rolün: <b>${esc(job)}</b></p>${hint}`;
  else if (confirmGuess != null) body = `<h2>Yer neresi?</h2><p>Yanlış bilirsen tur biter ve kaybedersin.</p><div class="board">${PLACES.filter(p => !(c.removed || []).includes(p.id)).map(p => tile(p, "aim", confirmGuess === p.id ? "pick" : "")).join("")}</div>${confirmGuess ? `<button class="btn red" data-a="guess" style="position:sticky;bottom:12px;z-index:3">${placeById[confirmGuess].name}, eminim!</button>` : ""}`;
  else body = `<p class="soft">Burası neresi, bilmiyorsun</p><h2>Casus sensin!</h2><p>Sorulardan yeri bul, belli etme.</p>${hint}
    ${c.power ? `<div class="hintq">${done[c.power]}</div>` : `<p><b>Casusun Gücü</b>: turda bir kez</p><div class="pow"><button class="btn" data-a="pow" data-v="erase">3 yeri sil</button><button class="btn" data-a="pow" data-v="meter" ${c.meterLeft ? "" : "disabled"}>Metreyi kandır</button><button class="btn" data-a="pow" data-v="word">Tek kelime</button></div>`}
    <button class="btn small" data-a="gopen">Yeri biliyorum!</button>`;
  const html = `<div><div class="sheet" role="dialog" aria-modal="true" aria-label="Gizli kartın">${confirmGuess == null ? (c.spy ? spyCard() : card(p.id, c.role)) : ""}<div class="in ${confirmGuess == null ? "" : "guess"}">${body}<button class="btn w" data-a="close">Kartı gizle</button></div></div></div>`;
  if (layer._h === html && layer.children.length) return;
  const y = layer.firstChild?.scrollTop || 0, was = layer.children.length;
  layer._h = html; layer.innerHTML = html; if (was) { layer.firstChild.style.animation = "none"; layer.firstChild.scrollTop = y; }
}

function vote() {
  frame("vote" + s.round, `<div class="top"><div class="clock" id="clk"></div><h2>Casus kim?</h2></div><div class="people" id="ppl"></div><p class="center" id="vc"></p>`);
  put("#ppl", s.order.filter(id => id !== s.me).map(id => `<button class="pl" data-a="vote" data-v="${id}" aria-pressed="${s.vote === id}">${face(pl(id))}${esc(pl(id).name)}</button>`).join(""));
  put("#vc", `${s.vote ? "Oyunu verdin. Herkes bitirene kadar değiştirebilirsin." : "Kimse kime oy verdiğini görmez. Birine dokun."}<br>${s.voted.length}/${s.order.length} kişi oy verdi`);
  tickUI();
}

function spot() {
  frame("spot" + s.round, `<div class="stage"><h2 id="st">Kimin casusu<br>buuu?</h2><div class="crew">${s.order.map(id => `<div data-id="${id}">${face3d(pl(id).avatar)}<span>${esc(pl(id).name)}</span></div>`).join("")}</div><p id="sp">&nbsp;</p></div>`);
  if (stageRun === s.code + s.round) return;
  stageRun = s.code + s.round;
  const els = [...document.querySelectorAll(".crew div")], goal = s.order.indexOf(s.spy), total = els.length * 3 + goal, st = s, T0 = s.end - 9000;
  const reveal = () => {
    if (screen !== "spot" + st.round) return;
    els.forEach((e, i) => e.classList.toggle("lit", i === goal)); els[goal].classList.add("boo"); els[goal].querySelector("img").outerHTML = spyImg;
    $("#st").textContent = `${pl(st.spy).name}!`;
    $("#sp").textContent = st.caught ? "Yakaladınız! Ama son bir şansı var…" : st.accused ? `Siz ${pl(st.accused).name} dediniz. Casus kaçtı!` : "Oylar bölündü. Casus kaçtı!";
    tune(...(st.caught ? [523, 659, 784, 1047] : [392, 330, 262, 196])); buzz([300, 100, 300]);
  };
  const step = i => { if (screen !== "spot" + st.round) return; if (i > total || now() - T0 > 6200) return reveal(); els.forEach((e, k) => e.classList.toggle("lit", k === i % els.length)); beep(220 + (i % 2) * 40, 0, .09, "square", .12); };
  for (let i = 0; i <= total + 1; i++) setTimeout(() => step(i), Math.max(0, T0 + 5600 * (i / (total + 1)) ** 2 - now()));
}

function escapeScreen() {
  const spy = s.spy === s.me;
  frame("esc" + s.round, `<div class="top"><div class="clock" id="clk"></div><h2>${spy ? "Son şans: neredeyiz?" : `${esc(pl(s.spy).name)} yeri tahmin ediyor`}</h2></div>${spy ? `<div class="board">${PLACES.filter(p => !(s.card.removed || []).includes(p.id)).map(p => tile(p, "last")).join("")}</div>` : `<div class="wide">${spyImg}</div><p class="center">Sakın yeri söyleme!</p>`}`);
  tickUI();
}

function result() {
  const p = placeById[s.place], r = s.res, name = esc(pl(s.spy).name), g = r.guess && placeById[r.guess]?.name;
  const [h, t] = { escaped: ["Casus kaçtı!", `${name} hepinizi kandırdı.`], guessed: ["Casus yeri bildi!", `${name} oyunu erkenden bitirdi.`], stole: ["Casus zaferi çaldı!", `${name} yakalandı ama yeri bildi.`], caught: ["Casus yakalandı!", g ? `${name} “${g}” dedi, bilemedi.` : `${name} yeri bilemedi.`], missed: ["Casus yanıldı!", `${name} “${g}” dedi, bilemedi.`] }[r.how];
  frame("res" + s.round + isHost(), `<h2>${h}</h2><p>${t}</p>${hero(p.id, `<div class="cast">${s.order.map(id => id === s.spy ? spyImg : role(p.id, s.roles[id])).join("")}</div>`).replace("hero glow", "hero glow res")}<h2 class="center">${p.name}</h2><div id="pour"></div><section class="rows" id="rows"></section><div id="go"></div><div id="shot"></div>${EXIT}`);
  put("#pour", pourPanel()); put("#shot", shotPanel());
  put("#rows", [...s.players].sort((a, b) => b.score - a.score).map(q => { const inn = s.order.includes(q.id), v = s.votes[q.id]; return `<div class="r ${q.id === s.spy ? "spy" : ""}">${face(q)}<div><b>${esc(q.name)}</b><small>${!inn ? "Bu tur yoktu" : q.id === s.spy ? "Casus" : esc(p.roles[s.roles[q.id]])}${v ? `, oyu: ${esc(pl(v).name)}` : ""}</small></div><strong>${q.score}${r.gain[q.id] ? ` <small>+${r.gain[q.id]}</small>` : ""}</strong></div>`; }).join(""));
  put("#go", isHost() ? `<div class="row"><button class="btn red" data-a="start">Yeni tur</button><button class="btn" data-a="final">Geceyi bitir</button></div>` : `<p class="center">${esc(pl(s.host).name)} yeni turu başlatacak</p>`);
}

const ICON = { drank: "sponge", escaped: "money-with-wings", failed: "sweat-droplets", right: "magnifying-glass-tilted-left", blamed: "broken-heart", wrong: "crossed-swords", hints: "thinking-face", rush: "stopwatch", calm: "trophy", ghost: "bubbles" };
function final() {
  const list = s.players.filter(p => s.titles[p.id]).sort((a, b) => b.score - a.score), top = list.filter(p => p.score === list[0]?.score);
  frame("final" + isHost(), `<section class="win"><img src="/3d/trophy.webp" alt="" width="256" height="256"><div class="faces">${top.map(face).join("")}</div><p>Gecenin kazananı</p><h2>${top.map(p => esc(p.name)).join(" ve ")}</h2></section>
  <section class="rows">${list.map((p, i) => { const t = s.titles[p.id]; return `<div class="aw" style="animation-delay:${.5 + (list.length - 1 - i) * .55}s">${face(p)}<div><small>${esc(p.name)}, ${p.score} puan</small><h3>${t.name}</h3><small>${esc(t.why)}</small></div><img src="/3d/${ICON[t.k]}.webp" alt="" width="256" height="256"></div>`; }).join("")}</section><div id="go"></div>${EXIT}`);
  if (stageRun !== "final" + s.code + s.round) { stageRun = "final" + s.code + s.round; tune(523, 659, 784, 1047, 1319); buzz([200, 80, 300]); }
  put("#go", isHost() ? `<div class="row"><button class="btn red" data-a="start">Bir tur daha</button><button class="btn" data-a="reset">Sıfırdan başla</button></div>` : `<p class="center soft">İyi oyundu!</p>`);
}

let lastSec;
function tickUI() {
  if (!s?.end || !$("#clk")) return;
  const t = clock(); if ($("#clk").textContent !== t) $("#clk").textContent = t;
  const sec = Math.ceil(left() / 1000);
  if (s.phase === "play") {
    if ($("#bar")) $("#bar").style.width = Math.min(100, 100 * left() / (s.minutes * 6e4)) + "%";
    document.body.classList.toggle("hot", sec <= 60);
    const mn = Math.max(0, Math.ceil((s.meterNext - now()) / 1000));
    put("#mnext", s.meterNext ? `Şüphe Metresi ${Math.floor(mn / 60)}:${String(mn % 60).padStart(2, "0")} sonra açılacak` : "Bu tur başka Şüphe Metresi yok");
    const w = s.oneWord - now();
    put("#word", w > 0 ? `<div class="word">Casus emretti: herkes TEK KELİMEYLE cevap versin! ${Math.ceil(w / 1000)}</div>` : "");
  }
  if (sec !== lastSec && sec <= 10 && sec > 0) beep(sec <= 3 ? 880 : 587, 0, .08);
  lastSec = sec;
}
setInterval(tickUI, 250);

/* ---- dokunuşlar ---- */
const readName = () => { const n = $("#name").value.trim(); if (!n) { toast("Önce adını yaz"); $("#name").focus(); return null; } store.set("kcb-name", n); return n; };
const A = {
  exit: (_, b) => { // yanlışlıkla çıkmamak için iki dokunuş
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Emin misin? Çıkmak için tekrar dokun"; setTimeout(() => { delete b.dataset.sure; b.textContent = "Odadan çık"; }, 4000); return; }
    send({ t: "leave" }); leave();
  },
  av: v => { avatar = +v; store.set("kcb-av", v); document.querySelectorAll(".avs button").forEach((b, i) => b.setAttribute("aria-pressed", i === avatar)); },
  new: async (_, b) => { const n = readName(); if (!n) return; b.disabled = true; try { const r = await (await fetch("/api/new", { method: "POST" })).json(); r.code ? connect(r.code, n) : toast(r.error); } catch { toast("Oda açılamadı, tekrar dene"); } b.disabled = false; },
  copy: async () => { try { await navigator.clipboard.writeText(`${location.origin}/?oda=${s.code}`); toast("Bağlantı kopyalandı"); } catch { toast(`${location.host}/?oda=${s.code}`); } },
  kick: id => send({ t: "kick", id }), min: v => send({ t: "minutes", v: +v }), start: () => send({ t: "start" }), final: () => send({ t: "final" }), shots: v => send({ t: "shots", v: !!v }), drink: v => send({ t: "drink", v }), pour: id => send({ t: "pour", id }), reset: () => send({ t: "reset" }),
  card: () => { open = true; play(); }, close: () => { open = false; confirmGuess = null; layer.innerHTML = ""; },
  hint: () => send({ t: "hint" }), pow: v => send({ t: "power", v }), gopen: () => { confirmGuess = ""; sheet(); layer.firstChild.scrollTop = 0; }, aim: v => { confirmGuess = v; sheet(); }, guess: () => send({ t: "guess", id: confirmGuess }), last: id => send({ t: "guess", id }),
  sus: id => send({ t: "suspect", id }), ready: () => send({ t: "ready" }), vote: id => { buzz(40); send({ t: "vote", id }); },
  x: v => { crossed.has(v) ? crossed.delete(v) : crossed.add(v); store.set("kcb-x-" + seenRound, JSON.stringify([...crossed])); play(); },
};
document.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b && !b.disabled) A[b.dataset.a]?.(b.dataset.v, b); });
document.addEventListener("submit", e => { e.preventDefault(); const n = readName(), c = $("#code").value.toUpperCase().trim(); if (!n) return; /^[A-Z]{4}$/.test(c) ? connect(c, n) : toast("Oda kodu 4 harf"); });

render();
{ // Sayfa yenilenirse aynı odaya geri dön
  const c = store.get("kcb-room"), q = new URLSearchParams(location.search).get("oda"), n = store.get("kcb-name");
  if (c && n && (!q || q.toUpperCase() === c)) connect(c, n);
}
