import { icon, h, avatar, raw } from "./ui.js";
import { LIST as GAMES, art } from "./games.js";
import * as calls from "./call.js";
import * as move from "./motion.js";
const $ = (id) => document.getElementById(id);
const small = matchMedia("(max-width: 820px), (max-height: 480px)");

/* ---------- what we know ---------- */
const S = {
  me: null, people: new Map(), friends: [], online: new Set(), chats: new Map(),
  view: "home", chat: null, info: innerWidth > 1180, temporary: false,
};
const threads = new Map();  // chat -> { list, more, loading }
const drafts = new Map();   // chat -> text not sent yet
const typing = new Map();   // chat -> Map(person -> timer)
const nobody = { id: "", name: "Someone", username: "", about: "", avatar: null };
const person = (id = S.me.id) => S.people.get(id) || nobody;
const first = (p) => p.name.split(" ")[0];
const other = (c) => (c.kind === "dm" ? person(c.members.find((m) => m !== S.me.id)) : null);
const titleOf = (c) => (c.kind === "dm" ? other(c).name : c.name);
const isFriend = (id) => S.friends.some((f) => f.id === id && f.state === "friend");
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} },
};
let key = store.get("key");

/* ---------- talking to the server ---------- */
let ws, asks = new Map(), nextAsk = 1, tries = 0, signedOut = false;
const send = (msg) => ws?.readyState === 1 && ws.send(JSON.stringify(msg));
function ask(t, body = {}) {
  return new Promise((ok, no) => {
    if (ws?.readyState !== 1) return no(new Error("You're offline. Trying to reconnect."));
    const r = nextAsk++;
    asks.set(r, { ok, no });
    send({ ...body, t, r });
  });
}
const tryIt = async (fn) => { try { return await fn(); } catch (err) { toast(err.message); } };

function connect() {
  ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws`);
  ws.onopen = async () => {
    tries = 0;
    if (!key) return showWelcome();
    try { await signIn(); } catch (err) { showWelcome(err.message); }
  };
  ws.onmessage = ({ data }) => receive(JSON.parse(data));
  ws.onclose = () => {
    asks.forEach((a) => a.no(new Error("The connection dropped. Try again.")));
    asks.clear();
    if (signedOut) return;
    if (S.me) toast("Connection lost. Reconnecting", 4000);
    setTimeout(connect, Math.min(1000 * 2 ** tries++, 15000));
  };
}
// Free hosts put the server to sleep after 15 quiet minutes. Not while someone's here.
setInterval(() => (calls.current.chat || document.visibilityState === "visible") && send({ t: "awake" }), 4 * 60 * 1000);

async function signIn() {
  const { state, iceServers, temporary } = await ask("signIn", { key });
  calls.setIce(iceServers);
  S.temporary = temporary && !["localhost", "127.0.0.1"].includes(location.hostname);
  const again = !!S.me;
  threads.clear();           // anything could have happened while we were away
  setState(state);
  move.goodbyeWelcome($("welcome"));
  $("app").hidden = false;
  if (again) { calls.rejoin(); if (S.chat) loadThread(S.chat); }
  await useInvite();
  draw();
}

function setState(s) {
  S.me = s.me;
  S.people = new Map(s.people.map((p) => [p.id, p]));
  S.friends = s.friends;
  S.online = new Set(s.online);
  S.chats = new Map(s.chats.map((c) => [c.id, c]));
  if (S.chat && !S.chats.has(S.chat)) { S.chat = null; S.view = "home"; }
  if (calls.current.chat) calls.render();
}

function receive(m) {
  if (m.r) {
    const a = asks.get(m.r);
    asks.delete(m.r);
    return m.error ? a?.no(new Error(m.error)) : a?.ok(m);
  }
  const c = S.chats.get(m.chat || m.message?.chat);
  if (m.t === "room") return calls.onRoom(m);
  if (m.t === "state") setState(m.state);
  else if (m.t === "online") m.on ? S.online.add(m.id) : S.online.delete(m.id);
  else if (m.t === "note") toast(m.text);
  else if (m.t === "message" && c) {
    c.last = m.message;
    threads.get(c.id)?.list.push(m.message);
    stopTyping(c.id, m.message.author);
    if (c.id === calls.current.chat && m.message.kind === "text") calls.chatLine(person(m.message.author), m.message.author === S.me.id, m.message);
    if (m.message.kind === "text" && m.message.author !== S.me.id) {
      if (!looking(c.id)) c.unread++;
      if (document.hidden || !looking(c.id)) notify(titleOf(c), (c.kind === "group" ? first(person(m.message.author)) + ": " : "") + (m.message.body || "Sent a picture"), c.id);
    }
  } else if (m.t === "edited" && c) {
    const t = threads.get(c.id);
    if (t) t.list = t.list.map((x) => (x.id === m.message.id ? m.message : x));
    if (c.last?.id === m.message.id) c.last = m.message;
  } else if (m.t === "gone" && c) {
    const t = threads.get(c.id);
    if (t) t.list = t.list.filter((x) => x.id !== m.id);
    if (c.last?.id === m.id) c.last = t?.list.at(-1) || { ...c.last, body: "Message deleted", file: null };
  } else if (m.t === "read" && c) c.unread = 0;
  else if (m.t === "typing" && c) {
    const who = typing.get(c.id) || new Map();
    typing.set(c.id, who);
    clearTimeout(who.get(m.who));
    who.set(m.who, setTimeout(() => stopTyping(c.id, m.who), 4000));
    return drawTyping();
  } else if (m.t === "call" && c) {
    c.inCall = m.inCall;
    c.since = m.since;
    if (ringing === c.id && (!c.inCall.length || c.inCall.includes(S.me.id))) stopRing();
  } else if (m.t === "ring" && c && calls.current.chat !== c.id) startRing(c, m.from);
  draw();
}
function stopTyping(chat, who) {
  const t = typing.get(chat);
  if (!t) return;
  clearTimeout(t.get(who));
  t.delete(who);
  drawTyping();
}
const looking = (chat) => S.chat === chat && S.view === "chat" && !document.hidden;

/* ---------- welcome ---------- */
function showWelcome(error = "") {
  const first = $("welcome").hidden;
  $("app").hidden = true;
  $("welcome").hidden = false;
  if (first) move.welcome();
  $("welcomeError").textContent = error;
  const from = invite()?.username;
  if (from) $("welcomeText").textContent = `@${from} invited you. Pick a name and you'll be friends. No email, no phone number.`;
  ($("signUp").hidden ? $("code") : $("newName")).focus();
}
let pickedOwn = false;
$("newUser").oninput = () => (pickedOwn = true);
$("newName").oninput = () => { if (!pickedOwn) $("newUser").value = $("newName").value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9_.]/g, "").slice(0, 20); };
$("swap").onclick = () => {
  const up = ($("signUp").hidden = !$("signUp").hidden);
  $("signIn").hidden = !up;
  move.slide((up ? $("signIn") : $("signUp")).children, { x: up ? 40 : -40 }, { each: 0.05 });
  $("swap").textContent = up ? "Create a new account" : "I already have an account";
  $("welcomeError").textContent = "";
};
$("signUp").onsubmit = async (e) => {
  e.preventDefault();
  try {
    key = (await ask("signUp", { name: $("newName").value, username: $("newUser").value })).key;
    store.set("key", key);
    await signIn();
    saveCode();
  } catch (err) { $("welcomeError").textContent = err.message; move.shake($("signUp")); }
};
$("signIn").onsubmit = async (e) => {
  e.preventDefault();
  const before = key;
  key = $("code").value.trim();
  try { await signIn(); store.set("key", key); } catch (err) { key = before; $("welcomeError").textContent = err.message; move.shake($("signIn")); }
};

