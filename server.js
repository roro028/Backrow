// Accounts, friends and messages live here. Calls don't: video and sound go
// directly between browsers (or through your TURN relay when they can't).
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { WebSocketServer } = require("ws");
const { open } = require("./db");
const { Table, Nope } = require("./games");

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, "public");
const MAX_IN_CALL = 6, MAX_GROUP = 30, MAX_FILE = 2 * 1024 * 1024, PAGE = 50;
const REJOIN_GRACE_MS = 8000;
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".webp": "image/webp",
};

const iceServers = [{ urls: "stun:stun.l.google.com:19302" }];
if (process.env.TURN_URL) {
  iceServers.push({
    urls: process.env.TURN_URL.split(",").map((s) => s.trim()),
    username: process.env.TURN_USER, credential: process.env.TURN_PASS,
  });
}

let db;
const newId = () => crypto.randomBytes(12).toString("base64url");
const hash = (s) => crypto.createHash("sha256").update(s).digest("hex");
let lastMsgId = 0; // also the time it was sent: milliseconds x 1000
const msgId = () => (lastMsgId = Math.max(Date.now() * 1000, lastMsgId + 1));

class Oops extends Error {}            // messages meant for the person to read
const need = (ok, text) => { if (!ok) throw new Oops(text); };
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/* ---------- limits, so nobody can flood the server ---------- */
const buckets = new Map();
function limit(key, max, perMs) {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || b.until < now) buckets.set(key, (b = { n: 0, until: now + perMs }));
  return ++b.n <= max;
}
setInterval(() => { const now = Date.now(); for (const [k, b] of buckets) if (b.until < now) buckets.delete(k); }, 60000).unref();
const ipOf = (req) => String(req.headers["x-forwarded-for"] || req.socket.remoteAddress).split(",")[0].trim();

/* ---------- web pages and pictures ---------- */
const userByKey = (key) => typeof key === "string" && key.length < 100 ? db.one("SELECT * FROM users WHERE key_hash = $1", [hash(key)]) : null;

const server = http.createServer(async (req, res) => {
  const url = req.url.split("?")[0];
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  const json = (code, body) => { res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" }); res.end(JSON.stringify(body)); };
  try {
    if (url === "/status.json") return json(200, { relay: !!process.env.TURN_URL, storage: db.kind });
    if (url === "/upload" && req.method === "POST") {
      const user = await userByKey(req.headers["x-key"]);
      if (!user) return json(401, { error: "Sign in again." });
      if (!limit("up" + user.id, 30, 60000)) return json(429, { error: "Too many pictures at once. Wait a minute." });
      const chunks = []; let size = 0;
      for await (const c of req) { size += c.length; if (size > MAX_FILE) return json(413, { error: "That picture is too big." }); chunks.push(c); }
      const data = Buffer.concat(chunks);
      const type = data.subarray(0, 3).toString("hex") === "ffd8ff" ? "image/jpeg"
        : data.subarray(0, 4).toString("hex") === "89504e47" ? "image/png"
        : data.subarray(0, 4).toString() === "GIF8" ? "image/gif"
        : data.subarray(8, 12).toString() === "WEBP" ? "image/webp" : null;
      if (!type) return json(415, { error: "Only pictures can be sent." });
      const id = crypto.randomBytes(18).toString("base64url");
      await db.q("INSERT INTO files (id, owner, type, data, created) VALUES ($1,$2,$3,$4,$5)", [id, user.id, type, data, Date.now()]);
      return json(200, { id });
    }
    if (url.startsWith("/f/")) {
      const f = await db.one("SELECT type, data FROM files WHERE id = $1", [url.slice(3)]);
      if (!f) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { "Content-Type": f.type, "Cache-Control": "private, max-age=31536000, immutable" });
      return res.end(Buffer.from(f.data));
    }
    const name = url === "/" ? "index.html" : path.basename(url);
    const data = await fs.promises.readFile(path.join(PUBLIC, name)).catch(() => null);
    if (!data) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, {
      "Content-Type": TYPES[path.extname(name)] || "application/octet-stream",
      "Cache-Control": /\.(webp|woff2)$/.test(name) ? "public, max-age=86400" : "no-cache",
      "Content-Security-Policy": "default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' ws: wss:; frame-ancestors 'none'; base-uri 'none'",
    });
    res.end(data);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) json(500, { error: "Something broke on the server. Try again." });
  }
});

