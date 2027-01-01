// Drawing on top of whatever is being shared. Points are kept as fractions of
// the picture, so they land on the same spot on every screen size.
import { icon, h } from "./ui.js";
const $ = (id) => document.getElementById(id);
const canvas = $("ink"), g = canvas.getContext("2d"), movie = $("movie");
export const COLORS = ["#ff5d5d", "#ffd84d", "#6ee7a0", "#5cc8ff", "#ff8be0", "#ffffff"];
const TOOLS = { pen: 0.004, marker: 0.022, point: 0 };

let hub, strokes = [], dots = new Map(), box = { x: 0, y: 0, w: 1, h: 1 };
let tool = "pen", color = 0, mine = null, queue = [], flushTimer = null;
export let drawing = false;
export const setInkHub = (x) => (hub = x); // { cast, name, showing }

export function paint(ctx, s, w, hgt, scale = 1) {
  const p = s.pts;
  if (!p.length) return;
  ctx.save();
  ctx.globalAlpha = s.tool === "marker" ? 0.4 : 1;
  ctx.strokeStyle = ctx.fillStyle = COLORS[s.c] || COLORS[0];
  ctx.lineWidth = Math.max(2, (s.size ?? TOOLS[s.tool]) * w * scale);
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(p[0] * w, p[1] * hgt);
  if (p.length === 2) ctx.lineTo(p[0] * w + 0.1, p[1] * hgt);
  for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i] * w, p[i + 1] * hgt);
  ctx.stroke();
  ctx.restore();
}
let queued = false;
function redraw() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    const stage = $("stage"), W = stage.clientWidth, H = stage.clientHeight, d = devicePixelRatio || 1;
    if (!W || !movie.videoWidth) return;
    const k = Math.min(W / movie.videoWidth, H / movie.videoHeight);
    box = { w: movie.videoWidth * k, h: movie.videoHeight * k };
    box.x = (W - box.w) / 2; box.y = (H - box.h) / 2;
    Object.assign(canvas.style, { left: box.x + "px", top: box.y + "px", width: box.w + "px", height: box.h + "px" });
    if (canvas.width !== Math.round(box.w * d) || canvas.height !== Math.round(box.h * d)) { canvas.width = Math.round(box.w * d); canvas.height = Math.round(box.h * d); }
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, box.w, box.h);
    for (const s of strokes) paint(g, s, box.w, box.h);
    const now = Date.now();
    for (const [who, p] of dots) {
      const age = now - p.at;
      if (age > 1500) { dots.delete(who); continue; }
      const x = p.x * box.w, y = p.y * box.h;
      g.globalAlpha = Math.min(1, (1500 - age) / 500);
      g.fillStyle = COLORS[p.c];
      g.strokeStyle = "rgb(0 0 0 / .6)"; g.lineWidth = 2;
      g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.stroke();
      g.font = "500 13px Poppins, sans-serif";
      const t = p.name, tw = g.measureText(t).width, left = x + 20 + tw + 12 > box.w ? x - 20 - tw - 12 : x + 16;
      g.fillStyle = "rgb(8 20 15 / .85)"; g.beginPath(); g.roundRect(left, y - 12, tw + 14, 24, 12); g.fill();
      g.fillStyle = "#fff"; g.fillText(t, left + 7, y + 4.5);
      g.globalAlpha = 1;
    }
    if (dots.size) redraw();
  });
}
new ResizeObserver(redraw).observe($("stage"));
movie.addEventListener("resize", redraw);
movie.addEventListener("loadedmetadata", redraw);

