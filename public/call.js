// Everything about being in a call: cameras, movie sharing, pop-out faces.
import { icon, h, avatar } from "./ui.js";
import * as ink from "./ink.js";
import * as move from "./motion.js";
import { gamePanel, onGame, onGameInk, gameKey, closeGame, isBig, mayLeave, turnNote, LIST } from "./games.js";
const $ = (id) => document.getElementById(id);
const call = $("call"), view = $("view"), people = $("people"), movie = $("movie");

let hub; // given by app.js: { send, ask, person, changed, label }
export const setHub = (x) => (hub = x);
let iceServers = [];
export const setIce = (list) => (iceServers = list);

const me = { pid: null, chat: null, micOn: false, camOn: false, cam: new MediaStream(), screen: null, surface: null, host: null };
const peers = new Map();   // call id -> { pc, user, meta, streams, ... }
export const current = me;
const nameOf = (user) => hub.person(user).name;
const signal = (to, data) => hub.send({ t: "signal", pid: me.pid, to, data });

const toast = (text, ms = 4500) => move.note($("callToast"), text, ms);

/* ---------- joining and leaving ---------- */
const MIC = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
const CAM = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } };
let joining = false;

export async function joinCall(chat, { video }) {
  if (joining || me.chat === chat) return;
  joining = true;
  leaveCall();
  let got = null;
  const wants = video ? [{ audio: MIC, video: CAM }, { audio: MIC }, { video: CAM }] : [{ audio: MIC }];
  for (const want of wants) {
    try { got = await navigator.mediaDevices.getUserMedia(want); break; } catch {}
  }
  me.cam = new MediaStream(got?.getTracks() || []);
  me.micOn = me.cam.getAudioTracks().length > 0;
  me.camOn = me.cam.getVideoTracks().length > 0;
  me.pid = crypto.randomUUID().replaceAll("-", "");
  me.chat = chat;
  // On a phone the call gets the whole screen; messages pop up over it.
  if (phone.matches) $("app").classList.add("nochat");
  hub.changed();
  render();
  wake();
  try {
    await hub.ask("joinCall", { chat, pid: me.pid });
    if (!me.micOn) toast("No microphone, so others can't hear you. Allow it from the icon in the address bar.", 8000);
    else if (video && !me.camOn) toast("No camera found, so you joined with your voice.");
  } catch (err) {
    leaveCall();
    throw err;
  } finally { joining = false; }
}
// After the connection to the server drops and returns, slip back in.
export const rejoin = () => me.chat && hub.ask("joinCall", { chat: me.chat, pid: me.pid }).catch(leaveCall);

export function leaveCall() {
  if (!me.chat) return;
  hub.send({ t: "hangUp", pid: me.pid });
  stopSharing();
  me.chat = null;
  for (const id of [...peers.keys()]) dropPeer(id);
  me.cam.getTracks().forEach((t) => t.stop());
  me.cam = new MediaStream();
  closePip();
  setFull(false);
  $("lines").replaceChildren();
  tiles.forEach((el) => el.remove());
  tiles.clear();
  movie.srcObject = null;
  ink.wipe();
  me.host = null;
  waitingGame = null;
  closeGame();
  openDock(null);
  $("emojis").hidden = true;
  hub.changed();
}
addEventListener("pagehide", () => me.chat && hub.send({ t: "hangUp", pid: me.pid }));

export function onRoom(msg) {
  if (!me.chat) return;
  if (msg.kind === "welcome") {
    // After a short network blip the server still knows us and calls carry on.
    // Otherwise everyone has let go of us, so connect to them fresh.
    const here = new Set(msg.peers.map((p) => p.id));
    for (const id of [...peers.keys()]) if (!msg.resumed || !here.has(id)) dropPeer(id);
    msg.peers.forEach((p) => meet(p.id, p.user, true));
  } else if (msg.kind === "joined") {
    if (!msg.resumed) {
      dropPeer(msg.id);
      toast(`${nameOf(msg.user)} joined`);
    }
    meet(msg.id, msg.user, false);
  } else if (msg.kind === "left") {
    const p = peers.get(msg.id);
    if (p) toast(`${p.name} left`);
    dropPeer(msg.id);
  } else if (msg.kind === "host") {
    if (me.host && me.host !== msg.id && peers.size) toast(msg.id === hub.person().id ? "You're the host now" : `${nameOf(msg.id)} is the host now`);
    me.host = msg.id;
  } else if (msg.kind === "hostDid") return hostDid(msg);
  else if (msg.kind === "cast") return onCast(msg);
  else if (msg.kind === "ink") return onGameInk(msg.ink);
  else if (msg.kind === "game") {
    const fresh = onGame(msg.game), turn = turnNote(hub.person().id);
    if (turn && turn !== toldTurn && dock !== "games") toast(turn, 6000);
    toldTurn = turn;
    if (fresh && dock !== "games") {
      if (msg.game.by === hub.person().id) openDock("games");
      else toast(`${nameOf(msg.game.by)} started a game. Press Games to play.`, 7000);
    }
  } else if (msg.kind === "signal") return onSignal(msg.from, msg.data);
  if (msg.kind === "joined" || msg.kind === "welcome") startWaiting();
  render();
}