/* ---------- who's here ---------- */
const online = new Map(); // user id -> Set of sockets
const send = (ws, msg) => ws.readyState === 1 && ws.send(JSON.stringify(msg));
const sendUser = (id, msg, except) => { for (const ws of online.get(id) || []) if (ws !== except) send(ws, msg); };
const pub = (u) => ({ id: u.id, username: u.username, name: u.name, about: u.about, avatar: u.avatar });
const pair = (x, y) => (x < y ? [x, y] : [y, x]);
const friendship = (x, y) => db.one("SELECT * FROM friends WHERE a = $1 AND b = $2", pair(x, y));
const memberIds = async (chat) => (await db.q("SELECT person FROM members WHERE chat = $1", [chat])).map((r) => r.person);
async function sendChat(chat, msg, except) { for (const id of await memberIds(chat)) sendUser(id, msg, except); }
const friendIds = async (id) => (await db.q("SELECT a, b FROM friends WHERE (a = $1 OR b = $1) AND accepted = 1", [id])).map((r) => (r.a === id ? r.b : r.a));
const isMember = (chat, id) => db.one("SELECT 1 AS yes FROM members WHERE chat = $1 AND person = $2", [chat, id]);

// Everything one person's screen needs, in one go.
async function stateOf(id) {
  const [me, links, chats] = await Promise.all([
    db.one("SELECT * FROM users WHERE id = $1", [id]),
    db.q("SELECT * FROM friends WHERE a = $1 OR b = $1", [id]),
    db.q(`SELECT c.id, c.kind, c.name, c.created, m.last_read,
      (SELECT MAX(x.id) FROM messages x WHERE x.chat = c.id) AS last_id,
      (SELECT COUNT(*) FROM messages x WHERE x.chat = c.id AND x.id > m.last_read AND x.author <> $1 AND x.kind <> 'call') AS unread
      FROM members m JOIN chats c ON c.id = m.chat WHERE m.person = $1`, [id]),
  ]);
  const people = await db.q(`SELECT DISTINCT u.id, u.username, u.name, u.about, u.avatar FROM users u WHERE u.id = $1
    OR u.id IN (SELECT a FROM friends WHERE b = $1) OR u.id IN (SELECT b FROM friends WHERE a = $1)
    OR u.id IN (SELECT y.person FROM members x JOIN members y ON y.chat = x.chat WHERE x.person = $1)`, [id]);
  const mem = await db.q("SELECT y.chat, y.person FROM members x JOIN members y ON y.chat = x.chat WHERE x.person = $1", [id]);
  const last = await db.q("SELECT * FROM messages WHERE id IN (SELECT MAX(x.id) FROM messages x JOIN members m ON m.chat = x.chat WHERE m.person = $1 GROUP BY x.chat)", [id]);
  const friends = new Set(links.filter((l) => l.accepted).map((l) => (l.a === id ? l.b : l.a)));
  return {
    me: pub(me),
    people: people.map(pub),
    online: [...friends].filter((f) => online.has(f)),
    friends: links.map((l) => ({ id: l.a === id ? l.b : l.a, state: l.accepted ? "friend" : l.asked_by === id ? "asked" : "asking" })),
    chats: chats.map((c) => ({
      id: c.id, kind: c.kind, name: c.name, created: c.created, unread: Number(c.unread), lastRead: c.last_read,
      members: mem.filter((m) => m.chat === c.id).map((m) => m.person),
      last: last.find((m) => m.chat === c.id) || null, inCall: inCall(c.id), since: calls.get(c.id)?.started || null,
    })),
  };
}
async function refresh(...ids) {
  for (const id of new Set(ids)) if (online.has(id)) sendUser(id, { t: "state", state: await stateOf(id) });
}
async function post(chat, author, kind, body, file = null) {
  const m = { id: msgId(), chat, author, kind, body, file };
  await db.q("INSERT INTO messages (id, chat, author, kind, body, file) VALUES ($1,$2,$3,$4,$5,$6)", [m.id, chat, author, kind, body, file]);
  await sendChat(chat, { t: "message", message: m });
  return m;
}

