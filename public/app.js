const $ = (id) => document.getElementById(id);
const call = $("call"), people = $("people"), movie = $("movie");
const rid = () => crypto.randomUUID().replaceAll("-", "");

const me = { id: rid(), key: rid(), name: "", micOn: true, camOn: true, cam: new MediaStream(), screen: null, surface: null };
const peers = new Map();   // id -> { pc, name, meta, streams, screenSenders, ... }
let ws, room, iceServers = [], inCall = false;

/* ---------- icons and buttons ---------- */
const icon = {
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  cam: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 11 6-4v10l-6-4"/>',
  share: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 14V8m-3 3 3-3 3 3M8 21h8"/>',
  pop: '<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="12" y="12" width="6" height="5" fill="currentColor"/>',
  size: '<circle cx="8" cy="15" r="4"/><circle cx="17" cy="8" r="3"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  copy: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
  leave: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>',
};
const slash = '<path d="M4 4l16 16"/>';
function button(id, label, cls = "", crossed = false) {
  const b = $(id);
  b.className = cls;
  b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${icon[id]}${crossed ? slash : ""}</svg><span>${label}</span>`;
}
let toastTimer;
function toast(text, ms = 4500) {
  $("toast").textContent = text;
  $("toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.remove("show"), ms);
}

/* ---------- lobby ---------- */
const hasInvite = /^#[\w-]{4,64}$/.test(location.hash);
if (hasInvite) $("joinBtn").textContent = "Join call";
try { $("name").value = localStorage.getItem("name") || ""; } catch {}

const MIC = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
const CAM = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } };
async function openCamera() {
  if (!navigator.mediaDevices?.getUserMedia) {
    $("previewNote").textContent = "Camera and mic only work on https:// links or localhost.";
    me.micOn = me.camOn = false;
    return;
  }
  // Ask for both, then fall back to whichever exists.
  let got = null;
  for (const want of [{ audio: MIC, video: CAM }, { audio: MIC }, { video: CAM }]) {
    try { got = await navigator.mediaDevices.getUserMedia(want); break; } catch {}
  }
  got?.getTracks().forEach((t) => me.cam.addTrack(t));
  me.micOn = me.cam.getAudioTracks().length > 0;
  me.camOn = me.cam.getVideoTracks().length > 0;
  if (me.camOn) {
    $("preview").srcObject = me.cam;
    $("screen").classList.add("live");
  } else {
    $("previewNote").textContent = me.micOn
      ? "No camera found. You can still join with your voice."
      : "Camera and mic are blocked or missing. Allow them from the icon in the address bar, then reload.";
  }
}
const cameraReady = openCamera();

$("joinForm").onsubmit = async (e) => {
  e.preventDefault();
  $("joinBtn").disabled = true;
  me.name = $("name").value.trim() || "Guest";
  try { localStorage.setItem("name", me.name); } catch {}
  await cameraReady;
  room = hasInvite ? location.hash.slice(1) : rid().slice(0, 12);
  history.replaceState(null, "", "#" + room);
  try { iceServers = (await (await fetch("config.json")).json()).iceServers; } catch {}
  connect();
};

/* ---------- signaling ---------- */
function connect() {
  ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws`);
  ws.onopen = () => ws.send(JSON.stringify({ type: "join", room, id: me.id, key: me.key, name: me.name }));
  ws.onmessage = ({ data }) => receive(JSON.parse(data));
  ws.onclose = () => {
    if (!inCall) {
      $("joinBtn").disabled = false;
      $("lobbyNote").textContent ||= "Couldn't reach the server. Check that it's running, then try again.";
    } else setTimeout(connect, 1500);
  };
}
const signal = (to, data) => ws?.readyState === 1 && ws.send(JSON.stringify({ type: "signal", to, data }));

function receive(msg) {
  if (msg.type === "full") {
    $("lobbyNote").textContent = `This call is full (${msg.max} people).`;
    inCall = false;
    ws.close();
  } else if (msg.type === "welcome") {
    if (!inCall) enterCall();
    // After a short network blip the server still knows us and calls carry on.
    // Otherwise everyone has let go of us, so connect to them fresh.
    const here = new Set(msg.peers.map((p) => p.id));
    for (const id of [...peers.keys()]) if (!msg.resumed || !here.has(id)) dropPeer(id);
    msg.peers.forEach((p) => meet(p.id, p.name, true));
    render();
  } else if (msg.type === "joined") {
    if (!msg.resumed) {
      dropPeer(msg.id);
      toast(`${msg.name} joined`);
    }
    meet(msg.id, msg.name, false);
    render();
  } else if (msg.type === "left") {
    const p = peers.get(msg.id);
    if (p) toast(`${p.name} left`);
    dropPeer(msg.id);
    render();
  } else if (msg.type === "signal") {
    onSignal(msg.from, msg.data);
  }
}