/* ---------- connections, one per friend ---------- */
// Only the person arriving starts the connection (starts = true). If both sides
// start at once the first handshake can collide and never link up.
function meet(id, user, starts) {
  const known = peers.get(id);
  if (known) {
    sendMeta(id);
    if (known.pc.signalingState === "have-local-offer") signal(id, { description: known.pc.localDescription });
    else if (starts && known.pc.connectionState !== "connected") known.pc.restartIce();
    return;
  }
  const pc = new RTCPeerConnection({ iceServers });
  const peer = { id, user, get name() { return nameOf(user); }, pc, meta: { micOn: true, camOn: true }, streams: new Map(), screenSenders: [], early: [], linked: false, polite: me.pid > id };
  peers.set(id, peer);

  pc.onnegotiationneeded = async () => {
    try {
      peer.makingOffer = true;
      const offer = await pc.createOffer();
      if (pc.signalingState !== "stable") return;
      await pc.setLocalDescription({ type: "offer", sdp: stereo(offer.sdp) });
      signal(id, { description: pc.localDescription });
    } catch (err) { console.warn("offer", err); }
    finally { peer.makingOffer = false; }
  };
  pc.onicecandidate = ({ candidate }) => candidate && signal(id, { candidate });
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === "failed") pc.restartIce();
    render();
  };
  pc.ontrack = ({ streams: [s] }) => {
    if (s) peer.streams.set(s.id, s);
    render();
  };

  sendMeta(id);
  if (starts) for (const kind of ["audio", "video"])
    peer[kind] = pc.addTransceiver(myTrack(kind) || kind, { direction: "sendrecv", streams: [me.cam] }).sender;
}
const myTrack = (kind) => me.cam.getTracks().find((t) => t.kind === kind);

// The other side of meet(): put our mic and camera into the offer we received.
async function joinIn(peer) {
  for (const t of peer.pc.getTransceivers()) {
    const kind = t.receiver.track.kind;
    if (peer[kind]) continue;
    t.direction = "sendrecv";
    t.sender.setStreams(me.cam);
    peer[kind] = t.sender;
    await t.sender.replaceTrack(myTrack(kind) || null);
  }
}

async function onSignal(from, { meta, description, candidate, ink: drawn }) {
  const peer = peers.get(from);
  if (!peer) return;
  const { pc } = peer;
  if (drawn) return ink.onInk(from, peer.name, drawn);
  if (meta) {
    const startedSharing = meta.screenId && meta.screenId !== peer.meta.screenId;
    peer.meta = meta;
    if (startedSharing) {
      if (me.screen) stopSharing();
      toast(`${peer.name} is sharing their screen`);
    }
    return render();
  }
  try {
    if (description) {
      const clash = description.type === "offer" && (peer.makingOffer || pc.signalingState !== "stable");
      peer.ignoring = !peer.polite && clash;
      if (peer.ignoring) return;
      await pc.setRemoteDescription(description);
      for (const c of peer.early.splice(0)) await pc.addIceCandidate(c);
      if (description.type === "offer") {
        if (!peer.linked) await joinIn(peer);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription({ type: "answer", sdp: stereo(answer.sdp) });
        signal(from, { description: pc.localDescription });
      }
      if (!peer.linked) {
        peer.linked = true;
        if (me.screen) sendScreen(peer);   // they arrived mid-movie
        for (const s of ink.myInk()) signal(from, { ink: s });
      }
    } else if (candidate && !pc.remoteDescription) {
      peer.early.push(candidate);
    } else if (candidate) {
      await pc.addIceCandidate(candidate).catch((e) => { if (!peer.ignoring) throw e; });
    }
  } catch (err) { console.warn("signal", err); }
}

// Browsers squash call audio to mono unless told otherwise.
const stereo = (sdp) => {
  const opus = sdp.match(/a=rtpmap:(\d+) opus/i)?.[1];
  return opus ? sdp.replace(new RegExp(`(a=fmtp:${opus} )(?!.*stereo=1)`, "g"), "$1stereo=1;sprop-stereo=1;") : sdp;
};

function sendMeta(id) {
  signal(id, { meta: { camId: me.cam.id, micOn: me.micOn, camOn: me.camOn, screenId: me.screen?.id || null } });
}
const tellEveryone = () => peers.forEach((_, id) => sendMeta(id));

function dropPeer(id) {
  const p = peers.get(id);
  if (!p) return;
  p.pc.onconnectionstatechange = null;
  p.pc.close();
  peers.delete(id);
}

