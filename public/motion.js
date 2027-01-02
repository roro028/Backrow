// Everything that moves, in one place, using GSAP (gsap.min.js, loaded first).
// Rules: movement answers something that happened, only transforms and opacity
// move, and nothing moves for people whose device or settings ask for less.
const G = self.gsap;
const less = matchMedia("(prefers-reduced-motion: reduce)");
let still = false;
try { still = localStorage.getItem("still") === "1"; } catch {}
export const calm = () => still || less.matches || !G;
export const isStill = () => still;
export function setStill(on) { still = on; document.documentElement.classList.toggle("still", on); try { on ? localStorage.setItem("still", "1") : localStorage.removeItem("still"); } catch {} }
if (still) document.documentElement.classList.add("still");
const off = () => calm() || document.hidden;
const DONE = { clearProps: "transform,opacity" };
const all = (x) => (typeof x === "string" ? [...document.querySelectorAll(x)] : x?.nodeType ? [x] : [...(x || [])]).filter((e) => e && e.isConnected);

/* ---------- small moves ---------- */
export function pop(x, o = {}) { const e = all(x); if (!off() && e.length) G.fromTo(e, { scale: o.from ?? 0.5, opacity: 0 }, { scale: 1, opacity: 1, duration: o.time || 0.5, delay: o.delay || 0, stagger: o.each || 0, ease: "back.out(2.2)", ...DONE }); }
// Grow up from the bottom edge, so nothing pokes out and makes the page scroll.
export function rise(x, o = {}) { const e = all(x); if (!off() && e.length) return G.fromTo(e, { scale: o.from ?? 0.86, opacity: 0, transformOrigin: "50% 100%" }, { scale: 1, opacity: 1, duration: o.time || 0.55, delay: o.delay || 0, stagger: o.each ?? 0.05, ease: o.ease || "back.out(1.5)", clearProps: "transform,opacity,transformOrigin" }); }
export function slide(x, from, o = {}) { const e = all(x); if (!off() && e.length) return G.fromTo(e, { opacity: 0, x: 0, y: 0, ...from }, { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1, duration: o.time || 0.5, delay: o.delay || 0, stagger: o.each || 0, ease: o.ease || "power3.out", ...DONE }); }
// Up and in, leaving any sideways centring alone.
export function lift(x, y = 40) { const e = all(x); if (!off() && e.length) G.fromTo(e, { y, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "back.out(1.6)", ...DONE }); }
export function bump(x, by = 1.18) { const e = all(x); if (!off() && e.length) G.fromTo(e, { scale: by }, { scale: 1, duration: 0.7, ease: "elastic.out(1.1, .4)", clearProps: "transform" }); }
export function shake(x) { const e = all(x); if (!off() && e.length) G.fromTo(e, { x: -9 }, { x: 0, duration: 0.55, ease: "elastic.out(1.4, .22)", clearProps: "transform" }); }
export function wave(x, o = {}) { const e = all(x); if (!off() && e.length) G.to(e, { keyframes: [{ y: o.up ?? -14, duration: 0.16, ease: "power2.out" }, { y: 0, duration: 0.5, ease: "bounce.out" }], delay: o.delay || 0, stagger: o.each ?? 0.07, clearProps: "transform" }); }
export function drop(x, from, o = {}) { const e = all(x); if (!off() && e.length) G.fromTo(e, { y: from }, { y: 0, duration: o.time || 0.6, delay: o.delay || 0, stagger: o.each || 0, ease: "bounce.out", clearProps: "transform" }); }
export function turnUp(x, o = {}) { const e = all(x); if (!off() && e.length) G.fromTo(e, { rotationY: -110, opacity: 0, transformPerspective: 900 }, { rotationY: 0, opacity: 1, duration: o.time || 0.7, delay: o.delay || 0, ease: "back.out(1.4)", ...DONE }); }
export function count(el, from, to, show, time = 0.8) { if (!el || from === to || off()) return; const n = { v: from }; el.textContent = show(from); G.to(n, { v: to, duration: time, ease: "power2.out", onUpdate: () => el.isConnected && (el.textContent = show(Math.round(n.v))), onComplete: () => el.isConnected && (el.textContent = show(to)) }); }