/* ---------- invite links: /#add/username/code ---------- */
const invite = () => {
  const m = location.hash.match(/^#add\/([\w.]{3,20})\/([\w-]{12})$/);
  return m && { username: m[1], link: m[2] };
};
async function useInvite() {
  const i = invite();
  if (!i) return;
  history.replaceState(null, "", location.pathname);
  if (i.username === S.me.username) return;
  await tryIt(async () => {
    const r = await ask("addFriend", i);
    toast(r.state === "friend" ? `You and @${i.username} are friends` : `Friend request sent to @${i.username}`);
    if (r.state === "friend") await openDm(r.id);
  });
}
addEventListener("hashchange", () => S.me && useInvite());
async function copyInvite() {
  await tryIt(async () => {
    const { code } = await ask("myLink");
    await copy(`${location.origin}/#add/${S.me.username}/${code}`, "Invite link copied. Whoever opens it becomes your friend.");
  });
}
async function copy(text, done) {
  try { await navigator.clipboard.writeText(text); toast(done); }
  catch { popup("Copy this", h("p", { class: "code" }, text)); }
}

/* ---------- getting around ---------- */
function go(view, chat = null) {
  saveDraft();
  S.view = view;
  if (view === "chat") {
    if (!chat && !small.matches) chat = S.chat || sortedChats()[0]?.id || null;
    S.chat = chat;
    if (small.matches) S.info = false;
    if (chat) {
      $("text").value = drafts.get(chat) || "";
      clearPicture();
      grow();
      stick = true;
      loadThread(chat);
    }
  }
  draw();
  if (view === "chat" && chat && !small.matches) $("text").focus();
}
const saveDraft = () => S.chat && S.view === "chat" && drafts.set(S.chat, $("text").value);
async function openDm(id) {
  await tryIt(async () => go("chat", (await ask("openDm", { id })).chat));
}
async function callChat(chat, video) {
  stopRing();
  go("chat", chat);
  await tryIt(() => calls.joinCall(chat, { video }));
}
async function callFriend(id, video) {
  await tryIt(async () => callChat((await ask("openDm", { id })).chat, video));
}
const sortedChats = () => [...S.chats.values()].sort((a, b) => (b.last?.id || b.created * 1000) - (a.last?.id || a.created * 1000));

async function loadThread(chat, older = false) {
  let t = threads.get(chat);
  if (t && (!older || !t.more || t.loading)) return;
  if (!t) threads.set(chat, (t = { list: [], more: false }));
  t.loading = true;
  try {
    const r = await ask("history", { chat, before: older ? t.list[0]?.id : null });
    const have = new Set(t.list.map((m) => m.id));
    t.list = [...r.messages.filter((m) => !have.has(m.id)), ...t.list].sort((a, b) => a.id - b.id);
    t.more = r.more;
  } catch (err) { if (!older) threads.delete(chat); }
  t.loading = false;
  if (S.chat === chat) { drawMessages(); markRead(); }
}
function markRead() {
  const c = S.chats.get(S.chat);
  if (!c || !looking(c.id) || !c.unread) return;
  const last = threads.get(c.id)?.list.at(-1);
  if (!last) return;
  c.unread = 0;
  send({ t: "read", chat: c.id, id: last.id });
  draw();
}
document.addEventListener("visibilitychange", () => S.me && markRead());

/* ---------- drawing ---------- */
let queued = false, was = {};
const counts = new Map();   // unread badges we have already shown
function draw() {
  if (queued || !S.me) return;
  queued = true;
  setTimeout(() => {
    queued = false;
    const inCall = calls.current.chat, showCall = !!inCall && S.view === "chat" && S.chat === inCall;
    const app = $("app");
    app.dataset.view = S.view;
    app.classList.toggle("open", S.view !== "chat" || !!S.chat);
    app.classList.toggle("calling", showCall);
    app.classList.toggle("noinfo", !S.info || S.view !== "chat" || !S.chat || showCall);
    const calling = showCall && $("call").hidden;
    $("call").hidden = !showCall;
    if (S.view === "chat") grow();
    drawSide(); drawChats(); drawHome(); drawFriends(); drawGames(); if (S.view === "looks" && !$("looks").firstChild) looks(); drawHead(); drawMessages(); drawTyping(); drawInfo();
    settle(calling);
    markRead();
    const n = [...S.chats.values()].reduce((a, c) => a + c.unread, 0);
    document.title = (n ? `(${n}) ` : "") + "Back Row";
  });
}
// Movement after a redraw: arriving somewhere, new badges, the page marker.
function settle(calling) {
  move.marker($("side"));
  if (calling) calls.enter();
  if (was.view !== S.view) { if (!calling) move.arrive(S.view, move.PAGES[S.view]); }
  else if (S.view === "chat" && small.matches && was.chat !== S.chat && !calling) move.slide(S.chat ? $("chat") : $("list"), { x: S.chat ? 60 : -60 }, { time: 0.35 });
  else { move.keepUp(S.view); if (S.view === "chat" && was.info !== S.info && S.info) move.slide($("info").children, { x: 50 }, { each: 0.06 }); }
  was = { view: S.view, chat: S.chat, info: S.info };
  let more = false;
  for (const c of S.chats.values()) { if (c.unread > (counts.get(c.id) || 0)) { more = true; move.bump(document.querySelectorAll(`[data-k="chatcard${c.id}"] .badge, [data-k="chatrow${c.id}"] .badge`), 1.7); } counts.set(c.id, c.unread); }
  if (more) move.bump(document.querySelector("[data-k=navchat] .badge"), 1.8);
}
const keyed = (box, sel) => () => [...box.querySelectorAll(sel)].map((el) => [el.dataset.k, el]);
// Replace what's inside without losing keyboard focus.
function fill(el, ...kids) {
  const at = el.contains(document.activeElement) && document.activeElement.dataset.k;
  el.replaceChildren(...kids.flat(9).filter(Boolean));
  if (at) el.querySelector(`[data-k="${CSS.escape(at)}"]`)?.focus({ preventScroll: true });
}
const btn = (k, cls, name, label, onclick, extra = {}) =>
  h("button", { type: "button", class: cls, "data-k": k, onclick, ...extra }, name && icon(name), label && h("span", {}, label));
const sqBtn = (k, name, label, onclick, cls = "") => h("button", { type: "button", class: "sq " + cls, "data-k": k, "aria-label": label, title: label, onclick }, icon(name));
const badge = (n) => n > 0 && h("i", { class: "badge" }, n > 99 ? "99+" : String(n));

function drawSide() {
  const asking = S.friends.filter((f) => f.state === "asking").length;
  const unread = [...S.chats.values()].reduce((a, c) => a + c.unread, 0);
  const item = (view, name, label, n) => {
    const b = btn("nav" + view, "navitem", name, label, () => go(view), { title: label });
    if (S.view === view) b.setAttribute("aria-current", "page");
    if (n) b.append(badge(n));
    return b;
  };
  fill($("nav"), item("home", "home", "Home"), item("chat", "chat", "Chats", unread), item("friends", "friends", "Friends", asking), item("games", "game", "Games"));
  const c = S.chats.get(calls.current.chat), here = c && S.view === "chat" && S.chat === c.id;
  fill($("callCard"), c && !here && h("div", { class: "incall" },
    h("button", { type: "button", class: "text", "data-k": "return", title: `Back to the call with ${titleOf(c)}`, onclick: () => go("chat", c.id) }, chatFace(c), h("span", {}, h("strong", {}, titleOf(c)), h("small", {}, "Back to the call"))),
    sqBtn("smic", calls.current.micOn ? "mic" : "micOff", calls.current.micOn ? "Mute" : "Unmute", calls.toggleMic),
    sqBtn("shang", "hang", "Leave call", calls.leaveCall, "red")));
  $("meCard").replaceChildren(avatar(S.me));
  S.view === "looks" ? $("looksBtn").setAttribute("aria-current", "page") : $("looksBtn").removeAttribute("aria-current");
}

const day = (id) => new Date(id / 1000).toDateString();
function dayName(id) {
  const d = new Date(id / 1000), now = new Date();
  if (d.toDateString() === now.toDateString()) return "Today";
  if (d.toDateString() === new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).toDateString()) return "Yesterday";
  return d.toLocaleDateString([], { day: "numeric", month: "long", ...(d.getFullYear() !== now.getFullYear() && { year: "numeric" }) });
}
const clock = (id) => new Date(id / 1000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
function chatFace(c) {
  if (c.kind === "dm") return avatar(other(c), S.online.has(other(c).id));
  const two = c.members.filter((m) => m !== S.me.id).slice(0, 2).map((m) => avatar(person(m)));
  return h("span", { class: "duo" }, two.length ? two : avatar({ id: c.id, name: c.name }));
}
function callText(m) {
  const s = Number(m.body);
  if (!s) return S.chats.get(m.chat)?.inCall.length ? "Call in progress" : "Call";
  const min = Math.round(s / 60);
  return "Call, " + (s < 60 ? `${s} sec` : min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`);
}
function preview(c) {
  const m = c.last;
  if (!m) return c.kind === "dm" ? "Say hi" : "New group";
  if (m.kind === "call") return callText(m);
  const who = m.author === S.me.id ? "You: " : c.kind === "group" ? first(person(m.author)) + ": " : "";
  return who + (m.body || "Picture");
}
function when(id) {
  const d = new Date(id / 1000), days = (Date.now() - d) / 864e5, name = dayName(id);
  return name === "Today" ? clock(id) : name === "Yesterday" ? name : days < 6 ? d.toLocaleDateString([], { weekday: "short" }) : d.toLocaleDateString([], { day: "numeric", month: "short" });
}
const chatRow = (c, cls) => h("button", { type: "button", class: cls + (c.unread ? " new" : ""), "data-k": cls + c.id, "aria-current": S.chat === c.id && S.view === "chat" ? "true" : null, onclick: () => go("chat", c.id) },
  chatFace(c), h("span", { class: "who" }, h("strong", {}, titleOf(c)), h("small", {}, preview(c))),
  c.inCall.length ? h("i", { class: "live" }, "In call") : badge(c.unread) || h("time", {}, when(c.last?.id || c.created * 1000)));
function drawChats() {
  const q = $("find").value.trim().toLowerCase();
  const found = sortedChats().filter((c) => !q || (titleOf(c) + " " + (other(c)?.username || "")).toLowerCase().includes(q));
  move.flip(keyed($("chats"), ".chatcard"), () => fill($("chats"), found.length ? found.map((c) => chatRow(c, "chatcard")) : h("p", { class: "none" }, q ? "No chats match that." : "Your chats will show up here.")), { flat: true, from: 0.9 });
}
$("find").oninput = drawChats;

/* ---------- home ---------- */
const SCENES = ["dusk", "city", "aurora", "tide", "curtain"];
const sceneFor = (id) => `/bg-${SCENES[[...id].reduce((n, x) => n + x.charCodeAt(0), 0) % SCENES.length]}.webp`;
const names = (ids) => { const n = ids.map((i) => (i === S.me.id ? "you" : first(person(i)))); return n.length < 2 ? n.join("") : n.slice(0, -1).join(", ") + " and " + n.at(-1); };
const status = (p) => {
  const c = [...S.chats.values()].find((x) => x.inCall.includes(p.id));
  return c ? "On a call" : S.online.has(p.id) ? "Online" : "Offline";
};
function hero() {
  const live = sortedChats().find((c) => c.inCall.length && calls.current.chat !== c.id);
  const friends = S.friends.filter((f) => f.state === "friend").map((f) => person(f.id)), on = friends.filter((p) => S.online.has(p.id));
  const scene = (id, tag, title, people, text, button) => h("section", { class: "tile hero" }, h("img", { class: "scene", src: sceneFor(id), alt: "" }), tag && h("span", { class: "tag" }, tag),
    h("div", { class: "herorow" }, h("div", {}, h("h1", {}, title), h("div", { class: "row" }, people.map((p) => avatar(p)), h("strong", {}, text))), button));
  const mine = S.chats.get(calls.current.chat);
  if (mine) return scene(mine.id, "You're on this call", titleOf(mine), mine.inCall.slice(0, 4).map((i) => person(i)), names(mine.inCall), btn("hback", "primary big", null, "Back to the call", () => go("chat", mine.id)));
  if (live) {
    const min = Math.max(1, Math.round((Date.now() - (live.since || Date.now())) / 60000));
    return scene(live.id, `Live, ${min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`} in`, titleOf(live), live.inCall.slice(0, 4).map((i) => person(i)), names(live.inCall), btn("j" + live.id, "primary big", null, "Jump in", () => callChat(live.id, true)));
  }
  if (on.length) return scene(on[0].id, on.length > 1 ? `${on.length} friends online` : null, `${first(on[0])} is around`, on.slice(0, 4), on.length > 1 ? names(on.slice(0, 4).map((p) => p.id)) : "Watch something together?", btn("hv" + on[0].id, "primary big", "cam", `Call ${first(on[0])}`, () => callFriend(on[0].id, true)));
  if (friends.length) return scene(S.me.id, null, "Nobody's here yet", friends.slice(0, 4), "They can join a call any time", btn("hm", "primary big", "chat", "Message someone", () => pickPeople()));
  return scene(S.me.id, null, `Hi, ${first(S.me)}`, [], "Send your link to a friend and you're set.", btn("hinvite", "primary big", "link", "Copy my link", copyInvite));
}
function drawHome() {
  if (S.view !== "home") return;
  const rank = (p) => (status(p) === "On a call" ? 2 : S.online.has(p.id) ? 1 : 0);
  const friends = S.friends.filter((f) => f.state === "friend").map((f) => person(f.id)).sort((a, b) => rank(b) - rank(a)), chats = sortedChats().slice(0, 5);
  fill($("home"),
    h("header", { class: "homehead" }, h("span", {}, "Back Row"), h("button", { type: "button", "aria-label": "Settings", "data-k": "me2", onclick: settings }, avatar(S.me))),
    S.temporary && h("p", { class: "tile c1 warn" }, "Accounts and messages aren't saved permanently yet. They'll be erased when the server restarts. Connect a database to keep them (the README shows how)."),
    h("div", { class: "bento" }, hero(),
      h("section", { class: "tile hchats" }, h("h2", {}, "Chats"), chats.length ? chats.map((c) => chatRow(c, "chatrow")) : h("p", { class: "none" }, "Your chats will show up here.")),
      h("section", { class: "tile c1 hgame" }, h("h2", {}, "Play something"), art("word"), btn("hgames", "primary", null, "See all games", () => go("games"))),
      h("section", { class: "tile c2 hinvite" }, h("h2", {}, "Send your link. They pick a name, done."), h("p", {}, "Whoever opens it becomes your friend straight away."), btn("invite", "primary", "link", "Copy my link", copyInvite)),
      h("section", { class: "tile c3 hfriends" }, h("h2", {}, "Friends"),
        friends.length ? h("div", { class: "minis4" }, friends.slice(0, 4).map((p) => h("button", { type: "button", class: "text", "data-k": "h" + p.id, onclick: () => openDm(p.id) }, avatar(p), h("span", {}, h("strong", {}, first(p)), h("small", {}, status(p)))))) : h("p", {}, "Nobody yet. Yours will show up here."),
        btn("hall", "primary", null, friends.length ? "See everyone" : "Find a friend", () => go("friends")))));
}

/* ---------- friends ---------- */
function drawFriends() {
  if (S.view !== "friends") return;
  const by = (s) => S.friends.filter((f) => f.state === s).sort((a, b) => S.online.has(b.id) - S.online.has(a.id) || person(a.id).name.localeCompare(person(b.id).name));
  const asking = by("asking"), asked = by("asked"), friends = by("friend");
  fill($("asking"), asking.map((f) => { const p = person(f.id); return h("section", { class: "tile c1" }, h("div", { class: "row" }, avatar(p), h("h2", {}, `${first(p)} wants to be friends`)), h("div", { class: "pair" },
    btn("y" + f.id, "primary", null, "Accept", (e) => { move.confetti(e.currentTarget, 40); tryIt(() => ask("acceptFriend", { id: f.id })); }), btn("n" + f.id, "ghost", null, "Not now", () => tryIt(() => ask("removeFriend", { id: f.id }))))); }));
  move.flip(() => [...$("friendList").querySelectorAll(".personcard")].map((el) => [el.firstChild.dataset.k, el]), () => fill($("friendList"),
    friends.length && h("div", { class: "people" }, friends.map((f) => { const p = person(f.id), on = S.online.has(p.id); return h("section", { class: "tile personcard" }, h("button", { type: "button", class: "portrait", "data-k": "f" + p.id, "aria-label": `Open chat with ${p.name}`, onclick: () => openDm(p.id) }, avatar(p)),
      h("div", {}, h("strong", {}, p.name), h("small", { class: on ? "good" : "" }, status(p) === "Offline" ? p.about || "@" + p.username : status(p))),
      h("div", { class: "trio" }, sqBtn("fm" + f.id, "chat", `Message ${p.name}`, () => openDm(f.id)), sqBtn("fp" + f.id, "phone", `Voice call ${p.name}`, () => callFriend(f.id, false)), sqBtn("fv" + f.id, "cam", `Video call ${p.name}`, () => callFriend(f.id, true)))); })),
    asked.length && h("section", { class: "tile waiting" }, h("h2", {}, "Waiting for an answer"), asked.map((f) => h("div", { class: "row" }, avatar(person(f.id)), h("span", { class: "who" }, h("strong", {}, person(f.id).name), h("small", {}, "@" + person(f.id).username)), btn("u" + f.id, "ghost", null, "Cancel", () => tryIt(() => ask("removeFriend", { id: f.id }))))))), { flat: true });
}
$("inviteBtn").append(icon("link"), h("span", {}, "Copy my link"));
$("inviteBtn").onclick = copyInvite;

/* ---------- games ---------- */
function drawGames() {
  if (S.view !== "games" || $("gamesPage").firstChild) return;
  fill($("gamesPage"), h("div", { class: "lobby" }, GAMES.map((g) => h("button", { type: "button", class: "tile lob " + g.color, "data-k": "g" + g.id, onclick: () => playGame(g) }, art(g.id), h("strong", {}, g.name), h("span", {}, g.about)))));
}
// Games happen on a call, so pick who to play with if you're not on one.
function playGame(g) {
  if (calls.current.chat) { go("chat", calls.current.chat); return calls.play(g.id); }
  const list = [...sortedChats().filter((c) => c.kind === "group" || isFriend(other(c).id)).map((c) => ({ face: chatFace(c), name: titleOf(c), on: c.kind === "dm" ? S.online.has(other(c).id) : c.members.some((m) => m !== S.me.id && S.online.has(m)), go: () => callChat(c.id, false) })),
    ...S.friends.filter((f) => f.state === "friend" && ![...S.chats.values()].some((c) => c.kind === "dm" && other(c).id === f.id)).map((f) => ({ face: avatar(person(f.id), S.online.has(f.id)), name: person(f.id).name, on: S.online.has(f.id), go: () => callFriend(f.id, false) }))].sort((a, b) => b.on - a.on);
  if (!list.length) return popup(g.name, h("p", {}, "Add a friend first, then you can play on a call."), h("div", { class: "row end" }, btn(null, "ghost closes", null, "Close", () => dlg.close()), btn(null, "primary", "link", "Copy my link", () => { dlg.close(); copyInvite(); })));
  popup(`Play ${g.name} with`, h("p", {}, "This starts a voice call and opens the game."), h("div", { class: "picks scroll" }, list.map((x) => h("button", { type: "button", class: "pick", onclick: async () => { dlg.close(); await x.go(); if (calls.current.chat) calls.play(g.id); } }, x.face, h("span", {}, x.name), h("small", {}, x.on ? "Online" : "")))));
}
$("addForm").onsubmit = async (e) => {
  e.preventDefault();
  const username = $("addName").value.trim();
  try {
    const r = await ask("addFriend", { username });
    $("addNote").textContent = r.state === "friend" ? "You're friends now." : "Request sent.";
    $("addName").value = "";
  } catch (err) { $("addNote").textContent = err.message; move.shake($("addForm")); }
};

function drawHead() {
  const c = S.chats.get(S.chat);
  if (S.view !== "chat" || !c) { $("chat").classList.add("blank"); return; }
  $("chat").classList.remove("blank");
  const p = other(c), inIt = calls.current.chat === c.id, can = !p || isFriend(p.id);
  fill($("chatHead"),
    sqBtn("back", "back", "Back to messages", () => go("chat", null), "backbtn"),
    h("button", { type: "button", class: "text title", "data-k": "title", onclick: toggleInfo }, chatFace(c),
      h("span", { class: "who" }, h("strong", {}, titleOf(c)), h("small", { class: p && S.online.has(p.id) ? "good" : "" }, p ? (S.online.has(p.id) ? "Online" : "Offline") : `${c.members.length} people`))),
    !inIt && c.inCall.length ? btn("join", "primary", "cam", "Join call", () => callChat(c.id, true)) : null,
    !inIt && !c.inCall.length && can ? [sqBtn("pc", "phone", "Voice call", () => callChat(c.id, false)), btn("vc", "primary watch", "cam", "Watch together", () => callChat(c.id, true), { "aria-label": "Video call" })] : null,
    !inIt && sqBtn("inf", "info", "Details", toggleInfo));
  $("composer").classList.toggle("locked", !can);
  $("text").disabled = !can;
  $("text").placeholder = can ? "Message" : `You and ${first(p)} aren't friends any more`;
}
const toggleInfo = () => { S.info = !S.info; draw(); };

/* ---------- messages ---------- */
let stick = true, shown = null, nodes = new Map();
const box = $("messages");
box.onscroll = () => {
  stick = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
  if (box.scrollTop < 120) loadThread(S.chat, true);
};
const LINK = /\bhttps?:\/\/[^\s<>"]+[^\s<>".,!?;:')\]]/g;
function withLinks(text) {
  const out = [];
  let at = 0;
  for (const m of text.matchAll(LINK)) {
    out.push(text.slice(at, m.index), h("a", { href: m[0], target: "_blank", rel: "noopener noreferrer" }, m[0]));
    at = m.index + m[0].length;
  }
  return [...out, text.slice(at)];
}
function picture(file) {
  const img = h("img", { src: "/f/" + file, alt: "Picture", onload: () => { if (stick) box.scrollTop = box.scrollHeight; } });
  return h("button", { type: "button", class: "pic", "aria-label": "Open picture", onclick: () => lightbox(file) }, img);
}
function bubble(m, grouped) {
  const mine = m.author === S.me.id, p = person(m.author);
  if (m.kind === "call") return h("p", { class: "event" }, icon("phone"), `${mine ? "You" : first(p)} started a call`, h("small", {}, [callText(m).replace(/^Call,? ?/, ""), clock(m.id)].filter(Boolean).join(", ")));
  return h("article", { class: "msg" + (mine ? " mine" : "") + (grouped ? " more" : "") },
    !mine && (grouped ? h("span", { class: "gap" }) : avatar(p)),
    h("div", { class: "body" },
      !grouped && !mine && h("header", {}, h("strong", {}, p.name), h("time", {}, clock(m.id))),
      h("div", { class: "bubble", title: clock(m.id) }, m.file && picture(m.file), m.body && h("p", {}, withLinks(m.body)))),
    mine && sqBtn("d" + m.id, "bin", "Delete message", async () => { if (await sure("Delete this message?", "It disappears for everyone in the chat.", "Delete")) tryIt(() => ask("unsay", { id: m.id })); }, "del"));
}
function drawMessages() {
  if (S.view !== "chat" || !S.chat) return;
  const t = threads.get(S.chat), c = S.chats.get(S.chat);
  if (!c) return;
  if (shown !== S.chat) { nodes = new Map(); shown = S.chat; stick = true; }
  const old = nodes, newest = Math.max(0, ...[...old.keys()].filter((k) => typeof k === "number"));
  const fresh = new Map(), out = [];
  const tall = box.scrollHeight, top = box.scrollTop, firstBefore = box.dataset.first;
  let prev = null;
  // Keep message elements that haven't changed, so pictures never blink.
  const keep = (k, sig, make) => {
    const was = nodes.get(k), n = was?.sig === sig ? was : { sig, el: make() };
    fresh.set(k, n);
    out.push(n.el);
  };
  for (const m of t?.list || []) {
    if (!prev || day(prev.id) !== day(m.id)) { keep("day" + day(m.id), dayName(m.id), () => h("p", { class: "day" }, h("span", {}, dayName(m.id)))); prev = null; }
    const grouped = prev?.author === m.author && prev.kind === "text" && m.kind === "text" && m.id - prev.id < 5 * 60e6;
    const p = person(m.author);
    keep(m.id, [grouped, m.body, p.name, p.avatar, m.kind === "call" && callText(m)].join("|"), () => bubble(m, grouped));
    prev = m;
  }
  if (!out.length && t && !t.loading) out.push(h("p", { class: "none" }, c.kind === "dm" ? `This is the start of your chat with ${titleOf(c)}.` : `Welcome to ${c.name}.`));
  nodes = fresh;
  const same = old.size === fresh.size && [...fresh].every(([k, n]) => old.get(k) === n);
  const paint = () => {
    fill(box, out);
    box.dataset.first = t?.list[0]?.id || "";
    if (stick) box.scrollTop = box.scrollHeight;
    else box.scrollTop = firstBefore && firstBefore !== box.dataset.first ? top + box.scrollHeight - tall : top;
  };
  if (same) return paint();
  // Earlier messages glide up to make room, then the new one pops in.
  move.flip(() => [...fresh].slice(-16).filter(([k, n]) => old.get(k) === n && n.el.isConnected).map(([k, n]) => [k, n.el]), paint, { flat: true, max: 420, time: 0.4 });
  const added = [...fresh].filter(([k]) => typeof k === "number" && !old.has(k));
  if (!old.size) move.thread(added.slice(-14).map(([, n]) => n.el));
  else for (const [k, n] of added) if (k > newest) move.message(n.el, n.el.classList.contains("mine"));
}
function drawTyping() {
  const who = [...(typing.get(S.chat)?.keys() || [])].map((i) => first(person(i)));
  const says = who.length ? (who.length === 1 ? `${who[0]} is typing` : who.length === 2 ? `${who.join(" and ")} are typing` : "Several people are typing") : "";
  if ($("typing").dataset.says === says) return;   // leave the dots bouncing
  $("typing").dataset.says = says;
  $("typing").replaceChildren(says, says && h("span", { class: "dots", "aria-hidden": "true" }, h("i"), h("i"), h("i")));
  if (says) move.slide($("typing"), { y: 12 }, { time: 0.3 });
}

/* ---------- writing ---------- */
const text = $("text");
let pic = null, lastTyped = 0, sending = false;
function grow() { text.style.height = "auto"; text.style.height = Math.min(text.scrollHeight, 160) + "px"; }
text.oninput = () => {
  grow();
  if (text.value && Date.now() - lastTyped > 2500) { lastTyped = Date.now(); send({ t: "typing", chat: S.chat }); }
};
text.onkeydown = (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing && !small.matches) { e.preventDefault(); $("composer").requestSubmit(); }
};
$("composer").onsubmit = async (e) => {
  e.preventDefault();
  const body = text.value.trim(), chat = S.chat, p = pic;
  if (sending || (!body && !p)) return;
  sending = true;
  move.sent($("sendBtn"));
  try {
    const file = p && (await upload(p.blob));
    await ask("say", { chat, text: body, file });
    stick = true;
    lastTyped = 0;
    drafts.delete(chat);
    if (S.chat === chat) { if (text.value.trim() === body) text.value = ""; if (pic === p) clearPicture(); grow(); drawMessages(); }
  } catch (err) { toast(err.message); }
  sending = false;
};
async function upload(blob) {
  const res = await fetch("/upload", { method: "POST", headers: { "x-key": key }, body: blob });
  const r = await res.json().catch(() => ({ error: "The picture didn't upload. Try again." }));
  if (r.error) throw new Error(r.error);
  return r.id;
}
async function shrink(file, max, square) {
  if (file.type === "image/gif" && !square && file.size < 2e6) return file;
  let bmp;
  try { bmp = await createImageBitmap(file); } catch { throw new Error("That file isn't a picture this browser can open."); }
  const c = document.createElement("canvas"), g = c.getContext("2d");
  if (square) {
    const s = Math.min(bmp.width, bmp.height);
    c.width = c.height = max;
    g.drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, max, max);
  } else {
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    g.drawImage(bmp, 0, 0, c.width, c.height);
  }
  const as = (type) => new Promise((ok) => c.toBlob(ok, type, 0.82));
  const webp = await as("image/webp");
  return webp?.type === "image/webp" ? webp : as("image/jpeg");
}
async function addPicture(file) {
  if (!file?.type.startsWith("image/") || text.disabled || !S.chat) return;
  await tryIt(async () => {
    const blob = await shrink(file, 1600);
    clearPicture();
    pic = { blob, url: URL.createObjectURL(blob) };
    $("attached").hidden = false;
    $("attached").replaceChildren(h("img", { src: pic.url, alt: "Picture to send" }), sqBtn("rm", "x", "Remove picture", clearPicture));
    move.pop($("attached"));
    text.focus();
  });
}
function clearPicture() {
  if (pic) URL.revokeObjectURL(pic.url);
  pic = null;
  $("attached").hidden = true;
  $("attached").replaceChildren();
}
$("attach").append(icon("clip"));
for (const [cls, kid] of [["f1", "M"], ["scene2"], ["f2", art("word")], ["f3", "L"], ["f4", "Z"]]) $("mosaic").append(h("span", { class: cls }, kid || ""));
$("sendBtn").append(icon("send"));
$("attach").onclick = () => $("file").click();
$("file").onchange = () => { addPicture($("file").files[0]); $("file").value = ""; };
text.onpaste = (e) => { const f = [...e.clipboardData.files][0]; if (f) { e.preventDefault(); addPicture(f); } };
addEventListener("dragover", (e) => e.preventDefault());
addEventListener("drop", (e) => { e.preventDefault(); if (S.view === "chat") addPicture(e.dataTransfer?.files[0]); });