/* ---------- screen sharing ---------- */
let picking = false;
const ownSoundOut = !!navigator.mediaDevices?.getSupportedConstraints?.().restrictOwnAudio;
const mac = /mac/i.test(navigator.platform), fullKeys = mac ? "Control, Command and F" : "F11";
// While one tab is being shared, Chrome keeps that tab's full screen inside the
// window and shows a "Sharing this tab" bar. Neither can be turned off from
// here. Sharing the window has neither problem, so that comes first.
function askWhat() {
  const way = (kind, cls, title, text) => h("button", { type: "button", class: "way " + cls, "data-share": kind, onclick: () => { hub.closePopup(); startSharing(kind); } }, h("strong", {}, title), h("span", {}, text));
  hub.popup("What are you sharing?",
    way("window", "c4", "A movie or show", "Pick the window it's playing in and turn on the sound. Full screen works normally."),
    way("browser", "", "Just one tab", `Only that tab's sound is shared. For full screen, press the player's button, then ${fullKeys}.`),
    way("monitor", "", "My whole screen", "Friends see everything on it, including the floating faces."));
}
async function startSharing(kind) {
  if (picking) return;
  picking = true;
  let stream;
  try {
    // Pop the faces out first, using this same click, so they're already on
    // top when you land in the movie. Finish that before asking for the screen:
    // doing both at once can make the browser cancel the picker.
    // Safari can't float a window of faces, and trying would use up the tap it
    // needs before it lets a page share the screen.
    if ("documentPictureInPicture" in window) await popOut("share");
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: { width: { max: 1920 }, height: { max: phone.matches ? 1920 : 1080 }, frameRate: { ideal: 30, max: 60 }, ...(kind && { displaySurface: kind }) },
      // Voice processing ruins music and film sound, so it's all off here.
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 2, restrictOwnAudio: true },
      // Computer sound would send friends their own voices back, so only offer
      // it where the browser can leave this call's sound out.
      systemAudio: ownSoundOut ? "include" : "exclude",
      windowAudio: ownSoundOut ? "system" : "exclude",
      selfBrowserSurface: "exclude",
      surfaceSwitching: "include",
    });
  } catch (err) {
    // Some browsers want a fresh click after a window opens; keep the faces up for it.
    if (err.name === "InvalidStateError") toast("Press Share screen once more to choose what to share.", 8000);
    else sharingEnded();
    if (!["NotAllowedError", "InvalidStateError"].includes(err.name)) toast("Screen sharing didn't start: " + err.message);
    return;
  } finally { picking = false; }
  const video = stream.getVideoTracks()[0];
  video.contentHint = "motion";
  video.onended = stopSharing;
  me.screen = stream;
  me.surface = video.getSettings().displaySurface || "monitor";
  tellEveryone();
  peers.forEach((p) => p.linked && sendScreen(p));
  render();
  if (!stream.getAudioTracks().length)
    toast(phone.matches ? "Sharing your screen. Phones can't send the sound with it." : me.surface !== "browser" && !ownSoundOut ? "Sharing without sound. Update your browser to share a window with sound, or share just the tab." : "Sharing without sound. To include it, share again and turn on the sound switch in the browser's box.", 8000);
}

function sendScreen(peer) {
  peer.screenSenders = me.screen.getTracks().map((track) =>
    peer.pc.addTransceiver(track, {
      direction: "sendonly",
      streams: [me.screen],
      sendEncodings: [{ maxBitrate: track.kind === "video" ? 8_000_000 : 192_000 }],
    }));
}

function stopSharing() {
  if (!me.screen) return;
  me.screen.getTracks().forEach((t) => { t.onended = null; t.stop(); });
  me.screen = me.surface = null;
  sharingEnded();
  peers.forEach((p) => {
    p.screenSenders.forEach((t) => { try { t.stop(); } catch {} });
    p.screenSenders = [];
  });
  tellEveryone();
  render();
}

/* ---------- mic and camera ---------- */
function toggleMic() {
  const track = me.cam.getAudioTracks()[0];
  if (!track) return toast("No microphone available. Check the browser's mic permission.");
  me.micOn = track.enabled = !track.enabled;
  tellEveryone();
  render();
}
async function toggleCam() {
  const old = me.cam.getVideoTracks()[0];
  if (old) {               // really release it, so the camera light goes off
    old.stop();
    me.cam.removeTrack(old);
    me.camOn = false;
    peers.forEach((p) => p.video?.replaceTrack(null));
  } else {
    try {
      const track = (await navigator.mediaDevices.getUserMedia({ video: CAM })).getVideoTracks()[0];
      me.cam.addTrack(track);
      me.camOn = true;
      peers.forEach((p) => p.video?.replaceTrack(track));
    } catch { return toast("Couldn't turn the camera on. Check the browser's camera permission."); }
  }
  tellEveryone();
  render();
}

/* ---------- drawing the call ---------- */
const tiles = new Map();
function tile(id) {
  if (!tiles.has(id)) {
    const el = document.createElement("div");
    el.innerHTML = '<video autoplay playsinline></video><div class="face"></div><div class="label"></div>';
    tiles.set(id, el);
    people.append(el);
  }
  return tiles.get(id);
}
function setStream(video, stream) {
  if (video.srcObject !== stream) video.srcObject = stream;
}
const camOf = (p) => p.streams.get(p.meta.camId) || null;
const sharer = () => [...peers.values()].find((p) => p.meta.screenId && p.streams.get(p.meta.screenId));