/* ---------- what people can ask for ---------- */
const does = {
  async profile({ me }, { name, about, avatar }) {
    name = str(name, 30); need(name, "Your name can't be empty.");
    avatar = avatar === null ? null : str(avatar, 40);
    if (avatar) need(await db.one("SELECT 1 AS yes FROM files WHERE id = $1 AND owner = $2", [avatar, me]), "Upload the picture again.");
    await db.q("UPDATE users SET name = $2, about = $3, avatar = $4 WHERE id = $1", [me, name, str(about, 160), avatar || null]);
    const others = (await db.q("SELECT DISTINCT y.person FROM members x JOIN members y ON y.chat = x.chat WHERE x.person = $1", [me])).map((r) => r.person);
    await refresh(me, ...(await friendIds(me)), ...others);
  },
  // Someone who opens your personal link clearly knows you, so "link" adds straight away.
  async addFriend({ me }, { username, link }) {
    need(limit("add" + me, 20, 60000), "That's a lot of requests. Wait a minute.");
    const them = await db.one("SELECT * FROM users WHERE username = $1", [str(username, 40).toLowerCase().replace(/^@/, "")]);
    need(them, "Nobody has that username. Check the spelling.");
    need(them.id !== me, "That's you.");
    const byLink = typeof link === "string" && link === linkCode(them.id);
    const f = await friendship(me, them.id);
    if (f?.accepted) return { state: "friend", id: them.id };
    const accept = byLink || (f && f.asked_by === them.id);
    const [a, b] = pair(me, them.id);
    await db.q(`INSERT INTO friends (a, b, asked_by, accepted, created) VALUES ($1,$2,$3,$4,$5)
      ON CONFLICT (a, b) DO UPDATE SET accepted = excluded.accepted`, [a, b, me, accept ? 1 : 0, Date.now()]);
    await refresh(me, them.id);
    sendUser(them.id, { t: "note", text: accept ? `You and ${(await db.one("SELECT name FROM users WHERE id = $1", [me])).name} are now friends` : `New friend request` });
    return { state: accept ? "friend" : "asked", id: them.id };
  },
  async acceptFriend({ me }, { id }) {
    const f = await friendship(me, str(id, 40));
    need(f && f.asked_by !== me, "That request is gone.");
    await db.q("UPDATE friends SET accepted = 1 WHERE a = $1 AND b = $2", [f.a, f.b]);
    await refresh(me, id);
  },
  async removeFriend({ me }, { id }) {
    await db.q("DELETE FROM friends WHERE a = $1 AND b = $2", pair(me, str(id, 40)));
    await refresh(me, str(id, 40));
  },
  async myLink({ me }) { return { code: linkCode(me) }; },
  async openDm({ me }, { id }) {
    id = str(id, 40);
    const key = pair(me, id).join(":");
    const have = await db.one("SELECT id FROM chats WHERE dm_key = $1", [key]);
    if (have) return { chat: have.id };
    need((await friendship(me, id))?.accepted, "Add them as a friend first.");
    await db.q("INSERT INTO chats (id, kind, dm_key, created) VALUES ($1,'dm',$2,$3) ON CONFLICT (dm_key) DO NOTHING", [newId(), key, Date.now()]);
    const { id: chat } = await db.one("SELECT id FROM chats WHERE dm_key = $1", [key]);
    for (const p of [me, id]) await db.q("INSERT INTO members (chat, person) VALUES ($1,$2) ON CONFLICT (chat, person) DO NOTHING", [chat, p]);
    await refresh(me, id);
    return { chat };
  },
  async newGroup({ me }, { name, people }) {
    const friends = new Set(await friendIds(me));
    people = [...new Set(Array.isArray(people) ? people : [])].filter((p) => friends.has(p));
    need(people.length, "Pick at least one friend.");
    need(people.length < MAX_GROUP, `Groups can have up to ${MAX_GROUP} people.`);
    const chat = newId();
    await db.q("INSERT INTO chats (id, kind, name, created) VALUES ($1,'group',$2,$3)", [chat, str(name, 40) || "New group", Date.now()]);
    for (const p of [me, ...people]) await db.q("INSERT INTO members (chat, person) VALUES ($1,$2)", [chat, p]);
    await refresh(me, ...people);
    return { chat };
  },
  async addToGroup({ me }, { chat, people }) {
    const c = await db.one("SELECT * FROM chats WHERE id = $1", [str(chat, 40)]);
    need(c?.kind === "group" && (await isMember(c.id, me)), "You're not in that group.");
    const friends = new Set(await friendIds(me)), now = await memberIds(c.id);
    people = [...new Set(Array.isArray(people) ? people : [])].filter((p) => friends.has(p) && !now.includes(p));
    need(people.length, "Pick at least one friend.");
    need(now.length + people.length <= MAX_GROUP, `Groups can have up to ${MAX_GROUP} people.`);
    for (const p of people) await db.q("INSERT INTO members (chat, person) VALUES ($1,$2) ON CONFLICT (chat, person) DO NOTHING", [c.id, p]);
    await refresh(...now, ...people);
  },
  async leaveGroup({ me }, { chat }) {
    const c = await db.one("SELECT * FROM chats WHERE id = $1", [str(chat, 40)]);
    need(c?.kind === "group" && (await isMember(c.id, me)), "You're not in that group.");
    for (const [pid, p] of calls.get(c.id)?.people || []) if (p.user === me) hangUp(c.id, pid);
    await db.q("DELETE FROM members WHERE chat = $1 AND person = $2", [c.id, me]);
    await refresh(me, ...(await memberIds(c.id)));
  },
  async history({ me }, { chat, before }) {
    need(await isMember(str(chat, 40), me), "You're not in that chat.");
    const rows = await db.q("SELECT * FROM messages WHERE chat = $1 AND id < $2 ORDER BY id DESC LIMIT " + PAGE, [chat, Number(before) || Number.MAX_SAFE_INTEGER]);
    return { messages: rows.reverse(), more: rows.length === PAGE };
  },
  async say({ me }, { chat, text, file }) {
    need(limit("say" + me, 30, 10000), "Slow down a little.");
    const c = await db.one("SELECT c.* FROM chats c JOIN members m ON m.chat = c.id WHERE c.id = $1 AND m.person = $2", [str(chat, 40), me]);
    need(c, "You're not in that chat.");
    if (c.kind === "dm") {
      const other = c.dm_key.split(":").find((p) => p !== me);
      need((await friendship(me, other))?.accepted, "You're not friends any more, so this chat is read-only.");
    }
    text = str(text, 4000);
    file = str(file, 40) || null;
    if (file) need(await db.one("SELECT 1 AS yes FROM files WHERE id = $1 AND owner = $2", [file, me]), "Upload the picture again.");
    need(text || file, "Write something first.");
    const m = await post(c.id, me, "text", text, file);
    await db.q("UPDATE members SET last_read = $3 WHERE chat = $1 AND person = $2", [c.id, me, m.id]);
  },
  async unsay({ me }, { id }) {
    const m = await db.one("SELECT * FROM messages WHERE id = $1 AND author = $2 AND kind = 'text'", [Number(id) || 0, me]);
    need(m, "That message is already gone.");
    await db.q("DELETE FROM messages WHERE id = $1", [m.id]);
    if (m.file) await db.q("DELETE FROM files WHERE id = $1 AND NOT EXISTS (SELECT 1 FROM users WHERE avatar = $1)", [m.file]);
    await sendChat(m.chat, { t: "gone", chat: m.chat, id: m.id });
  },
  async read({ me, ws }, { chat, id }) {
    await db.q("UPDATE members SET last_read = $3 WHERE chat = $1 AND person = $2 AND last_read < $3", [str(chat, 40), me, Number(id) || 0]);
    sendUser(me, { t: "read", chat }, ws);
  },
  async typing({ me, ws }, { chat }) {
    if (await isMember(str(chat, 40), me)) await sendChat(chat, { t: "typing", chat, who: me }, ws);
  },
};
// A code only the server can make, so nobody can guess someone's add-me link.
const linkCode = (id) => crypto.createHmac("sha256", linkSecret).update(id).digest("base64url").slice(0, 12);
let linkSecret;