const num = (n) => Math.min(1, Math.max(0, Number(n) || 0));
const pts = (a) => (Array.isArray(a) ? a.slice(0, 2000).map(num) : []);
const ci = (c) => (Number.isInteger(c) && COLORS[c] ? c : 0);
function addTo(id, by, t, c, p) {
  let s = strokes.find((x) => x.id === id && x.by === by);
  if (!s) { strokes.push((s = { id, by, tool: t === "marker" ? "marker" : "pen", c: ci(c), pts: [] })); if (strokes.length > 400) strokes.shift(); }
  if (s.pts.length < 6000) s.pts.push(...pts(p));
}
// Something another person drew.
export function onInk(by, name, d) {
  if (d.k === "ink") addTo(String(d.id), by, d.tool, d.c, d.pts);
  else if (d.k === "point") dots.set(by, { x: num(d.x), y: num(d.y), c: ci(d.c), name, at: Date.now() });
  else if (d.k === "undo") strokes = strokes.filter((s) => !(s.by === by && s.id === String(d.id)));
  else if (d.k === "clear") { strokes = []; dots.clear(); }
  redraw();
}
// What a latecomer needs to see: everything I drew.
export const myInk = () => strokes.filter((s) => s.by === "me").map(({ id, tool, c, pts }) => ({ k: "ink", id, tool, c, pts }));
export function wipe() { strokes = []; dots.clear(); mine = null; setDrawing(false); redraw(); }

function flush() {
  flushTimer = null;
  if (!mine || !queue.length) return;
  hub.cast({ k: "ink", id: mine, tool, c: color, pts: queue });
  queue = [];
}
const spot = (e) => { const r = canvas.getBoundingClientRect(); return [num((e.clientX - r.left) / r.width), num((e.clientY - r.top) / r.height)].map((n) => Math.round(n * 1e4) / 1e4); };
let lastPoint = 0;
function pointAt(e) {
  const [x, y] = spot(e);
  dots.set("me", { x, y, c: color, name: "You", at: Date.now() });
  redraw();
  if (Date.now() - lastPoint > 45) { lastPoint = Date.now(); hub.cast({ k: "point", x, y, c: color }); }
}
canvas.onpointerdown = (e) => {
  if (!drawing || e.button) return;
  e.preventDefault();
  canvas.setPointerCapture(e.pointerId);
  if (tool === "point") return pointAt(e);
  mine = Math.random().toString(36).slice(2, 10);
  queue = spot(e);
  addTo(mine, "me", tool, color, queue);
  flush();
  redraw();
};
canvas.onpointermove = (e) => {
  if (!drawing) return;
  if (tool === "point") return pointAt(e);
  if (!mine) return;
  const more = (e.getCoalescedEvents?.() || [e]).flatMap(spot);
  queue.push(...more);
  addTo(mine, "me", tool, color, more);
  flushTimer ||= setTimeout(flush, 50);
  redraw();
};
canvas.onpointerup = canvas.onpointercancel = () => { clearTimeout(flushTimer); flush(); mine = null; };

export function setDrawing(on) {
  drawing = on;
  canvas.classList.toggle("live", on);
  $("inkbar").hidden = !on;
  if (on) bar();
}
function bar() {
  const t = (id, name, label) => h("button", { type: "button", class: "round" + (tool === id ? " sel" : ""), "aria-pressed": String(tool === id), "aria-label": label, title: label, onclick: () => { tool = id; bar(); } }, icon(name));
  const act = (name, label, onclick) => h("button", { type: "button", class: "round", "aria-label": label, title: label, onclick }, icon(name));
  $("inkbar").replaceChildren(t("pen", "pen", "Pen"), t("marker", "marker", "Highlighter"), t("point", "point", "Pointer"),
    h("span", { class: "swatches" }, COLORS.map((c, i) => h("button", { type: "button", class: "swatch" + (i === color ? " sel" : ""), style: `--c:${c}`, "aria-label": ["Red", "Yellow", "Green", "Blue", "Pink", "White"][i], "aria-pressed": String(i === color), onclick: () => { color = i; bar(); } }))),
    act("undo", "Undo", () => { const s = strokes.findLast((x) => x.by === "me"); if (!s) return; strokes = strokes.filter((x) => x !== s); hub.cast({ k: "undo", id: s.id }); redraw(); }),
    act("bin", "Clear all drawings", () => { strokes = []; dots.clear(); hub.cast({ k: "clear" }); redraw(); }),
    act("x", "Stop drawing", () => { setDrawing(false); hub.changed(); }));
}