function faces() {
  return [...peers.values()].map((p) => ({
    id: p.id, user: p.user, name: p.name, stream: camOf(p), camOn: p.meta.camOn,
    note: p.pc.connectionState === "connected" ? (p.meta.micOn ? "" : " (muted)") : " (connecting)",
  }));
}
function button(id, name, label, cls = "") {
  const b = $(id), changed = b.title && b.title !== label || (b.className !== cls && b.title);
  b.className = cls;
  b.title = label;
  b.setAttribute("aria-label", label);
  b.replaceChildren(icon(name), h("span", {}, label));
  if (changed) move.bump(b.firstChild, 0.4);
}
const tileEls = () => [...tiles];
// Faces glide to their new places whenever the layout changes.
const shift = (fn) => move.flip(tileEls, fn);
export function enter() {
  move.pop([...tiles.values()], { from: 0.6, each: 0.08, time: 0.6 });
  move.slide($("bar").children, { y: 50 }, { each: 0.03, delay: 0.12, ease: "back.out(1.6)" });
  if (!$("app").classList.contains("nochat")) move.slide($("chat"), { x: 60 }, { delay: 0.1 });
}

export function render() {
  if (!me.chat) return;
  const mode = call.dataset.mode;
  shift(paint);
  if (call.dataset.mode === "watch" && mode !== "watch") { move.slide($("stage"), { scale: 0.86, y: 30 }, { time: 0.7, ease: "back.out(1.2)" }); move.pop($("draw"), { delay: 0.2 }); }
}
function paint() {
  const mineFace = { id: me.pid, me: true, user: hub.person().id, name: "You", stream: me.cam, camOn: me.camOn, note: me.micOn ? "" : " (muted)" };
  const list = [...faces(), mineFace];
  const ids = new Set(list.map((f) => f.id));
  for (const [id, el] of tiles) if (!ids.has(id)) { move.ghost(el, { scale: 0.5 }, 0.3); el.remove(); tiles.delete(id); }
  for (const f of list) {
    const el = tile(f.id), video = el.querySelector("video");
    el.className = "tile" + (f.me ? " me" : "") + (f.camOn ? "" : " camoff");
    video.muted = !!f.me;
    setStream(video, f.stream);
    if (!f.me) video.volume = volume(f.user);
    const face = el.querySelector(".face"), person = hub.person(f.user);
    if (face.dataset.of !== person.name + person.avatar) { face.dataset.of = person.name + person.avatar; face.replaceChildren(avatar(person)); }
    el.querySelector(".label").textContent = f.name + f.note;
    el.style.order = f.me ? 1 : 0;
  }

  // Your own tab or window can play here with faces on top. Your whole
  // screen can't: it would show itself inside itself forever.
  const from = sharer();
  const mine = me.screen && me.surface !== "monitor";
  const showing = from ? from.streams.get(from.meta.screenId) : mine ? me.screen : null;
  movie.muted = !from;
  if (movie.srcObject && movie.srcObject !== showing) ink.wipe();   // that picture is gone, so are its drawings
  setStream(movie, showing);
  movie.volume = volume("movie");

  call.dataset.mode = showing ? "watch" : peers.size === 1 ? "duo" : "grid";
  people.style.setProperty("--cols", phone.matches && list.length < 3 ? 1 : Math.ceil(Math.sqrt(list.length)));
  if (!isFull() || !showing) people.style.left = people.style.top = people.style.right = people.style.bottom = "";
  $("empty").hidden = peers.size > 0 || !!showing;
  $("empty").textContent = hub.label(me.chat);
  $("stageNote").textContent = "You're sharing your whole screen";
  $("stageNote").classList.toggle("show", !!me.screen && !mine);

  button("mic", me.micOn ? "mic" : "micOff", me.micOn ? "Mute" : "Unmute", me.micOn ? "" : "off");
  button("cam", me.camOn ? "cam" : "camOff", me.camOn ? "Camera off" : "Camera on", me.camOn ? "" : "off");
  button("share", "share", me.screen ? "Stop sharing" : "Share screen", me.screen ? "on" : "");
  button("draw", "pen", "Draw", ink.drawing ? "on" : "");
  button("react", "smile", "React", $("emojis").hidden ? "" : "on");
  button("games", "game", "Games", dock === "games" ? "on" : "");
  button("crew", "friends", "People", dock === "people" ? "on" : "");
  button("pop", "pop", pip ? "Close pop-out" : "Pop out", pip ? "on" : "");
  button("size", "size", "Face size");
  button("full", "full", isFull() ? "Exit" : "Full screen");
  button("talk", "chat", "Chat", (isFull() ? call.classList.contains("quick") : !$("app").classList.contains("nochat")) ? "on" : "");
  button("leave", "hang", "Leave");
  call.classList.toggle("docked", !!dock);
  if (dock === "people") crewPanel();
  renderPip();
  hub.side();
}