/* ---------- details panel ---------- */
function drawInfo() {
  const c = S.chats.get(S.chat);
  if (!S.info || !c || S.view !== "chat") return;
  const p = other(c);
  const pics = (threads.get(c.id)?.list || []).filter((m) => m.file).slice(-9).reverse();
  fill($("info"),
    h("section", { class: "tile about" }, sqBtn("ix", "x", "Close details", toggleInfo, "closeinfo"),
      p ? h("div", { class: "portrait" }, avatar(p)) : h("div", { class: "crowd" }, c.members.filter((m) => m !== S.me.id).slice(0, 4).map((m) => avatar(person(m)))),
      h("div", {}, h("strong", {}, titleOf(c)), h("small", {}, p ? "@" + p.username + (p.about ? ", " + p.about : "") : `${c.members.length} people`))),
    pics.length && h("section", { class: "tile" }, h("h2", {}, "Pictures"), h("div", { class: "pics" }, pics.map((m) => h("button", { type: "button", "data-k": "pic" + m.id, "aria-label": "Open picture", onclick: () => lightbox(m.file) }, h("img", { src: "/f/" + m.file, alt: "" }))))),
    !p && h("section", { class: "tile" }, h("h2", {}, "People"), c.members.map((id) => h("div", { class: "mini" }, avatar(person(id), S.online.has(id)), h("span", {}, id === S.me.id ? "You" : person(id).name),
      id !== S.me.id && !S.friends.some((f) => f.id === id) && sqBtn("ga" + id, "plus", `Add ${person(id).name} as a friend`, () => tryIt(async () => { await ask("addFriend", { username: person(id).username }); toast("Friend request sent"); }))))),
    h("section", { class: "tile stack" },
      !p && btn("gadd", "ghost", "plus", "Add people", () => pickPeople(c)),
      !p && btn("gleave", "ghost bad", null, "Leave group", async () => { if (await sure(`Leave ${c.name}?`, "You'll stop getting its messages. Someone in the group can add you back.", "Leave")) tryIt(() => ask("leaveGroup", { chat: c.id })); }),
      p && isFriend(p.id) && btn("unf", "ghost bad", null, "Remove friend", async () => { if (await sure(`Remove ${p.name}?`, "You won't be able to message or call each other. Your old messages stay.", "Remove")) tryIt(() => ask("removeFriend", { id: p.id })); }),
      p && !S.friends.some((f) => f.id === p.id) && btn("ref", "ghost", "plus", "Add as friend", () => tryIt(async () => { await ask("addFriend", { username: p.username }); toast("Friend request sent"); }))));
}