// A short-lived copy of something that has just gone, so it can leave gracefully.
export function ghost(el, to, time = 0.22) {
  if (off() || !el?.isConnected) return;
  const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
  const c = getComputedStyle(el), g = document.createElement("div");
  g.className = el.className; g.innerHTML = el.innerHTML; g.setAttribute("aria-hidden", "true"); g.inert = true;
  g.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id"));
  Object.assign(g.style, { position: "fixed", left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", margin: 0, zIndex: 60, pointerEvents: "none", overflow: "hidden", display: c.display === "none" ? "block" : c.display, gap: c.gap, padding: c.padding, background: c.background, color: c.color, borderRadius: c.borderRadius, maxWidth: "none", maxHeight: "none" });
  document.body.append(g); g.scrollTop = el.scrollTop;
  G.to(g, { opacity: 0, scale: 0.94, ...to, duration: time, ease: "power2.in", onComplete: () => g.remove() });
}

/* ---------- things changing place ---------- */
// read() gives [key, element] pairs. Whatever moved glides to its new spot, even
// if the page rebuilt the element, and whatever is new pops in.
export function flip(read, change, o = {}) {
  if (off()) return change();
  const was = new Map(); for (const [k, el] of read()) { const r = el.getBoundingClientRect(); if (r.width) was.set(k, r); }
  const out = change(), had = was.size; let n = 0;
  for (const [k, el] of read()) {
    const a = was.get(k);
    if (el.glide) { el.glide.kill(); el.glide = null; G.set(el, { clearProps: "transform,opacity,transformOrigin" }); }
    const b = el.getBoundingClientRect(); if (!b.width) continue;
    if (!a) { if (had || o.always) el.glide = G.fromTo(el, { scale: o.from ?? 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, delay: n++ * (o.each || 0), ease: "back.out(1.7)", ...DONE }); continue; }
    const x = a.left - b.left, y = a.top - b.top, sx = o.flat ? 1 : a.width / b.width, sy = o.flat ? 1 : a.height / b.height;
    if (Math.abs(x) < 1 && Math.abs(y) < 1 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) continue;
    if (o.max && Math.hypot(x, y) > o.max) continue;
    el.glide = G.fromTo(el, { x, y, scaleX: sx, scaleY: sy, transformOrigin: "0 0" }, { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: o.time || 0.5, ease: o.ease || "power3.out", clearProps: "transform,transformOrigin" });
  }
  return out;
}

/* ---------- arriving on a page ---------- */
// The app rebuilds pages whenever news comes in. If that happens part way
// through an entrance, carry on from the same moment on the new elements.
let now = null;
export function arrive(key, make) {
  if (now) { now.tl?.progress(1).kill(); now = null; }
  if (off()) return;
  const tl = make(G.timeline({ onComplete: () => { now = null; } }));
  now = { key, make, tl, at: performance.now() };
}
export function keepUp(key) {
  if (!now) return;
  const { make, at, tl } = now; tl.progress(1).kill(); now = null;
  if (key !== undefined && key === null) return;
  const t = (performance.now() - at) / 1000;
  const again = make(G.timeline({ onComplete: () => { now = null; } }));
  if (t >= again.duration()) return again.progress(1).kill();
  again.time(t); now = { key, make, tl: again, at };
}
const q = (s) => [...document.querySelectorAll(s)];
const up = { scale: 0.86, opacity: 0, transformOrigin: "50% 100%" }, upDone = (o) => ({ scale: 1, opacity: 1, duration: 0.45, ease: "back.out(1.5)", clearProps: "transform,opacity,transformOrigin", ...o });
const add = (tl, els, from, to, at) => (els.length && tl.fromTo(els, from, to, at), tl);
const bits = { scale: 0, opacity: 0 }, bitsDone = (o) => ({ scale: 1, opacity: 1, duration: 0.45, ease: "back.out(2)", ...DONE, ...o });
export const PAGES = {
  home: (tl) => { add(tl, q("#home .warn, .bento > *"), up, upDone({ stagger: 0.035 }), 0); add(tl, q(".hero .scene"), { scale: 1.22 }, { scale: 1, duration: 1.3, ease: "power3.out", clearProps: "transform" }, 0);
    add(tl, q(".hero h1, .hero .row > *, .hero .big, .tag"), { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.05, ease: "power3.out", ...DONE }, 0.18); add(tl, q(".hchats .chatrow"), { x: 26, opacity: 0 }, { x: 0, opacity: 1, duration: 0.4, stagger: 0.04, ease: "power3.out", ...DONE }, 0.16);
    add(tl, q(".hgame .squares i"), bits, bitsDone({ stagger: { each: 0.022, from: "random" } }), 0.25); return add(tl, q(".minis4 > button"), bits, bitsDone({ stagger: 0.05 }), 0.32); },
  friends: (tl) => { add(tl, q("#friendTop .tile, .personcard, .waiting"), up, upDone({ stagger: 0.05 }), 0); return add(tl, q(".personcard .sq"), bits, bitsDone({ stagger: 0.025 }), 0.28); },
  games: (tl) => { add(tl, q(".lob"), up, upDone({ stagger: { each: 0.028, grid: "auto", from: "start" } }), 0); return add(tl, q(".lob .art"), { scale: 0.4, rotation: -14, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 0.7, stagger: 0.028, ease: "back.out(2)", ...DONE }, 0.1); },
  looks: (tl) => { add(tl, q("#looks .tile"), up, upDone({ stagger: 0.04 }), 0); return add(tl, q(".board2, .behind, .spots input"), { scale: 0.7, opacity: 0 }, bitsDone({ duration: 0.4, stagger: 0.018 }), 0.14); },
  chat: (tl) => { add(tl, q("#app:not(.calling) #list, #chat:not(.blank), #info > .tile"), up, upDone({ stagger: 0.04 }), 0); return add(tl, q("#chats .chatcard"), { x: -24, opacity: 0 }, { x: 0, opacity: 1, duration: 0.4, stagger: 0.035, ease: "power3.out", ...DONE }, 0.1); },
};

/* ---------- the marker behind the current page's icon ---------- */
let pill = null, pillAt = null;
export function marker(side) {
  const on = side.querySelector("[aria-current]"); if (!pill) { pill = document.createElement("span"); pill.id = "pill"; side.prepend(pill); new ResizeObserver(() => { pillAt = null; marker(side); }).observe(side); }
  pill.hidden = !on; if (!on) return;
  const s = side.getBoundingClientRect(), r = on.getBoundingClientRect(); if (!r.width) return;
  const to = { x: r.left - s.left + side.scrollLeft, y: r.top - s.top + side.scrollTop, width: r.width, height: r.height }, key = Object.values(to).map(Math.round).join(); if (key === pillAt) return;
  const first = pillAt === null; pillAt = key;
  if (!G) return Object.assign(pill.style, { transform: `translate(${to.x}px, ${to.y}px)`, width: to.width + "px", height: to.height + "px" });
  if (first || off()) { G.killTweensOf(pill); return G.set(pill, to); }
  const dy = Math.abs(to.y - G.getProperty(pill, "y")) > 4;
  G.to(pill, { ...to, duration: 0.45, ease: "expo.out", overwrite: true });
  G.fromTo(pill, dy ? { scaleX: 0.72, scaleY: 1.14 } : { scaleX: 1.2, scaleY: 0.72 }, { scaleX: 1, scaleY: 1, duration: 0.6, ease: "elastic.out(1, .5)" });
}

/* ---------- buttons give a little under your finger ---------- */
const NOT = ".col, .cell, .xcell, .portrait, .e-sq, .pic, .personcard .portrait";
let held = null;
addEventListener("pointerdown", (e) => { const b = e.target.closest?.("button, .pick"); if (!b || b.disabled || b.matches(NOT) || calm() || e.button) return; held = b; G.to(b, { scale: b.offsetWidth > 260 ? 0.97 : 0.91, duration: 0.11, ease: "power2.out", overwrite: "auto" }); }, true);
for (const t of ["pointerup", "pointercancel", "dragend"]) addEventListener(t, () => { if (held) G.to(held, { scale: 1, duration: 0.65, ease: "elastic.out(1.15, .42)", clearProps: "transform" }); held = null; }, true);

/* ---------- pop-ups and notes ---------- */
export function dialogs(dlg) {
  const show = dlg.showModal.bind(dlg), shut = dlg.close.bind(dlg), leave = () => dlg.open && ghost(dlg, { scale: 0.9, y: 14 });
  dlg.showModal = () => { show(); if (off()) return; G.killTweensOf(dlg);
    if (dlg.className === "light") return G.fromTo(dlg, { ...(from ? { x: from.x - innerWidth / 2, y: from.y - innerHeight / 2 } : {}), scale: 0.15, opacity: 0 }, { x: 0, y: 0, scale: 1, opacity: 1, duration: 0.5, ease: "power4.out", ...DONE });
    G.fromTo(dlg, { scale: 0.8, y: 40, opacity: 0 }, { scale: 1, y: 0, opacity: 1, duration: 0.5, ease: "back.out(1.8)", ...DONE }); slide(dlg.children, { y: 16 }, { each: 0.045, delay: 0.06, time: 0.4 }); };
  dlg.close = (v) => { leave(); shut(v); };
  dlg.addEventListener("cancel", leave);
}
let from = null; addEventListener("pointerdown", (e) => (from = { x: e.clientX, y: e.clientY }), true);
const notes = new Map();
export function note(el, text, ms) {
  clearTimeout(notes.get(el)); el.textContent = text; el.classList.add("show");
  if (!off()) { G.killTweensOf(el); G.fromTo(el, { xPercent: -50, x: 0, y: el.id === "toast" ? 46 : -46, scale: 0.8, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.55, ease: "back.out(1.9)" }); }
  notes.set(el, setTimeout(() => hush(el), ms));
}
export function hush(el) {
  clearTimeout(notes.get(el)); const end = () => { el.classList.remove("show"); G?.set(el, { clearProps: "all" }); };
  if (off() || !el.classList.contains("show")) return end(); G.killTweensOf(el); G.to(el, { xPercent: -50, x: 0, y: el.id === "toast" ? 30 : -30, opacity: 0, duration: 0.22, ease: "power2.in", onComplete: end });
}

/* ---------- welcome ---------- */
export function welcome() { if (off()) return; G.fromTo("#mosaic > *", { scale: 0, rotation: () => G.utils.random(-25, 25), opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 0.75, stagger: 0.08, ease: "back.out(1.5)", ...DONE }); rise(".join", { delay: 0.1, time: 0.6 }); slide(".join > *, #signUp > *", { y: 24 }, { each: 0.05, delay: 0.25 }); pop("#mosaic .squares i", { each: { each: 0.03, from: "random" }, delay: 0.5, from: 0 }); }
export function goodbyeWelcome(el) { // the tiles fly off and the app is already there underneath
  if (off() || el.hidden) { el.hidden = true; return; }
  el.classList.add("leaving"); G.to("#mosaic > *", { scale: 0, rotation: () => G.utils.random(-40, 40), duration: 0.4, stagger: 0.04, ease: "back.in(1.4)" }); G.to(".join", { xPercent: 110, opacity: 0, duration: 0.45, ease: "power3.in" });
  G.delayedCall(0.66, () => { el.hidden = true; el.classList.remove("leaving"); G.set("#mosaic > *, .join", { clearProps: "all" }); });
}

/* ---------- messages ---------- */
export const message = (el, mine) => { if (off()) return; const b = el.querySelector(".bubble"); if (!b) return slide(el, { y: 20 }); el.glide?.kill(); G.fromTo(b, { scale: 0.3, opacity: 0, y: mine ? 34 : 0, transformOrigin: mine ? "100% 100%" : "0% 100%" }, { scale: 1, opacity: 1, y: 0, duration: 0.5, ease: "back.out(1.7)", clearProps: "transform,opacity,transformOrigin" }); pop(el.querySelector(":scope > .av"), { delay: 0.05 }); };
export const thread = (els) => { if (!off()) slide(els, { y: 26, scale: 0.96 }, { each: 0.03, time: 0.42, ease: "back.out(1.3)" }); };
export function sent(btn) { const i = btn.querySelector("svg"); if (off() || !i) return; G.timeline({ onComplete: () => G.set(i, { clearProps: "all" }) }).to(i, { x: 30, y: -30, scale: 0.5, duration: 0.22, ease: "power2.in" }).set(i, { x: -26, y: 26 }).to(i, { x: 0, y: 0, scale: 1, duration: 0.45, ease: "back.out(2.4)" }); bump(btn, 0.86); }

/* ---------- someone's calling ---------- */
let ringing = null;
export function ringIn(el) {
  ringing?.kill(); ringing = null; if (calm()) return; G.killTweensOf(el); G.set(el, { clearProps: "all" }); const phone = el.offsetWidth > innerWidth * 0.8;
  const tl = (ringing = G.timeline()); tl.fromTo(el, phone ? { yPercent: -100 } : { x: 380, rotation: 8 }, { yPercent: 0, x: 0, rotation: 0, duration: 0.7, ease: "back.out(1.3)", clearProps: "transform" }, 0);
  tl.fromTo(el.querySelectorAll(".portrait .av"), { scale: 1.35 }, { scale: 1, duration: 1, ease: "power3.out" }, 0).fromTo(el.querySelectorAll(".pair > *, .big"), { scale: 0.5, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, stagger: 0.07, ease: "back.out(2)" }, 0.25);
  tl.to(el.querySelector(".big"), { keyframes: [{ rotation: -2.4, scale: 1.04, duration: 0.09 }, { rotation: 2.4, duration: 0.09 }, { rotation: -2, duration: 0.09 }, { rotation: 1.5, duration: 0.09 }, { rotation: 0, scale: 1, duration: 0.3 }], repeat: -1, repeatDelay: 1.5 }, 1.1).to(el.querySelectorAll(".portrait .av"), { scale: 1.06, duration: 1.1, repeat: -1, yoyo: true, ease: "sine.inOut" }, 1);
}
export function ringOut(el) { ringing?.kill(); ringing = null; if (el.hidden) return; if (off()) { el.hidden = true; return; } G.killTweensOf(el); G.to(el, { opacity: 0, scale: 0.9, y: -24, duration: 0.2, ease: "power2.in", onComplete: () => { el.hidden = true; G.set(el, { clearProps: "all" }); } }); }

/* ---------- reactions and celebrations ---------- */
export function emoji(el) { // true if we're moving it, so the plain version can stay out of the way
  if (off()) return false; el.classList.add("g"); const r = G.utils.random, i = el.firstChild, tall = el.parentNode.clientHeight, way = Math.random() < 0.5 ? 1 : -1;
  G.timeline({ onComplete: () => el.remove() }).fromTo(el, { y: 30, scale: 0 }, { y: -20, scale: 1, duration: 0.45, ease: "back.out(2.6)" }, 0).to(el, { y: -tall * r(0.5, 0.72), duration: 2.7, ease: "power1.out" }, 0.4).to(el, { x: way * r(18, 44), duration: 0.75, repeat: 3, yoyo: true, ease: "sine.inOut" }, 0.1).to(el, { opacity: 0, scale: 0.7, duration: 0.5 }, 2.6);
  G.fromTo(i, { rotation: -14 }, { rotation: 14, duration: 0.5, repeat: 5, yoyo: true, ease: "sine.inOut" });
  for (let k = 0; k < 5; k++) { const s = document.createElement("i"); s.className = "spark"; s.textContent = i.textContent; el.append(s); const a = (k / 5) * Math.PI * 2 + r(0, 1); G.fromTo(s, { x: 0, y: 0, scale: 0.5, opacity: 1 }, { x: Math.cos(a) * r(36, 62), y: Math.sin(a) * r(30, 54), scale: 0, opacity: 0, rotation: r(-180, 180), duration: 0.75, delay: 0.12, ease: "power3.out", onComplete: () => s.remove() }); }
  return true;
}
const PAPER = ["#FFD43A", "#2F5BFF", "#FF9CC9", "#8BE8C4", "#fff", "#FF6B5B"];
export function confetti(el, n = 70) {
  if (off()) return; const b = el?.getBoundingClientRect?.(), x = b?.width ? b.left + b.width / 2 : innerWidth / 2, y = b?.width ? b.top + Math.min(b.height / 2, 200) : innerHeight / 3, box = document.createElement("div"), r = G.utils.random;
  box.className = "confetti"; box.setAttribute("aria-hidden", "true"); (document.fullscreenElement || document.body).append(box);
  const tl = G.timeline({ onComplete: () => box.remove() });
  for (let k = 0; k < n; k++) { const p = document.createElement("i"), w = r(7, 13); p.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${w * r(0.5, 1.5)}px;background:${PAPER[k % 6]};border-radius:${k % 3 ? 3 : 50}px`; box.append(p); const a = r(-Math.PI, 0), d = r(120, 420), t = r(0, 0.12);
    tl.to(p, { x: Math.cos(a) * d, duration: 1.9, ease: "power3.out" }, t).to(p, { y: Math.sin(a) * d * 0.9, duration: 0.55, ease: "power3.out" }, t).to(p, { y: `+=${r(360, 720)}`, duration: 1.5, ease: "power1.in" }, t + 0.55).to(p, { rotation: r(-720, 720), rotationX: r(-720, 720), duration: 2, ease: "none" }, t).to(p, { opacity: 0, duration: 0.4 }, t + 1.6); }
}

/* ---------- a new theme spreads out from where you pressed ---------- */
export function spread(change) {
  if (off() || !document.startViewTransition) return change();
  const { x, y } = from || { x: innerWidth / 2, y: innerHeight / 2 }, r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.documentElement.classList.add("spreading");
  const v = document.startViewTransition(change);
  v.ready.then(() => document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] }, { duration: 650, easing: "cubic-bezier(.3, 0, .1, 1)", pseudoElement: "::view-transition-new(root)" })).catch(() => {});
  v.finished.catch(() => {}).finally(() => document.documentElement.classList.remove("spreading"));
}
export const g = G;