/* ---------- reactions ---------- */
const EMOJIS = ["❤️", "😂", "😮", "😭", "🔥", "👏", "👍", "🍿", "💀", "🎉"];
function float(box, doc, emoji, name) {
  const el = doc.createElement("div");
  el.className = "floaty";
  el.style.left = 8 + Math.random() * 74 + "%";
  el.style.setProperty("--sway", Math.round(Math.random() * 60 - 30) + "px");
  const e = doc.createElement("i"), n = doc.createElement("small");
  e.textContent = emoji;
  n.textContent = name;
  el.append(e, n);
  box.append(el);
  // The pop-out window keeps its own plain version: it must move while this tab sleeps.
  if (doc === document && move.emoji(el)) return;
  setTimeout(() => el.remove(), move.calm() ? 1800 : 3600);
  while (box.children.length > 40) box.firstChild.remove();
}
function showReaction(emoji, name, user = hub.person().id) {
  const pid = user === hub.person().id ? me.pid : [...peers.values()].find((p) => p.user === user)?.id, face = tiles.get(pid);
  if (face && !face.glide?.isActive()) move.bump(face, 1.06);
  float($("floats"), document, emoji, name);
  const p = pip?.document.getElementById("floats");
  if (p) float(p, pip.document, emoji, name);
}
function react(emoji) {
  showReaction(emoji, "You");
  cast({ k: "emoji", e: EMOJIS.indexOf(emoji) });
}
const cast = (data) => hub.send({ t: "cast", pid: me.pid, data });
$("emojis").replaceChildren(...EMOJIS.map((e, i) => h("button", { type: "button", "aria-label": "React " + e, title: `Press ${(i + 1) % 10}`, onclick: () => react(e) }, e)));
let drewOn = 0;
function onCast({ from, user, data }) {
  if (!data || typeof data !== "object") return;
  if (data.k === "emoji") return EMOJIS[data.e] && showReaction(EMOJIS[data.e], nameOf(user).split(" ")[0], user);
  ink.onInk(from, nameOf(user), data);
  // The person sharing is usually off in another tab and can't see the drawing.
  if (me.screen && data.k === "ink" && Date.now() - drewOn > 30000) toast(`${nameOf(user)} is drawing on your screen`);
  if (data.k === "ink") drewOn = Date.now();
}
ink.setInkHub({ cast, changed: () => render() });

/* ---------- starting a game from outside the call ---------- */
let waitingGame = null, toldTurn = "";
export async function play(id) {
  if (!(await mayLeave(hub.sure))) return;
  openDock("games");
  render();
  waitingGame = id;
  startWaiting();
  if (waitingGame) toast("The game starts when someone joins", 6000);
}
function startWaiting() {
  if (!waitingGame || (!peers.size && LIST.find((g) => g.id === waitingGame)?.min > 1)) return;
  const game = waitingGame;
  waitingGame = null;
  hub.ask("game", { pid: me.pid, do: "start", game }).catch((e) => toast(e.message));
}

/* ---------- volume ---------- */
let volumes = {};
try { volumes = JSON.parse(localStorage.getItem("volumes")) || {}; } catch {}
const volume = (who) => (typeof volumes[who] === "number" ? Math.min(1, Math.max(0, volumes[who])) : 1);
function setVolume(who, v) {
  volumes[who] = v;
  try { localStorage.setItem("volumes", JSON.stringify(volumes)); } catch {}
  if (who === "movie") movie.volume = v;
  peers.forEach((p) => { if (p.user === who) tile(p.id).querySelector("video").volume = v; });
}