/* ---------- pop-ups ---------- */
const dlg = $("dialog");
move.dialogs(dlg);
function popup(title, ...kids) {
  dlg.className = "tile";
  dlg.replaceChildren(h("h2", {}, title), ...kids.flat(9).filter(Boolean), );
  if (!dlg.querySelector(".closes")) dlg.append(h("div", { class: "row end" }, btn(null, "ghost closes", null, "Close", () => dlg.close())));
  if (!dlg.open) dlg.showModal();
}
dlg.onclick = (e) => { if (e.target === dlg && !dlg.dataset.hold) dlg.close(); };
function sure(title, detail, yes) {
  return new Promise((done) => {
    let ok = false;
    popup(title, h("p", {}, detail), h("div", { class: "row end" }, btn(null, "ghost closes", null, "Cancel", () => dlg.close()), btn(null, "danger", null, yes, () => { ok = true; dlg.close(); })));
    dlg.addEventListener("close", () => done(ok), { once: true });
  });
}
function lightbox(file) {
  dlg.className = "light";
  dlg.replaceChildren(h("img", { src: "/f/" + file, alt: "Picture" }), sqBtn(null, "x", "Close", () => dlg.close()));
  dlg.showModal();
}
function pickPeople(group) {
  const friends = S.friends.filter((f) => f.state === "friend" && !group?.members.includes(f.id)).map((f) => person(f.id));
  if (!friends.length) return popup(group ? "Add people" : "New chat", h("p", {}, group ? "All your friends are already here." : "Add a friend first, then you can chat and call."), h("div", { class: "row end" }, btn(null, "ghost closes", null, "Close", () => dlg.close()), btn(null, "primary", "link", "Copy my link", () => { dlg.close(); copyInvite(); })));
  const name = h("input", { placeholder: "Group name", maxlength: "40", "aria-label": "Group name" });
  const nameRow = h("label", { class: "field", hidden: true }, "Group name", name);
  const go1 = btn(null, "primary", null, group ? "Add" : "Start chat", null, { disabled: true });
  const ticks = friends.map((p) => h("label", { class: "pick" }, avatar(p, S.online.has(p.id)), h("span", {}, p.name), h("input", { type: "checkbox", value: p.id, onchange: () => {
    const n = ticks.filter((t) => t.querySelector("input").checked).length;
    go1.disabled = !n;
    if (!group) { nameRow.hidden = n < 2; go1.querySelector("span").textContent = n < 2 ? "Start chat" : "Create group"; }
  } })));
  go1.onclick = () => tryIt(async () => {
    const ids = ticks.map((t) => t.querySelector("input")).filter((i) => i.checked).map((i) => i.value);
    if (group) await ask("addToGroup", { chat: group.id, people: ids });
    else if (ids.length === 1) await openDm(ids[0]);
    else go("chat", (await ask("newGroup", { name: name.value || ids.map((i) => first(person(i))).join(", "), people: ids })).chat);
    dlg.close();
  });
  popup(group ? "Add people" : "New chat", h("p", {}, group ? "Pick friends to add." : "Pick one friend to chat, or several for a group."), h("div", { class: "picks scroll" }, ticks), nameRow,
    h("div", { class: "row end" }, btn(null, "ghost closes", null, "Cancel", () => dlg.close()), go1));
}
$("newChat").append(icon("plus"));
$("newChat2").append(icon("plus"));
$("newChat").onclick = $("newChat2").onclick = () => pickPeople();

