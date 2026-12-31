// Serves the page and introduces callers to each other.
// Video and audio go directly between browsers, never through this server
// (unless you set up a TURN relay, see README).
const http = require("http");
const fs = require("fs");
const path = require("path");
const { WebSocketServer } = require("ws");

const PORT = process.env.PORT || 3000;
const MAX_PEOPLE = 6;
const REJOIN_GRACE_MS = 8000;
const PUBLIC = path.join(__dirname, "public");
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

const iceServers = [{ urls: "stun:stun.l.google.com:19302" }];
if (process.env.TURN_URL) {
  iceServers.push({
    urls: process.env.TURN_URL.split(","),
    username: process.env.TURN_USER,
    credential: process.env.TURN_PASS,
  });
}

const server = http.createServer((req, res) => {
  const url = req.url.split("?")[0];
  if (url === "/config.json") {
    res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    return res.end(JSON.stringify({ iceServers }));
  }
  const name = url === "/" ? "index.html" : path.basename(url);
  fs.readFile(path.join(PUBLIC, name), (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end("Not found");
    }
    res.writeHead(200, {
      "Content-Type": TYPES[path.extname(name)] || "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    res.end(data);
  });
});

const rooms = new Map(); // room -> Map(id -> { ws, key, name, timer })
const wss = new WebSocketServer({ server, path: "/ws", maxPayload: 256 * 1024 });
const send = (ws, msg) => ws.readyState === 1 && ws.send(JSON.stringify(msg));

function broadcast(room, msg, exceptId) {
  for (const [id, p] of rooms.get(room) || []) if (id !== exceptId) send(p.ws, msg);
}

function remove(room, id) {
  const people = rooms.get(room);
  const person = people?.get(id);
  if (!person) return;
  clearTimeout(person.timer);
  people.delete(id);
  broadcast(room, { type: "left", id });
  if (!people.size) rooms.delete(room);
}

wss.on("connection", (ws) => {
  let room, id;
  ws.isAlive = true;
  ws.on("pong", () => (ws.isAlive = true));
  ws.on("error", () => {});

  ws.on("message", (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    if (!msg || typeof msg !== "object") return;

    if (msg.type === "join" && !id) {
      const ok = [msg.room, msg.id, msg.key].every((s) => typeof s === "string" && /^[\w-]{4,64}$/.test(s));
      if (!ok) return ws.close();
      const people = rooms.get(msg.room) || new Map();
      const before = people.get(msg.id);
      if (before && before.key !== msg.key) return ws.close();
      if (!before && people.size >= MAX_PEOPLE) return send(ws, { type: "full", max: MAX_PEOPLE });
      if (before) {
        clearTimeout(before.timer);
        if (before.ws !== ws) before.ws.terminate();
      }
      room = msg.room;
      id = msg.id;
      const name = String(msg.name || "Guest").slice(0, 30);
      people.set(id, { ws, key: msg.key, name });
      rooms.set(room, people);
      send(ws, {
        type: "welcome",
        resumed: !!before,
        peers: [...people].filter(([pid]) => pid !== id).map(([pid, p]) => ({ id: pid, name: p.name })),
      });
      broadcast(room, { type: "joined", id, name, resumed: !!before }, id);
    } else if (msg.type === "signal" && id) {
      const target = rooms.get(room)?.get(msg.to);
      if (target) send(target.ws, { type: "signal", from: id, data: msg.data });
    } else if (msg.type === "leave" && id) {
      remove(room, id);
      id = null;
    }
  });

  // A dropped connection gets a few seconds to come back before others see them leave.
  ws.on("close", () => {
    const person = id && rooms.get(room)?.get(id);
    if (person && person.ws === ws) person.timer = setTimeout(() => remove(room, id), REJOIN_GRACE_MS);
  });
});

setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue; }
    ws.isAlive = false;
    ws.ping();
  }
}, 25000);

server.listen(PORT, () => console.log(`Back Row is running at http://localhost:${PORT}`));