/* ---------- side panel: people and games ---------- */
let dock = null, crewSig = "";
let hidChat = false;
// The two board-sized games take most of the room, with the faces beside them.
function sizeDock() {
  const big = dock === "games" && isBig(), app = $("app").classList;
  call.classList.toggle("boards", big);
  if (big && !app.contains("nochat") && !phone.matches) { app.add("nochat"); hidChat = true; }
}
function openDock(what) {
  // Games need room: tuck the chat away while the panel is open on smaller screens.
  const app = $("app").classList;
  if (what && !dock && !app.contains("nochat") && call.clientWidth < 1000) { app.add("nochat"); hidChat = true; }
  if (!what && hidChat) { app.remove("nochat"); hidChat = false; }
  dock = what;
  crewSig = "";
  $("dock").hidden = !what;
  $("dock").className = "scroll tile";
  $("dock").replaceChildren();
  if (what === "games") gamePanel($("dock"), { ask: (body) => hub.ask("game", { ...body, pid: me.pid }), me: () => hub.person().id, person: hub.person, popup: hub.popup, closePopup: hub.closePopup, sure: hub.sure, size: sizeDock, close: () => shift(() => { openDock(null); render(); }), alone: () => !peers.size, toast });
  sizeDock();
  if (what) { move.slide($("dock"), { x: 70, scale: 0.97 }, { time: 0.5, ease: "back.out(1.2)" }); move.pop($("dock").querySelectorAll(".gamecard"), { from: 0.7, each: 0.035, delay: 0.1 }); }
}
const hostDo = (what, who) => hub.ask("host", { pid: me.pid, what, who }).catch((e) => toast(e.message));
function slider(who, label, name) {
  const out = h("output", {}, Math.round(volume(who) * 100) + "%");
  return h("label", { class: "vol" }, icon(name), h("input", { type: "range", min: "0", max: "100", value: String(Math.round(volume(who) * 100)), "aria-label": label, oninput: (e) => { setVolume(who, e.target.value / 100); out.textContent = e.target.value + "%"; } }), out);
}
function crewPanel() {
  const mine = hub.person().id, hosting = me.host === mine, from = sharer();
  const users = [...new Map([...peers.values()].map((p) => [p.user, p])).values()];
  const sig = JSON.stringify([hosting, me.host, me.micOn, from?.user, users.map((p) => [p.user, p.name, p.meta.micOn, !!p.meta.screenId])]);
  if (sig === crewSig) return;   // don't rebuild under someone's finger
  crewSig = sig;
  const row = (id, name, micOn, ...rest) => h("div", { class: "crew" }, h("div", { class: "row" }, avatar(hub.person(id)), h("span", { class: "who" }, h("strong", {}, name), h("small", {}, [me.host === id && "Host", !micOn && "Muted"].filter(Boolean).join(", ") || "In the call"))), ...rest);
  const small = (name, label, onclick, cls = "") => h("button", { type: "button", class: "ghost " + cls, onclick }, icon(name), h("span", {}, label));
  $("dock").replaceChildren(
    h("header", { class: "dockhead" }, h("h2", {}, "People"), h("button", { type: "button", class: "sq", "aria-label": "Close", onclick: () => shift(() => { openDock(null); render(); }) }, icon("x"))),
    ...(from ? [h("h3", {}, "Movie sound"), slider("movie", "Movie volume", "film")] : []),
    h("h3", {}, "In this call"),
    row(mine, "You", me.micOn),
    ...users.map((p) => row(p.user, p.name, p.meta.micOn, slider(p.user, `${p.name}'s volume`, "vol"),
      hosting && p.user !== mine && h("div", { class: "row tools2" },
        p.meta.micOn && small("micOff", "Mute", () => hostDo("mute", p.user)),
        p.meta.screenId && small("share", "Stop sharing", () => hostDo("unshare", p.user)),
        small("crown", "Make host", () => hostDo("host", p.user)),
        small("x", "Remove", async () => { if (await hub.sure(`Remove ${p.name}?`, "They won't be able to rejoin this call.", "Remove")) hostDo("remove", p.user); }, "bad")))),
    hosting && users.length > 1 ? h("button", { type: "button", class: "pill", onclick: () => hostDo("muteAll") }, icon("micOff"), h("span", {}, "Mute everyone else")) : "",
    h("p", { class: "fine" }, hosting ? "You're the host. People you mute can unmute themselves." : "Volumes only change what you hear."));
}
function hostDid({ what, by }) {
  const who = nameOf(by);
  if (what === "mute" && me.micOn) { toggleMic(); toast(`${who} muted you`); }
  else if (what === "unshare" && me.screen) { stopSharing(); toast(`${who} stopped your screen share`); }
  else if (what === "remove") { leaveCall(); hub.say(`${who} removed you from the call`); }
}

/* ---------- pop-out faces ---------- */
// Why it's open decides when it closes by itself:
// "tab" when you return to the call, "share" when sharing ends, "manual" never.
let pip = null, pipWhy = "", opening = false;

async function popOut(why) {
  if (pip || opening) return;
  opening = true;
  try {
    if ("documentPictureInPicture" in window) {
      const n = Math.max(1, peers.size);
      const w = await documentPictureInPicture.requestWindow({ width: 340, height: Math.min(720, n * 212 + 88) });
      pip = w;
      pipWhy = why;
      w.document.title = "Back Row";
      w.document.head.insertAdjacentHTML("beforeend", PIP_CSS);
      w.addEventListener("pagehide", () => { pip = null; render(); });
      render();
    } else {
      // Safari and others: only a single video can float.
      const first = [...peers.keys()][0];
      const v = first && tile(first).querySelector("video");
      if (!v?.requestPictureInPicture) throw new Error("unsupported");
      await v.requestPictureInPicture();
    }
  } catch (err) {
    if (why === "share") toast("Press Pop out to keep faces on top of other windows.", 8000);
    else if (why === "manual") toast(peers.size ? "This browser can't pop faces out. Use Chrome or Edge on a computer." : "Nobody else is here yet.");
  } finally { opening = false; }
}
const closePip = () => pip?.close();
function sharingEnded() {
  if (pipWhy === "share") closePip();
}