function saveCode() {
  dlg.dataset.hold = 1;
  popup("Save your sign-in code", h("p", {}, "There's no email or password, so this code is the only way back in if you clear this browser or switch devices. Keep it somewhere safe and don't share it."), h("p", { class: "code" }, key),
    h("div", { class: "row end" }, btn(null, "ghost", null, "Copy code", () => copy(key, "Code copied")), btn(null, "primary closes", null, "I've saved it", () => dlg.close())));
  dlg.addEventListener("close", () => delete dlg.dataset.hold, { once: true });
}
function settings() {
  let pictureId = S.me.avatar;
  const face = h("span", {}, avatar(S.me)), name = h("input", { maxlength: "30", value: S.me.name, required: true }), about = h("input", { maxlength: "160", value: S.me.about, placeholder: "What are you watching?" });
  const file = h("input", { type: "file", accept: "image/*", hidden: true, onchange: () => tryIt(async () => {
    if (!file.files[0]) return;
    pictureId = await upload(await shrink(file.files[0], 512, true));
    face.replaceChildren(avatar({ ...S.me, avatar: pictureId }));
  }) });
  const code = h("p", { class: "code", hidden: true }, key);
  const canNotify = "Notification" in window && Notification.permission !== "denied";
  const note = canNotify && btn(null, "ghost", null, notifyOn() ? "Turn off notifications" : "Turn on notifications", async () => {
    if (notifyOn()) store.set("notify", null);
    else if ((await Notification.requestPermission()) === "granted") store.set("notify", "1");
    note.querySelector("span").textContent = notifyOn() ? "Turn off notifications" : "Turn on notifications";
  });
  popup("Settings",
    h("div", { class: "row face" }, face, btn(null, "ghost", null, "Change picture", () => file.click()), file),
    h("label", { class: "field" }, "Name", name), h("label", { class: "field" }, "About you", about),
    h("h3", {}, "Look"), h("div", { class: "row" }, btn(null, "ghost", "paint", "Themes", () => { dlg.close(); go("looks"); })),
    h("h3", {}, "Use another device"), h("p", {}, "Open Back Row there, choose \"I already have an account\" and enter your sign-in code. Anyone with the code can use your account."),
    code, h("div", { class: "row" }, btn(null, "ghost", null, "Show code", () => (code.hidden = !code.hidden)), btn(null, "ghost", null, "Copy code", () => copy(key, "Code copied"))),
    h("h3", {}, "This browser"), h("div", { class: "row" }, note, btn(null, "ghost bad", null, "Sign out", async () => {
      if (!(await sure("Sign out?", "You'll need your sign-in code to come back. Without it, this account can't be recovered.", "Sign out"))) return;
      signedOut = true;
      calls.leaveCall();
      store.set("key", null);
      location.reload();
    })),
    h("div", { class: "row end" }, btn(null, "ghost closes", null, "Cancel", () => dlg.close()), btn(null, "primary", null, "Save changes", () => tryIt(async () => {
      await ask("profile", { name: name.value, about: about.value, avatar: pictureId });
      dlg.close();
      toast("Changes saved");
    }))));
}
$("meCard").onclick = settings;