/* ---------- calls: introduce the browsers to each other ---------- */
// chat -> { started, message, host, removed: Set(user), table: games, people: Map(pid -> { ws, user, timer }) }
const calls = new Map();
const inCall = (chat) => [...new Set([...(calls.get(chat)?.people.values() || [])].map((p) => p.user))];
const callChanged = (chat) => sendChat(chat, { t: "call", chat, inCall: inCall(chat), since: calls.get(chat)?.started || null });
const inRoom = (chat, msg, except) => { for (const [pid, p] of calls.get(chat)?.people || []) if (pid !== except) send(p.ws, msg); };

const toUser = (chat, user, msg) => { for (const p of calls.get(chat)?.people.values() || []) if (p.user === user) send(p.ws, { t: "room", ...msg }); };
// After anyone comes or goes: keep a host, and tell the game who's playing.
function roster(chat) {
  const call = calls.get(chat);
  if (!call) return;
  const users = inCall(chat);
  if (!users.includes(call.host)) call.host = users[0];
  inRoom(chat, { t: "room", kind: "host", id: call.host });
  if (String(call.table.players) !== String(users)) call.table.seat(users);
}

async function joinCall(ws, { chat, pid }) {
  need(typeof pid === "string" && /^\w{16,64}$/.test(pid), "Couldn't join the call.");
  need(await isMember(str(chat, 40), ws.me), "You're not in that chat.");
  let call = calls.get(chat);
  const before = call?.people.get(pid);
  need(!before || before.user === ws.me, "Couldn't join the call.");
  need(!call?.removed.has(ws.me), "The host removed you from this call.");
  need(before || !call || call.people.size < MAX_IN_CALL, `This call is full (${MAX_IN_CALL} people).`);
  const fresh = !call;
  if (fresh) calls.set(chat, (call = { started: Date.now(), host: ws.me, removed: new Set(), table: new Table([], (user, msg) => toUser(chat, user, msg)), people: new Map() }));
  if (before) clearTimeout(before.timer);
  call.people.set(pid, { ws, user: ws.me });
  ws.calls.set(pid, chat);
  send(ws, { t: "room", kind: "welcome", resumed: !!before, peers: [...call.people].filter(([p]) => p !== pid).map(([p, v]) => ({ id: p, user: v.user })) });
  inRoom(chat, { t: "room", kind: "joined", id: pid, user: ws.me, resumed: !!before }, pid);
  roster(chat);
  call.table.show(ws.me);
  await callChanged(chat);
  if (fresh) {
    for (const id of await memberIds(chat)) if (id !== ws.me) sendUser(id, { t: "ring", chat, from: ws.me });
    call.message = await post(chat, ws.me, "call", "");
    if (calls.get(chat) !== call) await closeCall(call); // they hung up already
  }
}
function hangUp(chat, pid) {
  const call = calls.get(chat), p = call?.people.get(pid);
  if (!p) return;
  clearTimeout(p.timer);
  p.ws.calls.delete(pid);
  call.people.delete(pid);
  inRoom(chat, { t: "room", kind: "left", id: pid });
  roster(chat);
  if (!call.people.size) { call.table.stop(); calls.delete(chat); if (call.message) closeCall(call).catch(console.error); }
  callChanged(chat).catch(console.error);
}
// Things only the host may do to someone in the call.
function hostDoes(ws, { pid, what, who }) {
  const chat = ws.calls.get(pid), call = calls.get(chat);
  need(call, "You're not in a call.");
  need(call.host === ws.me, "Only the host can do that.");
  if (what === "muteAll") {
    for (const id of inCall(chat)) if (id !== ws.me) toUser(chat, id, { kind: "hostDid", what: "mute", by: ws.me });
    return;
  }
  need(typeof who === "string" && who !== ws.me && inCall(chat).includes(who), "They've already left.");
  if (what === "mute" || what === "unshare") toUser(chat, who, { kind: "hostDid", what, by: ws.me });
  else if (what === "host") { call.host = who; roster(chat); }
  else if (what === "remove") {
    call.removed.add(who);
    toUser(chat, who, { kind: "hostDid", what, by: ws.me });
    for (const [p, v] of [...call.people]) if (v.user === who) hangUp(chat, p);
  }
}
async function closeCall(call) { // the "started a call" line becomes "call, 1 h 52 min"
  const m = call.message;
  m.body = String(Math.max(1, Math.round((Date.now() - call.started) / 1000)));
  await db.q("UPDATE messages SET body = $2 WHERE id = $1", [m.id, m.body]);
  await sendChat(m.chat, { t: "edited", message: m });
}