/* ---------- connections, one per friend ---------- */
// Only the person arriving starts the connection (starts = true). If both sides
// start at once the first handshake can collide and never link up.
function meet(id, name, starts) {
  const known = peers.get(id);
  if (known) {
    sendMeta(id);
    if (known.pc.signalingState === "have-local-offer") signal(id, { description: known.pc.localDescription });
    else if (starts && known.pc.connectionState !== "connected") known.pc.restartIce();
    return;
  }
  const pc = new RTCPeerConnection({ iceServers });
  const peer = { id, name, pc, meta: { micOn: true, camOn: true }, streams: new Map(), screenSenders: [], early: [], linked: false, polite: me.id > id };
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
      toast(`${peer.name} is sharing`);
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
    el.innerHTML = '<video autoplay playsinline></video><div class="initial"></div><div class="label"></div>';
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
    id: p.id,
    name: p.name,
    stream: camOf(p),
    camOn: p.meta.camOn,
    note: p.pc.connectionState === "connected" ? (p.meta.micOn ? "" : " (muted)") : " (connecting)",
  }));
}

function render() {
  if (!inCall) return;
  const list = [...faces(), { id: me.id, me: true, name: "You", stream: me.cam, camOn: me.camOn, note: me.micOn ? "" : " (muted)" }];
  const ids = new Set(list.map((f) => f.id));
  for (const [id, el] of tiles) if (!ids.has(id)) { el.remove(); tiles.delete(id); }
  for (const f of list) {
    const el = tile(f.id), video = el.querySelector("video");
    el.className = "tile" + (f.me ? " me" : "") + (f.camOn ? "" : " camoff");
    video.muted = !!f.me;
    setStream(video, f.stream);
    el.querySelector(".initial").textContent = (f.me ? me.name : f.name)[0].toUpperCase();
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
  call.classList.toggle("alone", !peers.size);
  people.style.setProperty("--cols", Math.ceil(Math.sqrt(list.length)));
  if (!showing) people.style.left = people.style.top = people.style.right = people.style.bottom = "";
  $("stageNote").textContent = "You're sharing your whole screen";
  $("stageNote").classList.toggle("show", !!me.screen && !mine);

  button("mic", me.micOn ? "Mute" : "Unmute", me.micOn ? "" : "off", !me.micOn);
  button("cam", me.camOn ? "Camera off" : "Camera on", me.camOn ? "" : "off", !me.camOn);
  button("share", me.screen ? "Stop sharing" : "Share screen", me.screen ? "on" : "");
  button("pop", pip ? "Close pop-out" : "Pop out", pip ? "on" : "");
  button("size", "Face size");
  button("full", document.fullscreenElement ? "Exit full screen" : "Full screen");
  button("copy", "Copy link");
  button("leave", "Leave");
  renderPip();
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
    else if (why === "manual") toast(peers.size ? "This browser can't pop faces out. Use Chrome or Edge on a computer." : "Nobody to pop out yet.");
  } finally { opening = false; }
}
const closePip = () => pip?.close();
function sharingEnded() {
  if (pipWhy === "share") closePip();
}

const PIP_CSS = `<style>
  *{box-sizing:border-box} html,body{height:100%;margin:0}
  body{background:#26112f;color:#fff0cc;font:600 13px system-ui,sans-serif;display:flex;flex-direction:column}
  #v{flex:1;min-height:0;display:flex;flex-direction:column;gap:2px}
  .f{position:relative;flex:1;min-height:0;display:grid;place-items:center;background:#7d1637;overflow:hidden}
  .f video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
  .f.movie{flex:2;background:#000}.f.movie video{object-fit:contain}
  .f b{font-size:44px}.f span{position:absolute;left:6px;bottom:6px;padding:1px 7px;border-radius:5px;background:rgb(38 17 47/.82)}
  #c{display:flex;gap:6px;padding:6px}
  button{flex:1;font:inherit;padding:8px 4px;border:0;border-radius:8px;background:#3d2149;color:inherit;cursor:pointer}
  button.off{background:#fff0cc;color:#26112f}
  button:focus-visible{outline:2px solid #ffc845}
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
  if (!want.length) want.push({ id: "none", name: "Waiting for friends", note: "", camOn: false });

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
try { navigator.mediaSession.setActionHandler("enterpictureinpicture", () => { if (inCall) return popOut("tab"); }); } catch {}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && pip && pipWhy === "tab") closePip();
});

/* ---------- controls ---------- */
function toggleFull() {
  if (document.fullscreenElement) return document.exitFullscreen();
  closePip();                 // the faces are already on the picture here
  call.requestFullscreen?.();
}
document.addEventListener("fullscreenchange", render);
async function copyLink() {
  try { await navigator.clipboard.writeText(location.href); toast("Invite link copied"); }
  catch { toast("Copy this link: " + location.href, 15000); }
}
$("mic").onclick = toggleMic;
$("cam").onclick = toggleCam;
$("share").onclick = () => (me.screen ? stopSharing() : startSharing());
$("share").hidden = !navigator.mediaDevices?.getDisplayMedia;
$("pop").onclick = () => (pip ? closePip() : popOut("manual"));
$("size").onclick = () => { call.dataset.faces = { s: "m", m: "l", l: "s" }[call.dataset.faces]; keepInside(); };
$("full").onclick = toggleFull;
movie.ondblclick = toggleFull;
$("copy").onclick = $("copyBig").onclick = copyLink;
$("leave").onclick = () => { bye(); location.href = location.pathname; };
const bye = () => inCall && ws?.readyState === 1 && ws.send('{"type":"leave"}');
addEventListener("pagehide", bye);
addEventListener("keydown", (e) => {
  if (!inCall || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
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

function enterCall() {
  inCall = true;
  document.body.dataset.view = "call";
  $("preview").srcObject = null;
  wake();
}