/* ---------- themes ---------- */
function looks() {
  const T = window.Theme, page = $("looks"), now = T.now(), light = T.isLight();
  const set = (x) => { const at = page.scrollTop; move.spread(() => { T.change(x); looks(); page.scrollTop = at; }); };
  const file = h("input", { type: "file", accept: "image/*", hidden: true, onchange: () => tryIt(async () => {
    if (!file.files[0]) return;
    const blob = await shrink(file.files[0], 1920);
    const url = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
    if (!T.photo(url)) throw new Error("That photo is too big to save in this browser. Try another one.");
    looks();
  }) });
  const behind = (id, label, inner, style, pick) => h("button", { type: "button", class: "behind" + (now.behind === id ? " sel" : ""), "data-k": "b" + id, "aria-label": label, title: label, "aria-pressed": String(now.behind === id), style, onclick: pick || (() => set({ behind: id })) }, inner || "");
  const board = ([id, t]) => {
    const [g, tile] = t[t.mode], [y, b, p, m] = t.colors, on = now.theme === id && !now.colors;
    return h("button", { type: "button", class: "board2" + (on ? " sel" : ""), "data-k": "t" + id, "aria-pressed": String(on), onclick: () => set({ theme: id, mode: now.mode === "auto" ? "auto" : t.mode, colors: null }) },
      h("span", { style: `background:${g}` }, [m, tile, y, b, p].map((c) => h("i", { style: `background:${c}` }))), h("strong", {}, t.name));
  };
  const spots = ["Yellow", "Blue", "Pink", "Mint"];
  fill(page, h("div", { class: "lookgrid" },
    h("section", { class: "tile" }, h("h1", {}, "Make it yours"), h("div", { class: "boards" }, Object.entries(T.THEMES).map(board))),
    h("div", { class: "lookside" },
      h("section", { class: "tile" }, h("h2", {}, "Light or dark"), h("div", { class: "seg", role: "group", "aria-label": "Light or dark" }, [["dark", "Dark"], ["light", "Light"], ["auto", "Auto"]].map(([id, name]) => h("button", { type: "button", class: now.mode === id ? "sel" : "", "data-k": "m" + id, "aria-pressed": String(now.mode === id), onclick: () => set({ mode: id }) }, name)))),
      h("section", { class: "tile" }, h("h2", {}, "Behind the tiles"), h("div", { class: "behinds" }, behind("plain", "Plain colour", null, `background:${T.THEMES[now.theme][light ? "light" : "dark"][0]}`),
        Object.entries(T.SCENES).map(([id, name]) => behind(id, name, null, `background-image:url(/bg-${id}-s.webp)`)),
        behind("photo", T.hasPhoto() && now.behind !== "photo" ? "Your photo" : "Choose your own photo", icon("plus"), "", () => (T.hasPhoto() && now.behind !== "photo" ? set({ behind: "photo" }) : file.click()))), file),
      h("section", { class: "tile" }, h("h2", {}, "Movement"), h("div", { class: "seg", role: "group", "aria-label": "Movement" }, [[false, "Full"], [true, "Less"]].map(([on, name]) => h("button", { type: "button", class: move.isStill() === on ? "sel" : "", "data-k": "mv" + on, "aria-pressed": String(move.isStill() === on), onclick: () => { move.setStill(on); looks(); } }, name)))),
      h("section", { class: "tile" }, h("h2", {}, "Tile colours"), h("p", {}, "Tap one to change it. Saved on this device only."), h("div", { class: "spots" }, T.colors().map((c, i) => h("input", { type: "color", value: c.toLowerCase(), "data-k": "s" + i, "aria-label": `${spots[i]} tile colour`, onchange: (e) => set({ colors: T.colors().map((x, j) => (j === i ? e.target.value : x)) }) }))),
        now.colors && btn("sreset", "ghost", null, "Use the theme's colours", () => set({ colors: null }))))));
}
$("looksBtn").append(icon("paint"));
$("looksBtn").onclick = () => go("looks");