/* ---------- connections ---------- */
const wss = new WebSocketServer({ noServer: true, maxPayload: 256 * 1024 });
server.on("upgrade", (req, socket, head) => {
  // Only our own page may connect.
  let ok = req.url === "/ws";
  try { ok &&= new URL(req.headers.origin).host === (req.headers["x-forwarded-host"] || req.headers.host); } catch { ok = false; }
  if (!ok) return socket.destroy();
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req));
});

async function signUp(ip, { username, name }) {
  username = str(username, 40).toLowerCase().replace(/^@/, "");
  need(/^[a-z0-9_.]{3,20}$/.test(username), "Usernames are 3 to 20 letters, numbers, dots or underscores.");
  need(limit("new" + ip, 15, 3600000), "Too many new accounts from here. Try again in an hour.");
  need(!(await db.one("SELECT 1 AS yes FROM users WHERE username = $1", [username])), "That username is taken.");
  const key = crypto.randomBytes(18).toString("base64url");
  const made = await db.q(`INSERT INTO users (id, username, name, key_hash, created) VALUES ($1,$2,$3,$4,$5)
    ON CONFLICT (username) DO NOTHING RETURNING id`, [newId(), username, str(name, 30) || username, hash(key), Date.now()]);
  need(made.length, "That username is taken.");
  return key;
}