const PIP_CSS = `<style>
  *{box-sizing:border-box} html,body{height:100%;margin:0}
  body{background:#000;color:#eef5ef;font:600 13px system-ui,sans-serif;display:flex;flex-direction:column}
  #v{flex:1;min-height:0;display:flex;flex-direction:column;gap:6px;padding:6px 6px 0}
  .f{border-radius:18px;position:relative;flex:1;min-height:0;display:grid;place-items:center;background:#1e1e21;overflow:hidden}
  .f video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
  .f.movie{flex:2;background:#000}.f.movie video{object-fit:contain}
  .f b{font-size:44px}.f span{position:absolute;left:6px;bottom:6px;padding:1px 7px;border-radius:5px;background:#000}
  #c{display:flex;gap:6px;padding:6px} #e{display:flex;padding:4px 6px 0} #e button{background:none;font-size:19px;padding:3px}
  #floats{position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:3}
  .floaty{position:absolute;bottom:80px;display:grid;justify-items:center;animation:up 3.5s ease-out forwards} .floaty i{font-style:normal;font-size:34px} .floaty small{background:#000;padding:0 7px;border-radius:8px}
  @keyframes up{0%{transform:translate(0,20px) scale(.5);opacity:0}12%{transform:translate(0,0) scale(1.1);opacity:1}75%{opacity:1}100%{transform:translate(var(--sway),-62vh);opacity:0}}
  @media (prefers-reduced-motion:reduce){.floaty{animation:none}}
  button{flex:1;font:inherit;padding:8px 4px;border:0;border-radius:12px;background:#333338;color:inherit;cursor:pointer}
  button.off{background:#eef5ef;color:#000}
  button:focus-visible{outline:2px solid #8be8c4}
</style>`;

function renderPip() {
  if (!pip) return;
  const d = pip.document;
  if (!d.getElementById("v")) {
    d.body.innerHTML = '<div id="floats"></div><div id="v"></div><div id="e"></div><div id="c"><button id="m"></button><button id="s">Stop sharing</button></div>';
    d.getElementById("m").onclick = toggleMic;
    d.getElementById("s").onclick = stopSharing;
    for (const e of EMOJIS.slice(0, 6)) { const b = d.createElement("button"); b.textContent = e; b.setAttribute("aria-label", "React " + e); b.onclick = () => react(e); d.getElementById("e").append(b); }
  }
  const box = d.getElementById("v");
  const from = sharer();
  const want = faces();
  if (from) want.unshift({ id: "movie", stream: from.streams.get(from.meta.screenId), camOn: true, movie: true, name: "", note: "" });
  if (!want.length) want.push({ id: "none", name: "Waiting for others", note: "", camOn: false });

  // Reuse elements so the video never blinks when something else changes.
  const have = new Map([...box.children].map((el) => [el.dataset.id, el]));
  for (const f of want) {
    let el = have.get(f.id);
    have.delete(f.id);
    if (!el) {
      el = d.createElement("div");
      el.dataset.id = f.id;
      el.innerHTML = "<b></b><video autoplay playsinline muted></video><span></span>";
      el.querySelector("video").muted = true;   // sound keeps playing from the call tab
    }
    el.className = "f" + (f.movie ? " movie" : "");
    el.querySelector("b").textContent = f.name[0] || "";
    el.querySelector("video").hidden = !f.camOn;
    setStream(el.querySelector("video"), f.stream || null);
    el.querySelector("span").textContent = f.name + f.note;
    el.querySelector("span").hidden = !f.name;
    if (el.parentNode !== box) f.movie ? box.prepend(el) : box.append(el);
  }
  have.forEach((el) => el.remove());
  const m = d.getElementById("m");
  m.textContent = me.micOn ? "Mute" : "Unmute";
  m.className = me.micOn ? "" : "off";
  d.getElementById("s").hidden = !me.screen;
}

// Chrome and Edge call this when you switch tabs during a call.
try { navigator.mediaSession.setActionHandler("enterpictureinpicture", () => { if (me.chat) return popOut("tab"); }); } catch {}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && pip && pipWhy === "tab") closePip();
});

/* ---------- controls ---------- */
const phone = matchMedia("(max-width: 820px), (max-height: 480px)");
const isFull = () => call.classList.contains("full");
// iPhones don't let a page go properly full screen, so there the call covers
// the whole page instead.
function setFull(on) {
  if (on) {
    closePip();               // the faces are already on the picture here
    if (document.fullscreenEnabled) return call.requestFullscreen().catch(cover);
    return cover();
  }
  if (document.fullscreenElement) document.exitFullscreen();
  call.classList.remove("full", "cover");
  call.style.height = call.style.top = "";
  openQuick(false);
}
function cover() { shift(() => { call.classList.add("full", "cover"); render(); }); move.slide($("bar").children, { y: 40 }, { each: 0.025 }); }
const toggleFull = () => shift(() => { setFull(!isFull()); render(); });
document.addEventListener("fullscreenchange", () => {
  const on = document.fullscreenElement === call;
  shift(() => { call.classList.toggle("full", on); if (!on) openQuick(false); render(); });
  move.slide($("bar").children, { y: 40 }, { each: 0.025 });
});
// Keep the message box above the phone's keyboard.
window.visualViewport?.addEventListener("resize", () => {
  if (!call.classList.contains("cover")) return;
  call.style.height = visualViewport.height + "px";
  call.style.top = visualViewport.offsetTop + "px";
});