const toast = (t, ms = 4000) => move.note($("toast"), t, ms);
const notifyOn = () => store.get("notify") === "1" && "Notification" in window && Notification.permission === "granted";
function notify(title, body, chat) {
  if (!notifyOn() || !document.hidden) return;
  try {
    const n = new Notification(title, { body, tag: chat });
    n.onclick = () => { focus(); go("chat", chat); n.close(); };
  } catch {} // phones only allow this from an installed app
}

/* ---------- incoming calls ---------- */
let ringing = null, ringTimer, ringSound;
function startRing(c, from) {
  stopRing();
  ringing = c.id;
  const p = person(from);
  $("ring").replaceChildren(h("div", { class: "portrait" }, avatar(p), h("span", {}, h("strong", {}, first(p)), h("small", {}, c.kind === "group" ? `is calling ${c.name}` : "is calling you"))),
    h("div", { class: "pair" }, btn(null, "ghost", "phone", "Voice only", () => callChat(c.id, false)), btn(null, "danger", "hang", "Decline", stopRing)),
    btn(null, "primary big", "cam", "Answer", () => callChat(c.id, true)));
  $("ring").hidden = false;
  move.ringIn($("ring"));
  notify(p.name, "is calling you", c.id);
  try {
    const a = new AudioContext();
    const beep = () => [0, 0.22].forEach((d, i) => {
      const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + d;
      o.frequency.value = i ? 660 : 523;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.5);
    });
    beep();
    const every = setInterval(beep, 2200);
    ringSound = () => { clearInterval(every); a.close(); };
  } catch {}
  ringTimer = setTimeout(stopRing, 40000);
}
function stopRing() {
  ringing = null;
  clearTimeout(ringTimer);
  ringSound?.();
  ringSound = null;
  move.ringOut($("ring"));
}

calls.setHub({
  send, ask, person, sure, popup, closePopup: () => dlg.close(), say: toast, changed: draw, side: () => S.me && drawSide(),
  label: (chat) => { const c = S.chats.get(chat); return c?.kind === "dm" ? (S.online.has(other(c).id) ? `Ringing ${first(other(c))}` : `${first(other(c))} is offline. They can join when they open Back Row.`) : "Waiting for others to join"; },
});
connect();