wss.on("connection", (ws, req) => {
  const ip = ipOf(req);
  ws.isAlive = true;
  ws.calls = new Map(); // pid -> chat
  ws.on("pong", () => (ws.isAlive = true));
  ws.on("error", () => {});

  ws.on("message", async (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    if (!msg || typeof msg !== "object") return;
    const reply = (body) => msg.r && send(ws, { r: msg.r, ...body });
    try {
      if (msg.t === "signal") { // the busy one, so first
        const chat = ws.calls.get(msg.pid), to = chat && calls.get(chat)?.people.get(msg.to);
        if (to) send(to.ws, { t: "room", kind: "signal", from: msg.pid, data: msg.data });
      } else if (msg.t === "cast") { // reactions and drawing: pass along, keep nothing
        const chat = ws.calls.get(msg.pid);
        if (chat && raw.length < 16384 && limit("cast" + msg.pid, 500, 10000)) inRoom(chat, { t: "room", kind: "cast", from: msg.pid, user: ws.me, data: msg.data }, msg.pid);
      } else if (msg.t === "signUp" && !ws.me) {
        reply({ ok: 1, key: await signUp(ip, msg) });
      } else if (msg.t === "signIn" && !ws.me) {
        need(limit("in" + ip, 60, 60000), "Too many tries. Wait a minute.");
        const user = await userByKey(msg.key);
        if (!user) return reply({ error: "That sign-in code doesn't match an account.", gone: 1 });
        if (ws.readyState !== 1 || ws.me) return;
        ws.me = user.id;
        const first = !online.has(user.id);
        if (first) online.set(user.id, new Set());
        online.get(user.id).add(ws);
        reply({ ok: 1, state: await stateOf(user.id), iceServers, temporary: db.kind === "file" });
        if (first) for (const f of await friendIds(user.id)) sendUser(f, { t: "online", id: user.id, on: true });
        // Someone may already be calling.
      } else if (!ws.me) {
        reply({ error: "Sign in first." });
      } else if (msg.t === "joinCall") {
        await joinCall(ws, msg);
        reply({ ok: 1 });
      } else if (msg.t === "hangUp") {
        const chat = ws.calls.get(msg.pid);
        if (chat) hangUp(chat, msg.pid);
      } else if (msg.t === "host") {
        hostDoes(ws, msg);
        reply({ ok: 1 });
      } else if (msg.t === "game") {
        const table = calls.get(ws.calls.get(msg.pid))?.table;
        need(table, "You're not in a call.");
        need(limit("game" + ws.me, 400, 10000), "Slow down a little.");
        if (msg.do === "start") table.start(ws.me, String(msg.game), msg.opts);
        else if (msg.do === "act") table.act(ws.me, msg.a);
        else if (msg.do === "end") table.end();
        reply({ ok: 1 });
      } else if (Object.hasOwn(does, msg.t)) {
        reply({ ok: 1, ...(await does[msg.t]({ me: ws.me, ws }, msg)) });
      }
    } catch (err) {
      const fine = err instanceof Oops || err instanceof Nope;
      if (!fine) console.error(err);
      reply({ error: fine ? err.message : "Something broke on the server. Try again." });
    }
  });

  ws.on("close", async () => {
    // A dropped connection gets a few seconds to come back before the call notices.
    for (const [pid, chat] of ws.calls) {
      const p = calls.get(chat)?.people.get(pid);
      if (p && p.ws === ws) p.timer = setTimeout(() => hangUp(chat, pid), REJOIN_GRACE_MS);
    }
    const mine = online.get(ws.me);
    if (!mine) return;
    mine.delete(ws);
    if (mine.size) return;
    online.delete(ws.me);
    try { for (const f of await friendIds(ws.me)) if (!online.has(ws.me)) sendUser(f, { t: "online", id: ws.me, on: false }); } catch (e) { console.error(e.message); }
  });
});

setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue; }
    ws.isAlive = false;
    ws.ping();
  }
}, 25000);

(async () => {
  db = await open();
  // Kept in the database so links still work after a restart.
  await db.q("CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value TEXT NOT NULL)");
  await db.q("INSERT INTO settings (name, value) VALUES ('link', $1) ON CONFLICT (name) DO NOTHING", [crypto.randomBytes(24).toString("hex")]);
  linkSecret = (await db.one("SELECT value FROM settings WHERE name = 'link'")).value;
  if (db.kind === "file") console.log("No DATABASE_URL set: saving to a local file.");
  server.listen(PORT, () => console.log(`Back Row is running at http://localhost:${PORT}`));
})().catch((err) => { console.error("Couldn't open the database:", err.message); process.exit(1); });