/* ---------- chat over the video ---------- */
export function chatLine(person, mine, m) {
  if (!me.chat || (!isFull() && !$("app").classList.contains("nochat"))) return;   // they can already see the chat
  const line = h("div", { class: "line" }, avatar(person), h("div", {}, h("strong", {}, mine ? "You" : person.name), m.body ? h("p", {}, m.body) : "", m.file ? h("img", { src: "/f/" + m.file, alt: "Picture" }) : ""));
  $("lines").append(line);
  move.slide(line, { x: -40, scale: 0.7 }, { ease: "back.out(1.7)" });
  while ($("lines").children.length > 4) $("lines").firstChild.remove();
  setTimeout(() => line.remove(), 7000);
}
const quick = $("quick");
function openQuick(on) {
  quick.hidden = !on;
  call.classList.toggle("quick", on);
  if (on) { quick.querySelector("input").focus(); move.lift(quick); }
}
quick.querySelector("button").append(icon("send"));
quick.onsubmit = async (e) => {
  e.preventDefault();
  const box = quick.querySelector("input"), text = box.value.trim();
  if (!text) return openQuick(false), render();
  box.value = "";
  try { await hub.ask("say", { chat: me.chat, text }); } catch (err) { box.value = text; toast(err.message); }
};
quick.onkeydown = (e) => { if (e.key === "Escape") { e.preventDefault(); openQuick(false); render(); } };
$("mic").onclick = toggleMic;
$("cam").onclick = toggleCam;
$("share").onclick = () => (me.screen ? stopSharing() : phone.matches ? startSharing() : askWhat());
$("share").hidden = !navigator.mediaDevices?.getDisplayMedia;
$("pop").onclick = () => (pip ? closePip() : popOut("manual"));
$("pop").hidden = !("documentPictureInPicture" in window || document.pictureInPictureEnabled);
$("size").onclick = () => { call.dataset.faces = { s: "m", m: "l", l: "s" }[call.dataset.faces]; keepInside(); move.bump(people, 0.94); };
$("full").onclick = toggleFull;
movie.ondblclick = toggleFull;
$("draw").onclick = () => { ink.setDrawing(!ink.drawing); render(); if (ink.drawing) move.slide($("inkbar").children, { y: -40 }, { each: 0.03, ease: "back.out(1.7)" }); };
$("react").onclick = () => { $("emojis").hidden = !$("emojis").hidden; render(); if (!$("emojis").hidden) move.pop($("emojis").children, { from: 0, each: 0.025 }); };
if (phone.matches) call.dataset.faces = "s";
$("games").onclick = () => { move.hush($("callToast")); shift(() => { openDock(dock === "games" ? null : "games"); render(); }); };
$("crew").onclick = () => { shift(() => { openDock(dock === "people" ? null : "people"); render(); }); move.slide($("dock").querySelectorAll(".crew"), { y: 24 }, { each: 0.06, delay: 0.1 }); };
$("talk").onclick = () => { if (isFull()) { openQuick(quick.hidden); return render(); } hidChat = false; shift(() => { $("app").classList.toggle("nochat"); render(); }); if (!$("app").classList.contains("nochat")) move.slide($("chat"), { x: 60 }); };
new ResizeObserver(() => {
  call.classList.toggle("narrow", call.clientWidth < 760);
  view.classList.toggle("tight", view.clientWidth < 940);
  keepInside();
}).observe(view);
$("leave").onclick = leaveCall;
export { toggleMic };
addEventListener("keydown", (e) => {
  if (!me.chat || call.hidden || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.target.closest("input, textarea, dialog")) return;
  if (gameKey(e, dock === "games")) return;   // letters belong to the word games
  if (/^[0-9]$/.test(e.key)) return react(EMOJIS[(Number(e.key) + 9) % 10]);
  if (e.key === "Escape" && !ink.drawing && call.classList.contains("cover")) return toggleFull();
  if (e.key === "Escape" && ink.drawing) { ink.setDrawing(false); return render(); }
  ({ m: toggleMic, v: toggleCam, f: toggleFull, p: () => $("pop").click() })[e.key.toLowerCase()]?.();
});

// Controls get out of the way while you watch.
let idleTimer;
function wake() {
  call.classList.remove("idle");
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { if (!quick.contains(document.activeElement)) call.classList.add("idle"); }, 3000);
}
["pointermove", "pointerdown", "keydown"].forEach((t) => addEventListener(t, wake));

// Drag the faces anywhere over the picture.
let grab;
function place(x, y) {
  const maxX = view.clientWidth - people.offsetWidth, maxY = view.clientHeight - people.offsetHeight;
  people.style.right = people.style.bottom = "auto";
  people.style.left = Math.max(0, Math.min(x, maxX)) + "px";
  people.style.top = Math.max(0, Math.min(y, maxY)) + "px";
}
const keepInside = () => { if (people.style.left) place(people.offsetLeft, people.offsetTop); };
people.addEventListener("pointerdown", (e) => {
  if (call.dataset.mode !== "watch" || !isFull()) return;
  grab = { x: e.clientX - people.offsetLeft, y: e.clientY - people.offsetTop };
  people.setPointerCapture(e.pointerId);
  people.classList.add("dragging");
});
people.addEventListener("pointermove", (e) => grab && place(e.clientX - grab.x, e.clientY - grab.y));
["pointerup", "pointercancel"].forEach((t) => people.addEventListener(t, () => { grab = null; people.classList.remove("dragging"); }));
addEventListener("resize", keepInside);

