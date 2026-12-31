import { DurableObject } from "cloudflare:workers";
import { newGame, join, act, tick, nextEvent, view } from "./game.js";

const LETTERS = "ABCDEFGHJKLMNPRSTUVYZ", DAY = 864e5;
const makeCode = () => [...crypto.getRandomValues(new Uint8Array(4))].map(b => LETTERS[b % LETTERS.length]).join("");
const room = (env, code) => env.ROOMS.get(env.ROOMS.idFromName(code));

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/api/new" && req.method === "POST") {
      for (let i = 0; i < 8; i++) { const code = makeCode(); if (await room(env, code).create(code)) return Response.json({ code }); }
      return Response.json({ error: "Oda açılamadı, tekrar dene" }, { status: 503 });
    }
    const m = url.pathname.match(/^\/api\/ws\/([A-Z]{4})$/);
    if (m && req.headers.get("Upgrade") === "websocket") return room(env, m[1]).fetch(req);
    if (url.pathname.startsWith("/api/")) return new Response("Yok", { status: 404 });
    return env.ASSETS.fetch(req);
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // Yoklamalar odayı uyandırmasın: boşta bekleyen oda günlük ücretsiz sınırdan yemez.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"t":"ping"}', '{"t":"pong"}'));
    ctx.blockConcurrencyWhile(async () => { this.g = await ctx.storage.get("g"); });
  }
  async create(code) {
    if (this.g) return false;
    this.g = newGame(code, Date.now(), Number(this.env.FAST) || 1, this.env.PUBLIC === "1");
    await this.save();
    return true;
  }
  async fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    if (!this.g) { server.send(JSON.stringify({ t: "gone" })); server.close(4004, "yok"); }
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, raw) {
    if (typeof raw !== "string" || raw.length > 500 || !this.g) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== "object") return;
    if (m.t === "ping") return ws.send('{"t":"pong"}');
    const now = Date.now();
    try {
      tick(this.g, now);
      if (m.t === "join") {
        if (typeof m.token !== "string" || m.token.length < 16) return;
        ws.serializeAttachment({ pid: join(this.g, m.token, m.name, m.avatar).id });
      } else {
        const pid = ws.deserializeAttachment()?.pid;
        if (!pid) return;
        act(this.g, pid, m, now);
      }
    } catch (e) { ws.send(JSON.stringify({ t: "error", msg: e.message })); }
    await this.sync();
  }
  async webSocketClose(ws) { await this.left(ws); }
  async webSocketError(ws) { await this.left(ws); }
  async left(ws) {
    const pid = ws.deserializeAttachment()?.pid, p = this.g?.players.find(p => p.id === pid);
    if (!p) return;
    p.on = this.ctx.getWebSockets().some(s => s !== ws && s.readyState === 1 && s.deserializeAttachment()?.pid === pid);
    tick(this.g, Date.now());
    await this.sync();
  }
  async alarm() {
    if (!this.g) return;
    const now = Date.now();
    if (now - (this.g.touched || 0) > DAY && !this.ctx.getWebSockets().length) { await this.ctx.storage.deleteAll(); this.g = undefined; return; }
    tick(this.g, now);
    await this.sync(false);
  }
  async sync(touch = true) {
    if (touch) this.g.touched = Date.now();
    const now = Date.now();
    for (const ws of this.ctx.getWebSockets()) {
      const pid = ws.deserializeAttachment()?.pid;
      if (!pid) continue;
      try {
        if (!this.g.players.some(p => p.id === pid)) { ws.send('{"t":"kicked"}'); ws.close(4001, "çıkarıldı"); }
        else ws.send(JSON.stringify({ t: "state", s: view(this.g, pid, now) }));
      } catch {}
    }
    await this.save();
  }
  async save() {
    await this.ctx.storage.put("g", this.g);
    await this.ctx.storage.setAlarm(nextEvent(this.g, Date.now()) ?? Date.now() + DAY + 6e4);
  }
}
