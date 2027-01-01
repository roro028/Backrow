// Everything about being in a call: cameras, movie sharing, pop-out faces.
import { icon, h, avatar } from "./ui.js";
const $ = (id) => document.getElementById(id);
const call = $("call"), people = $("people"), movie = $("movie");

let hub; // given by app.js: { send, ask, person, changed, label }
export const setHub = (x) => (hub = x);
let iceServers = [];
export const setIce = (list) => (iceServers = list);

const me = { pid: null, chat: null, micOn: false, camOn: false, cam: new MediaStream(), screen: null, surface: null };
const peers = new Map();   // call id -> { pc, user, meta, streams, ... }
export const current = me;
const nameOf = (user) => hub.person(user).name;
const signal = (to, data) => hub.send({ t: "signal", pid: me.pid, to, data });

let toastTimer;
function toast(text, ms = 4500) {
  $("callToast").textContent = text;
  $("callToast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("callToast").classList.remove("show"), ms);
}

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
  if (document.fullscreenElement) document.exitFullscreen();
  tiles.forEach((el) => el.remove());
  tiles.clear();
  movie.srcObject = null;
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
  } else if (msg.kind === "signal") return onSignal(msg.from, msg.data);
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

async function onSignal(from, { meta, description, candidate }) {
  const peer = peers.get(from);
  if (!peer) return;
  const { pc } = peer;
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
async function startSharing() {
  if (picking) return;
  picking = true;
  let stream;
  try {
    // Pop the faces out first, using this same click, so they're already on
    // top when you land in the movie. Finish that before asking for the screen:
    // doing both at once can make the browser cancel the picker.
    await popOut("share");
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: { width: { max: 1920 }, height: { max: 1080 }, frameRate: { ideal: 30, max: 60 } },
      // Voice processing ruins music and film sound, so it's all off here.
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 2, restrictOwnAudio: true },
      systemAudio: "include",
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
    toast("Sharing without sound. To include it, share the tab and turn on the tab audio switch.", 8000);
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
  const b = $(id);
  b.className = cls;
  b.replaceChildren(icon(name), h("span", {}, label));
}

export function render() {
  if (!me.chat) return;
  const mineFace = { id: me.pid, me: true, user: hub.person().id, name: "You", stream: me.cam, camOn: me.camOn, note: me.micOn ? "" : " (muted)" };
  const list = [...faces(), mineFace];
  const ids = new Set(list.map((f) => f.id));
  for (const [id, el] of tiles) if (!ids.has(id)) { el.remove(); tiles.delete(id); }
  for (const f of list) {
    const el = tile(f.id), video = el.querySelector("video");
    el.className = "tile" + (f.me ? " me" : "") + (f.camOn ? "" : " camoff");
    video.muted = !!f.me;
    setStream(video, f.stream);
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
  setStream(movie, showing);

  call.dataset.mode = showing ? "watch" : peers.size === 1 ? "duo" : "grid";
  people.style.setProperty("--cols", Math.ceil(Math.sqrt(list.length)));
  if (!showing) people.style.left = people.style.top = people.style.right = people.style.bottom = "";
  $("empty").hidden = peers.size > 0 || !!showing;
  $("empty").textContent = hub.label(me.chat);
  $("stageNote").textContent = "You're sharing your whole screen";
  $("stageNote").classList.toggle("show", !!me.screen && !mine);

  button("mic", me.micOn ? "mic" : "micOff", me.micOn ? "Mute" : "Unmute", me.micOn ? "" : "off");
  button("cam", me.camOn ? "cam" : "camOff", me.camOn ? "Camera off" : "Camera on", me.camOn ? "" : "off");
  button("share", "share", me.screen ? "Stop sharing" : "Share screen", me.screen ? "on" : "");
  button("pop", "pop", pip ? "Close pop-out" : "Pop out", pip ? "on" : "");
  button("size", "size", "Face size");
  button("full", "full", document.fullscreenElement ? "Exit full screen" : "Full screen");
  button("talk", "chat", "Chat", document.getElementById("app").classList.contains("nochat") ? "" : "on");
  button("leave", "hang", "Leave");
  renderPip();
  hub.side();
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
      const w = await documentPictureInPicture.requestWindow({ width: 340, height: Math.min(720, n * 212 + 52) });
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
  body{background:#0c1a15;color:#eef5ef;font:600 13px system-ui,sans-serif;display:flex;flex-direction:column}
  #v{flex:1;min-height:0;display:flex;flex-direction:column;gap:2px}
  .f{position:relative;flex:1;min-height:0;display:grid;place-items:center;background:#1c3a2d;overflow:hidden}
  .f video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
  .f.movie{flex:2;background:#000}.f.movie video{object-fit:contain}
  .f b{font-size:44px}.f span{position:absolute;left:6px;bottom:6px;padding:1px 7px;border-radius:5px;background:rgb(8 20 15/.78)}
  #c{display:flex;gap:6px;padding:6px}
  button{flex:1;font:inherit;padding:8px 4px;border:0;border-radius:8px;background:#21382f;color:inherit;cursor:pointer}
  button.off{background:#eef5ef;color:#0c1a15}
  button:focus-visible{outline:2px solid #84dfa0}
</style>`;

function renderPip() {
  if (!pip) return;
  const d = pip.document;
  if (!d.getElementById("v")) {
    d.body.innerHTML = '<div id="v"></div><div id="c"><button id="m"></button><button id="s">Stop sharing</button></div>';
    d.getElementById("m").onclick = toggleMic;
    d.getElementById("s").onclick = stopSharing;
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
function toggleFull() {
  if (document.fullscreenElement) return document.exitFullscreen();
  closePip();                 // the faces are already on the picture here
  call.requestFullscreen?.().catch(() => toast("This browser blocked full screen. Press the button again."));
}
document.addEventListener("fullscreenchange", render);
$("mic").onclick = toggleMic;
$("cam").onclick = toggleCam;
$("share").onclick = () => (me.screen ? stopSharing() : startSharing());
$("share").hidden = !navigator.mediaDevices?.getDisplayMedia;
$("pop").onclick = () => (pip ? closePip() : popOut("manual"));
$("pop").hidden = !("documentPictureInPicture" in window || document.pictureInPictureEnabled);
$("size").onclick = () => { call.dataset.faces = { s: "m", m: "l", l: "s" }[call.dataset.faces]; keepInside(); };
$("full").onclick = toggleFull;
$("full").hidden = !document.fullscreenEnabled;
movie.ondblclick = toggleFull;
$("talk").onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); $("app").classList.toggle("nochat"); render(); };
$("leave").onclick = leaveCall;
export { toggleMic };
addEventListener("keydown", (e) => {
  if (!me.chat || call.hidden || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.target.closest("input, textarea, dialog")) return;
  ({ m: toggleMic, v: toggleCam, f: toggleFull, p: () => $("pop").click() })[e.key.toLowerCase()]?.();
});

// Controls get out of the way while you watch.
let idleTimer;
function wake() {
  call.classList.remove("idle");
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => call.classList.add("idle"), 3000);
}
["pointermove", "pointerdown", "keydown"].forEach((t) => addEventListener(t, wake));

// Drag the faces anywhere over the picture.
let grab;
function place(x, y) {
  const maxX = call.clientWidth - people.offsetWidth, maxY = call.clientHeight - people.offsetHeight;
  people.style.right = people.style.bottom = "auto";
  people.style.left = Math.max(0, Math.min(x, maxX)) + "px";
  people.style.top = Math.max(0, Math.min(y, maxY)) + "px";
}
const keepInside = () => { if (people.style.left) place(people.offsetLeft, people.offsetTop); };
people.addEventListener("pointerdown", (e) => {
  if (call.dataset.mode !== "watch") return;
  grab = { x: e.clientX - people.offsetLeft, y: e.clientY - people.offsetTop };
  people.setPointerCapture(e.pointerId);
  people.classList.add("dragging");
});
people.addEventListener("pointermove", (e) => grab && place(e.clientX - grab.x, e.clientY - grab.y));
["pointerup", "pointercancel"].forEach((t) => people.addEventListener(t, () => { grab = null; people.classList.remove("dragging"); }));
addEventListener("resize", keepInside);

