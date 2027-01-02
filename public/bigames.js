// The two big games: Deep Dive and Landlords. The server runs the rules (see
// games/dive.js and public/estate.js); this draws them and sends what you press.
import { h, avatar, raw } from "./ui.js";
import "./estate.js";
import * as move from "./motion.js";

const E = self.Estate, { BOARD: B, SETS, money } = E;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (el, text) => { el.innerHTML = text; return el; };
// ctx: { act, say, who(id), isMe(id), name(id), popup, closePopup, sure }
// Players get a colour of their own for the game, so two pieces never look alike.
const SEATS = ["#4DB894", "#F2A541", "#A58BEA", "#E86A92", "#4FA3D9", "#E9E9EE"];
function seat(ctx, id, ids) { const el = avatar(ctx.who(id)), b = el.querySelector("b"); if (b) b.style.background = SEATS[Math.max(0, ids.indexOf(id)) % SEATS.length]; return el; }

/* ---------- Deep Dive ---------- */
const creature = (c, body) => `<svg viewBox="0 0 100 60" style="fill:${c}">${body}</svg>`;
const FISH = '<path d="M8 30C22 8 56 6 74 28L94 12v36L74 32C56 54 22 52 8 30z"/><circle cx="26" cy="26" r="4" fill="#000"/>';
const LIFE = [[.07, 12, 74, "#FFD43A", FISH], [.13, 70, 58, "#FF9C6B", FISH], [.2, 34, 64, "#FF9CC9", '<path d="M18 30a32 26 0 0 1 64 0z"/><path d="M28 32c-4 9 4 14 0 26M44 32c-4 9 4 14 0 26M60 32c-4 9 4 14 0 26M74 32c-4 9 4 12 0 20" fill="none" stroke="#FF9CC9" stroke-width="4"/>'], [.3, 62, 190, "#4f8fe0", '<path d="M4 30C10 10 50 6 78 26L96 14c0 8-3 14-8 16 5 3 8 8 8 16L78 36C60 54 12 52 4 30z"/><path d="M10 38c14 8 34 8 46 2" stroke="#9cc4ff" stroke-width="3" fill="none"/><circle cx="20" cy="27" r="2.5" fill="#000"/>'],
  [.42, 14, 90, "#E86A92", '<path d="M28 26a22 20 0 0 1 44 0v10H28z"/><path d="M30 34c-6 8-12 8-18 20M40 36c-4 8-4 12-8 20M50 36v22M60 36c4 8 4 12 8 20M70 34c6 8 12 8 18 20" fill="none" stroke="#E86A92" stroke-width="6" stroke-linecap="round"/><circle cx="43" cy="24" r="4" fill="#fff"/><circle cx="57" cy="24" r="4" fill="#fff"/>'], [.58, 64, 104, "#3a4a86", '<path d="M10 32C20 8 58 8 74 28l18-12v32L74 38C56 58 18 56 10 32z"/><path d="M14 36l6 6 5-5 6 6 5-5 6 5" stroke="#fff" stroke-width="3" fill="none"/><path d="M36 12C32 0 18 0 14 8" stroke="#8fa0e0" stroke-width="3" fill="none"/><circle cx="13" cy="10" r="6" fill="#FFF3A0"/><circle cx="32" cy="26" r="4" fill="#fff"/>'], [.76, 24, 84, "#8be8c4", '<path d="M10 34c20-22 56-22 74-6l8-8-2 16c-22 18-58 16-80-2z" opacity=".9"/><path d="M24 42l-4 12M36 46l-3 12M48 47v11M60 45l3 11" stroke="#8be8c4" stroke-width="4"/><circle cx="26" cy="28" r="3.5" fill="#000"/>'], [.92, 60, 70, "#FFD43A", FISH]];
const metres = (n) => (n * 10).toLocaleString("en-IN") + " m";
export function dive(ctx) {
  const water = h("div", { class: "v-water" }), marks = h("div", { class: "v-marks" }), divers = h("div"), sea = h("div", { class: "v-sea", "aria-hidden": "true" }, water, marks, html(h("div"), LIFE.map(([, x, w, c, b], i) => `<div class="v-life" style="left:${x}%;width:${w}px;--d:${i % 2 ? -46 : 52}px;--t:${7 + i}s">${creature(c, b)}</div>`).join("")), divers);
  const ask = h("div", { class: "v-ask" }), root = h("div", { class: "v-dive" }, sea, ask), life = [...sea.querySelectorAll(".v-life")];
  let v = null, at = 0, key = "", roster = "", opens = 0, closes = 0, deep = {};
  function depths() {
    if (!sea.clientHeight) return;
    const ids = v.players, top = Math.max(0, ...ids.map((i) => (v.pts[i] || 0) * 10)), full = v.n * 1000, view = Math.max(1600, Math.min(full, top * 1.3 + 500)), room = sea.clientHeight - 100;
    water.style.height = `${(full / view) * 100}%`;
    const every = [250, 500, 1000, 2000, 5000].find((e) => view / e <= 7);
    marks.replaceChildren(...Array.from({ length: Math.floor(view / every) }, (_, k) => h("i", { style: `top:${(((k + 1) * every) / view) * room}px` }, ((k + 1) * every).toLocaleString("en-IN") + " m")));
    life.forEach((e, i) => (e.style.top = `${((LIFE[i][0] * full) / view) * room}px`));
    if (roster !== ids.join()) { roster = ids.join(); divers.replaceChildren(...ids.map((id, i) => h("div", { class: "v-diver", "data-id": id, style: `left:${ids.length < 2 ? 50 : 24 + (i * 62) / (ids.length - 1)}%` }, seat(ctx, id, ids), h("b")))); divers.offsetHeight; }
    const lead = Math.max(0, ...ids.map((i) => v.pts[i] || 0));
    for (const e of divers.children) {
      const id = e.dataset.id, p = v.pts[id] || 0; e.style.height = `${Math.max(10, ((p * 10) / view) * room)}px`; e.classList.toggle("lead", lead > 0 && p === lead);
      const tag = e.querySelector(":scope > b"), before = deep[id] ?? p, had = e.querySelector("em"); deep[id] = p;
      if (before !== p) { move.count(tag, before, p, metres, 1.7); bubbles(e, Math.min(12, 3 + (p - before) / 8)); } else if (!tag.textContent || move.calm() || !v.said) tag.textContent = metres(p);
      had?.remove();
      if (v.said) { const a = v.said[id]; e.append(h("em", {}, a ? a.name : "", h("small", {}, a ? `+${v.tiers[a.t].pts}` : "No answer"))); if (!had) { move.g && !move.calm() && move.g.fromTo(e.lastChild, { xPercent: -50, x: 0, scale: 0, opacity: 0 }, { xPercent: -50, x: 0, scale: 1, opacity: 1, duration: 0.6, delay: 0.15 * [...divers.children].indexOf(e), ease: "back.out(2.2)" }); if (a?.t === 5) move.confetti(e.lastChild, 40); } }
    }
  }
  // Air trails up from a diver on the way down.
  function bubbles(e, n) { if (move.calm() || document.hidden) return; const r = move.g.utils.random; for (let k = 0; k < n; k++) { const d = h("i", { class: "v-bubble" }); e.append(d); move.g.fromTo(d, { x: r(-20, 20), y: 0, scale: r(0.4, 1.1), opacity: 0.9 }, { x: `+=${r(-26, 26)}`, y: -r(90, 240), opacity: 0, duration: r(1.1, 2), delay: k * 0.12, ease: "power1.out", onComplete: () => d.remove() }); } }
  const tiers = (hit, tips) => h("div", { class: "v-tiers" }, v.tiers.map((t, i) => h("div", { class: i === hit ? "hit" : "" }, h("span", {}, t.name), h("small", {}, tips?.[i] || ""), h("span", {}, String(t.pts)))));
  const won = (id) => `${v.wins[id] || 0} ${v.wins[id] === 1 ? "round" : "rounds"} won`;
  const board = (ids, right) => h("div", { class: "v-board" }, ids.map((id) => h("div", { class: v.screen === "over" && v.won.includes(id) ? "win" : "" }, seat(ctx, id, v.players), h("span", {}, h("strong", {}, ctx.name(id)), h("small", {}, won(id))), right ? h("strong", {}, right(id)) : "")));
  const button = (cls, label, a) => h("button", { type: "button", class: cls, onclick: () => ctx.act(a) }, label);
  let box = null, go = null, clock = null, bar = null, answered = null;
  async function send(e) {
    e.preventDefault(); const w = box.value.trim(); if (!w || v.mine || v.screen !== "ask") return;
    if (!(await ctx.act({ do: "answer", at: v.at, w }))) box?.select();
  }
  function paint() {
    const head = (...x) => h("div", { class: "v-head" }, h("span", {}, `Question ${v.at + 1} of ${v.n}`), ...x);
    if (v.screen === "pick") return ask.replaceChildren(h("h3", {}, v.rounds ? "Dive again?" : "How many questions?"), h("p", {}, "Name one answer that fits. Anything right counts, but the rarer it is, the deeper you sink. Deepest diver at the end wins the round."),
      h("div", { class: "v-lens" }, v.lengths.map((n) => h("button", { type: "button", onclick: () => ctx.act({ do: "begin", n }) }, h("strong", {}, String(n)), h("span", {}, `about ${Math.round(n * 0.6)} minutes`)))), v.rounds ? board([...v.players].sort((a, b) => (v.wins[b] || 0) - (v.wins[a] || 0))) : "");
    if (v.screen === "ask") {
      box = h("input", { "aria-label": "Your answer", placeholder: "Get ready", autocomplete: "off", autocapitalize: "none", spellcheck: "false", maxlength: "60", disabled: true }); go = h("button", { class: "v-dark", disabled: true }, "Dive");
      clock = h("span", { class: "v-clock" }, "25"); bar = h("i"); answered = h("div", { class: "v-who" });
      ask.replaceChildren(head(clock), h("div", { class: "v-bar" }, bar), h("h3", {}, v.q), h("form", { onsubmit: send }, box, go), answered, tiers());
      return tick();
    }
    if (v.screen === "shown") {
      const m = v.mine;
      return ask.replaceChildren(head(), h("h3", {}, m ? `${v.tiers[m.t].name}, +${v.tiers[m.t].pts}` : "No answer this time"), h("p", {}, v.q + ". ", m ? ["You said ", h("strong", {}, m.name), ". "] : "", "Others you could have said:"), tiers(m?.t, v.tips), button("primary", v.at + 1 < v.n ? "Next question" : "See who won", { do: "next", at: v.at }));
    }
    const w = v.won;
    ask.replaceChildren(h("h3", {}, !w.length ? "Nobody scored" : w.length > 1 ? "It's a tie" : ctx.isMe(w[0]) ? "You win the round" : `${ctx.name(w[0])} wins the round`), board([...v.players].sort((a, b) => (v.pts[b] || 0) - (v.pts[a] || 0)), (id) => metres(v.pts[id] || 0)),
      v.top ? h("p", {}, "Best answer of the round: ", h("strong", {}, v.top.name), ` from ${ctx.isMe(v.top.who) ? "you" : ctx.name(v.top.who)}, for "${v.top.q}".`) : "", button("primary v-end", "Play another round", { do: "again" }));
  }
  function tick() {
    if (v?.screen !== "ask" || !box) return;
    const now = Date.now(), open = now >= opens && !v.mine;
    if (box.disabled === open) { box.disabled = go.disabled = !open; if (open) { box.placeholder = "Type one answer"; if (root.offsetParent && document.activeElement?.id !== "text") box.focus({ preventScroll: true }); } }
    if (v.mine && box.value !== v.mine.name) box.value = v.mine.name;
    const left = Math.min(25, Math.max(0, (closes - now) / 1000)); const was = clock.textContent; clock.textContent = Math.ceil(left); if (left <= 5 && left > 0 && was !== clock.textContent && !v.mine) move.bump(clock, 1.7); bar.style.width = `${left * 4}%`;
  }
  const timer = setInterval(tick, 200), ro = new ResizeObserver(() => v && depths()); ro.observe(sea);
  return { root, stop() { clearInterval(timer); ro.disconnect(); }, update(nv) {
    v = nv; opens = Date.now() + v.opens; closes = Date.now() + v.closes;
    const k = [v.screen, v.at, v.rounds].join(); if (k !== key) { key = k; ctx.say(""); paint(); if (v.screen !== "ask") ask.scrollTop = 0;
      move.slide(ask.children, { y: 30 }, { each: 0.05, time: 0.45, ease: "back.out(1.4)" }); move.pop(ask.querySelectorAll(".v-lens button"), { from: 0.6, each: 0.07, delay: 0.12 }); move.slide(ask.querySelectorAll(".v-tiers > div, .v-board > div"), { x: 40 }, { each: 0.045, delay: 0.1 });
      if (v.screen === "shown") move.bump(ask.querySelector(".hit"), 1.12); if (v.screen === "over" && v.won.length) move.confetti(ask); }
    if (v.screen === "ask") { const n = answered.querySelectorAll(".av").length; answered.replaceChildren(...v.answered.map((id) => seat(ctx, id, v.players)), v.answered.length ? h("span", {}, v.mine ? "Locked in. Waiting for the others." : v.answered.length === 1 ? "has answered" : "have answered") : ""); move.pop([...answered.querySelectorAll(".av")].slice(n)); tick(); }
    depths();
  } };
}

/* ---------- Landlords ---------- */
const ICON = { bolt: '<path d="M13 2L5 14h6l-1 8 9-13h-6z"/>', drop: '<path d="M12 3s7 7 7 12a7 7 0 0 1-14 0c0-5 7-12 7-12z"/>', rail: '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M9 21l2-4M15 21l-2-4M9 14h.01M15 14h.01"/>', luck: '<path d="M12 12C7 12 5 9 6 7s4-2 6 5c2-7 5-7 6-5s-1 5-6 5zm0 0c-5 0-7 3-6 5s4 2 6-5c2 7 5 7 6 5s-1-5-6-5z"/>', post: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/>', tax: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 9l6 6M9 9h.01M15 15h.01"/>', start: '<path d="M20 12H5M11 5l-7 7 7 7"/>', jail: '<rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', rest: '<path d="M5 9h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM17 11h2a2 2 0 0 1 0 5h-2M9 3v3M13 3v3"/>', gojail: '<circle cx="8" cy="15" r="5"/><circle cx="17" cy="9" r="4"/><path d="M12 12l2-1"/>' };
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
// A row of buildings in the eight set colours.
export const city = `<svg class="e-city" viewBox="0 0 600 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${[[0, 70, 90], [64, 62, 130], [120, 92, 74], [206, 70, 168], [270, 84, 108], [348, 66, 146], [408, 96, 84], [498, 104, 122]].map(([x, w, h], k) => { const c = SETS[k].color, top = 200 - h, n = Math.floor((w - 14) / 17); return `<path fill="${c}" d="${k % 3 === 0 ? `M${x} 200V${top}h${w}V200z` : k % 3 === 1 ? `M${x} 200V${top + 24}L${x + w / 2} ${top}L${x + w} ${top + 24}V200z` : `M${x} 200V${top + w / 4}a${w / 2} ${w / 4} 0 0 1 ${w} 0V200z`}"/>` + Array.from({ length: n * Math.floor((h - 42) / 20) }, (_, i) => `<rect x="${x + (w - n * 17 + 7) / 2 + (i % n) * 17}" y="${top + 36 + Math.floor(i / n) * 20}" width="10" height="12" rx="2" fill="${(i * 7 + k * 5) % 4 ? "#0005" : "#fff"}"/>`).join(""); }).join("")}</svg>`;
const pos = (i) => (i <= 10 ? [11, 11 - i] : i <= 20 ? [21 - i, 1] : i <= 30 ? [1, i - 19] : [i - 29, 11]);
const color = (q) => (q.type === "street" ? SETS[q.set].color : "#fff"), short = (q) => q.name.replace(/ (Station|Central)$/, ""), code = (q) => short(q).slice(0, 3).toUpperCase();
const die = (n, r) => `<svg class="e-die ${r ? "roll" : ""}" viewBox="0 0 60 60" role="img" aria-label="${n}"><rect width="60" height="60" rx="17" fill="#fff"/>${({ 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] })[n].map((i) => `<circle cx="${15 + (i % 3) * 15}" cy="${15 + Math.floor(i / 3) * 15}" r="5.5"/>`).join("")}</svg>`;
const ABOUT = { start: "Collect ₹200 every time you pass.", luck: "Draw a Luck card.", post: "Draw a Post card.", jail: "Just visiting, unless you were sent here. Get out with a double, ₹50 or a card.", rest: "Have some chai. Nothing happens here.", gojail: "Straight to lock-up. You don't collect at Start." };
const list = (x) => [x.cash && money(x.cash), ...x.props.map((i) => B[i].name), x.free && "a lock-up card"].filter(Boolean).join(", ") || "nothing";

export function estate(ctx) {
  const grid = h("div", { class: "e-grid" }), table = h("div", { class: "e-table" }, grid), seats = h("div", { class: "e-seats" }), more = h("div", { class: "e-more" }), log = h("div", { class: "e-log scroll" }), side = h("div", { class: "e-side" }, seats, more, log), root = h("div", { class: "e-root" });
  const sqs = B.map((q, i) => { const [r, c] = pos(i); return h("button", { type: "button", class: "e-sq", style: `grid-area:${r}/${c};${q.type === "street" ? `--c:${color(q)}` : q.type === "start" ? "--c:#8be8c4" : q.type === "luck" ? "--c:#333338;--f:#ffd43a" : q.type === "post" ? "--c:#333338;--f:#ff9cc9" : q.price ? "--c:#fff" : "--c:#333338;--f:#fff"}`, onclick: () => openSq(i) }); });
  const title = h("h3"), dice = h("div", { class: "e-dice" }), panel = h("div", { class: "e-panel", "aria-live": "polite" }), mid = h("div", { class: "e-mid" }, title, dice, panel), toks = new Map();
  mid.append(raw(city)); grid.append(...sqs, mid);
  let v = null, e = null, lit = null, moving = false, shown = {}, ends = 0, deal = null, dead = false, sig = "", drawn = null, spoke = "";
  const me = () => ctx.who().id, mine = () => v.waiting === me(), P = (id) => E.P(e, id), name = (id) => esc(ctx.name(id)), face = (id) => seat(ctx, id, e.players.map((p) => p.id)).outerHTML;
  const tell = (t) => esc(t).replace(/@([\w-]+)/g, (_, i) => (ctx.isMe(i) ? "you" : name(i)));
  const youSay = (t) => t.replace(/^\w+s\b/, (w) => ({ passes: "pass", goes: "go", is: "are" })[w] || w.slice(0, -1)).replace(/ and (collect|walk)s\b/, " and $1");
  const line = (l) => `${l.who ? `<b>${name(l.who)}</b> ` : ""}${l.who && ctx.isMe(l.who) ? youSay(tell(l.text)) : tell(l.text)}`;
  const btn = (a, label, cls = "ghost", off) => `<button type="button" class="${cls}" data-a="${esc(JSON.stringify(a))}" ${off ? "disabled" : ""}>${label}</button>`;
  function deed(i, small) {
    const q = B[i], n = e.built[i] || 0, rows = q.type === "street" ? [["Rent", q.rent[0]], ["Whole set", q.rent[0] * 2], ...[1, 2, 3, 4].map((k) => [`${k} house${k > 1 ? "s" : ""}`, q.rent[k]]), ["Hotel", q.rent[5]], ["Build cost", SETS[q.set].build]] : q.type === "rail" ? [["1 station", 25], ["2 stations", 50], ["3 stations", 100], ["4 stations", 200]] : [["Own one", "4 × dice"], ["Own both", "10 × dice"]];
    return `<div class="e-deed ${small ? "small" : ""}" style="--c:${q.type === "street" ? color(q) : "#d9d9de"}"><header><strong>${q.name}</strong><span>${money(q.price)}</span></header><dl>${rows.map(([a, b], k) => `<dt class="${n && k === n + 1 ? "at" : ""}">${a}</dt><dd>${typeof b === "number" ? money(b) : b}</dd>`).join("")}${small ? "" : `<dt>Pawn value</dt><dd>${money(q.price / 2)}</dd>`}</dl></div>`;
  }
  function place() {
    const spots = {}; for (const p of e.players) if (!p.out) (spots[shown[p.id] ?? p.at] ||= []).push(p.id);
    for (const p of e.players) {
      const t = toks.get(p.id); t.hidden = p.out; if (p.out) continue;
      const at = shown[p.id] ?? p.at, l = spots[at], k = l.indexOf(p.id), q = sqs[at], w = t.offsetWidth, sx = l.length > 1 ? (k % 2 ? 1 : -1) * w * 0.42 : 0, sy = l.length > 2 ? (Math.floor(k / 2) - (Math.ceil(l.length / 2) - 1) / 2) * w * (l.length > 4 ? 0.62 : 0.84) : 0;
      t.style.left = `${q.offsetLeft + (q.offsetWidth - w) / 2 + sx}px`; t.style.top = `${q.offsetTop + (q.offsetHeight - w) / 2 + sy}px`;
    }
  }
  // What the middle of the board says, and the buttons you can press.
  function talk() {
    const w = v.waiting, my = mine(), m = P(me()), c = E.cur(e), low = m && !my && v.away.includes(w) ? `<p class="soft">${name(w)} left the call, so the computer is playing for them.</p>` : "";
    const card = e.card ? `<div class="e-card ${e.card.deck}"><small>${e.card.deck === "luck" ? "Luck" : "Post"} for ${ctx.isMe(e.card.who) ? "you" : name(e.card.who)}</small>${e.card.text}</div>` : "";
    if (e.won) return [ctx.isMe(e.won) ? "You own the city!" : `${ctx.name(e.won)} wins`, `<p>${e.timed ? "Time's up. Cash, property and buildings all count." : "Everyone else is out."}</p><ol class="e-final">${[...e.players].sort((a, b) => (b.id === e.won) - (a.id === e.won) || E.total(e, b.id) - E.total(e, a.id)).map((p) => `<li>${face(p.id)}<span>${name(p.id)}</span><b>${p.out ? "Out" : money(E.total(e, p.id))}</b></li>`).join("")}</ol><div class="row">${btn({ do: "again" }, "Play again", "primary")}</div>`];
    if (e.offer) { const o = e.offer, toMe = o.to === me(); return [toMe ? `${ctx.name(o.from)} wants a trade` : `${ctx.name(o.to)} is thinking`, `<div class="e-swap"><div class="e-card luck"><small>${toMe ? "You get" : `${name(o.from)} ${ctx.isMe(o.from) ? "give" : "gives"}`}</small>${list(o.give)}</div><div class="e-card post"><small>${toMe ? "You give" : `${name(o.from)} ${ctx.isMe(o.from) ? "get" : "gets"}`}</small>${list(o.get)}</div></div>${toMe ? `<div class="row">${btn({ do: "accept" }, "Accept", "primary")}${btn({ do: "decline" }, "No thanks")}</div>` : o.from === me() ? `<div class="row">${btn({ do: "decline" }, "Take it back")}</div>` : ""}${low}`]; }
    if (e.phase === "auction") { const a = e.sale; return [my ? "Your bid" : `${ctx.name(w)} is bidding`, `${deed(a.i, 1)}<p class="e-big"><b>${a.by ? `${name(a.by)} ${ctx.isMe(a.by) ? "lead" : "leads"} with ${money(a.bid)}` : "No bids yet"}</b> Still in: ${a.left.map(name).join(", ")}</p>${my ? `<div class="row">${[10, 50, 100].map((k) => btn({ do: "bid", n: a.bid + k }, money(a.bid + k), "primary", a.bid + k > m.cash)).join("")}${btn({ do: "pass" }, "Pass")}</div>` : low}`]; }
    if (e.phase === "debt") { const x = e.debts[0]; return [my ? `You owe ${money(x.amount)}` : `${ctx.name(x.who)} can't pay yet`, my ? `<p>That's ${x.why}. You have ${money(m.cash)}. Tap your properties to sell houses or pawn them, or offer a trade.</p><div class="row">${btn({ do: "pay" }, `Pay ${money(x.amount)}`, "primary", m.cash < x.amount)}${btn({ x: "quit" }, "Give up", "danger")}</div>` : `<p>They're raising money for ${x.why}.</p>${low}`]; }
    if (e.phase === "buy") { const q = B[c.at]; return [my ? `Buy ${short(q)}?` : `${ctx.name(w)} is deciding`, `${e.card ? card : ""}${deed(c.at, 1)}${my ? `<div class="row">${btn({ do: "buy" }, `Buy for ${money(q.price)}`, "primary", m.cash < q.price)}${btn({ do: "auction" }, "Send to auction")}</div>` : low}`]; }
    if (!my) return [`${ctx.name(w)}'s turn`, card + low + (!m ? `<p class="soft">You're watching. You can join the next game.</p>` : m.out ? `<p class="soft">You're out. The others are playing on.</p>` : "")];
    if (e.phase === "roll") return ["Your turn", card + (m.jail ? `<p>You're in lock-up, try ${m.jail} of 3. Roll a double to walk free.</p><div class="row">${btn({ do: "roll" }, "Roll for a double", "primary")}${btn({ do: "payout" }, "Pay ₹50", "ghost", m.cash < 50)}${m.free.length ? btn({ do: "card" }, "Use card") : ""}</div>` : `<div class="row">${btn({ do: "roll" }, e.again ? "Double! Roll again" : "Roll the dice", "primary")}</div>`)];
    return ["Your turn", `${card}<p>Build, trade or pawn before you finish.</p><div class="row">${btn({ do: "end" }, "End turn", "primary")}</div>`];
  }
  function draw(rolled) {
    if (dead) return;
    sqs.forEach((el, i) => {
      const q = B[i], o = e.own[i], n = e.built[i] || 0, icon = q.art || q.type;
      el.className = `e-sq ${i % 10 === 0 ? "corner" : ""} ${e.pawned[i] ? "pawned" : ""} ${lit ? (o === lit ? "glow" : q.price ? "dim" : "") : ""}`;
      el.setAttribute("aria-label", q.name + (o ? `, ${ctx.isMe(o) ? "yours" : ctx.name(o) + "'s"}${n ? `, ${n === 5 ? "hotel" : n + " houses"}` : ""}${e.pawned[i] ? ", pawned" : ""}` : q.price ? ", for sale" : ""));
      const own = o ? `<span class="e-own">${face(o)}</span>` : q.price ? `<small>${money(q.price)}</small>` : q.pay ? `<small>Pay ${money(q.pay)}</small>` : i === 0 ? "<small>Collect ₹200</small>" : "";
      html(el, q.type === "street" ? `<span class="nm">${q.name}</span><span class="sh">${code(q)}</span>${n ? `<span class="e-homes">${n === 5 ? '<i class="hotel"></i>' : "<i></i>".repeat(n)}</span>` : ""}${own}` : `${ic(icon)}<span class="nm">${short(q)}</span>${own}`);
    });
    place();
    html(dice, e.dice ? e.dice.map((n) => die(n, rolled)).join("") : die(3) + die(4));
    const [t, body] = talk(), m = P(me()); title.textContent = t;
    html(panel, body || (e.log.length ? `<p class="soft e-last">${line(e.log.at(-1))}</p>` : ""));
    if (spoke !== t + (e.card?.text || "") + e.phase) { spoke = t + (e.card?.text || "") + e.phase; move.slide(title, { x: -24 }, { time: 0.35 }); move.slide([...panel.children].filter((x) => !x.matches(".e-card")), { y: 22 }, { each: 0.06, delay: 0.05, ease: "back.out(1.5)" }); move.turnUp(panel.querySelectorAll(".e-card")); if (e.sale?.by) move.bump(panel.querySelector(".e-big b"), 1.2); }
    html(seats, e.players.map((p) => { const o = E.owned(e, p.id), sets = new Set(o.filter((i) => B[i].type === "street" && E.fullSet(e, i, p.id)).map((i) => B[i].set)).size; return `<button type="button" class="e-seat ${v.waiting === p.id ? "turn" : ""} ${p.out ? "out" : ""}" data-p="${p.id}" aria-pressed="${lit === p.id}" title="Show what ${name(p.id)} ${ctx.isMe(p.id) ? "own" : "owns"}">${face(p.id)}<span><strong>${name(p.id)}</strong><small>${p.out ? "Out" : p.jail ? "In lock-up" : v.away.includes(p.id) ? "Left the call" : `${o.length} ${o.length === 1 ? "property" : "properties"}${sets ? `, ${sets} full ${sets > 1 ? "sets" : "set"}` : ""}`}</small></span><b>${p.out ? "" : money(p.cash)}</b></button>`; }).join(""));
    const playing = m && !m.out && !e.won; html(more, playing ? btn({ x: "trade" }, "Offer a trade", "ghost", e.offer || e.phase === "auction") + btn({ x: "quit" }, "Give up") : "");
    html(log, e.log.slice(-40).reverse().map((l) => `<div>${line(l)}</div>`).join("") || "<div>Tap any square to see its rents. Tap a player to see what they own.</div>");
    clockNow(); changes();
  }
  // Compare with the last board drawn: money moves, new owners, new buildings.
  function changes() {
    const old = drawn; drawn = { cash: Object.fromEntries(e.players.map((p) => [p.id, p.cash])), own: { ...e.own }, built: { ...e.built }, turn: v.waiting, won: e.won, n: e.log.at(-1)?.n };
    if (!old) return move.pop(sqs, { from: 0.3, each: 0.014, time: 0.4 }), move.slide(seats.children, { x: 40 }, { each: 0.07 });
    for (const p of e.players) {
      const d = p.cash - (old.cash[p.id] ?? p.cash), row = seats.querySelector(`[data-p="${p.id}"]`); if (!d || p.out || !row) continue;
      move.count(row.querySelector(":scope > b"), p.cash - d, p.cash, money);
      if (!move.calm() && !document.hidden) { const chip = h("i", { class: "e-chip " + (d > 0 ? "up" : "down") }, (d > 0 ? "+" : "−") + money(Math.abs(d))); row.append(chip); move.g.fromTo(chip, { y: 0, scale: 0.5, opacity: 0 }, { keyframes: [{ y: d > 0 ? -12 : 12, scale: 1, opacity: 1, duration: 0.3, ease: "back.out(2)" }, { duration: 0.9 }, { y: d > 0 ? -28 : 28, opacity: 0, duration: 0.35 }], onComplete: () => chip.remove() }); }
    }
    sqs.forEach((el, i) => {
      if (e.own[i] && e.own[i] !== old.own[i]) { move.pop(el.querySelector(".e-own"), { from: 2.6, time: 0.45 }); move.bump(el, 1.16); }
      const a = old.built[i] || 0, b = e.built[i] || 0; if (b > a) move.drop(b === 5 ? el.querySelector(".hotel") : [...el.querySelectorAll(".e-homes i")].slice(a), -26);
    });
    if (v.waiting !== old.turn) move.bump(seats.querySelector(".turn"), 1.05);
    if (e.won && !old.won) { move.confetti(mid, 110); move.slide(panel.querySelectorAll(".e-final li"), { x: -40 }, { each: 0.1, ease: "back.out(1.5)" }); }
  }
  function hop(id) { const t = toks.get(id); if (!move.calm() && t) move.g.fromTo(t, { y: 0, scale: 1 }, { y: -t.offsetHeight * 0.55, scale: 1.14, duration: 0.07, yoyo: true, repeat: 1, ease: "power1.out", overwrite: true, clearProps: "transform" }); }
  function roll() { if (!move.calm()) move.g.fromTo(dice.children, { x: () => move.g.utils.random(120, 220), y: () => move.g.utils.random(-70, -20), rotation: () => move.g.utils.random(360, 720), scale: 0.5 }, { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.6, stagger: 0.06, ease: "back.out(1.2)", clearProps: "transform" }); }
  async function walk(id, from) { // one square at a time, so you can follow the piece
    moving = true; const sum = e.dice[0] + e.dice[1], to = P(id).at; shown[id] = from; draw(true); roll(); spoke = ""; title.textContent = `${ctx.name(id)} rolled ${sum}`; html(panel, "");
    await wait(620); for (let k = 0; k < sum && !dead; k++) { shown[id] = (shown[id] + 1) % 40; place(); hop(id); await wait(150); }
    if (!dead) move.bump(sqs[shown[id]], 1.14);
    if (!dead && shown[id] !== to) await wait(350); delete shown[id]; moving = false; if (!dead) draw();
  }
  function openSq(i) {
    if (!e) return; const q = B[i]; if (!q.price) return ctx.popup(q.name, h("p", {}, q.type === "tax" ? `Pay ${money(q.pay)} to the bank.` : ABOUT[q.type]));
    const o = e.own[i], my = o === me() && !P(o).out && !e.won, n = e.built[i] || 0; let x = deed(i);
    if (my) { const nb = E.canBuild(e, o, i), ns = E.canSell(e, o, i), np = E.canPawn(e, o, i); x += `<div class="row">${q.type === "street" ? btn({ do: "build", i }, `Build for ${money(SETS[q.set].build)}`, "primary", nb) + btn({ do: "sell", i }, "Sell a building", "ghost", ns) : ""}${e.pawned[i] ? btn({ do: "redeem", i }, `Buy back for ${money(E.redeem(i))}`) : btn({ do: "pawn", i }, `Pawn for ${money(q.price / 2)}`, "ghost", np)}</div>${q.type === "street" && nb ? `<p>${nb}</p>` : ""}`; }
    ctx.popup(`${o ? (my ? "Yours" : ctx.isMe(o) ? "Yours" : `${ctx.name(o)}'s`) : "For sale"}${e.pawned[i] ? ", pawned" : n ? `, ${n === 5 ? "hotel" : n + (n > 1 ? " houses" : " house")}` : ""}`, html(h("div", { class: "e-pop", onclick: press }), x));
  }
  const empty = () => ({ cash: 0, free: 0, props: [] });
  function trade() {
    const other = e.players.filter((p) => p.id !== me() && !p.out); if (!deal) deal = { to: other[0].id, give: empty(), get: empty() };
    const col = (id, key, label) => { const x = deal[key]; return `<div><strong>${label}</strong><label class="e-cash">₹<input type="number" inputmode="numeric" min="0" max="${P(id).cash}" value="${x.cash || ""}" placeholder="0" data-cash="${key}" aria-label="${label}, cash"></label><small>Has ${money(P(id).cash)}</small>${E.owned(e, id).map((i) => `<button type="button" class="e-pick" data-side="${key}" data-prop="${i}" aria-pressed="${x.props.includes(i)}" style="--c:${color(B[i])}" ${B[i].type === "street" && E.setOf(i).some((k) => e.built[k]) ? "disabled" : ""}><i></i>${B[i].name}</button>`).join("") || "<small>No properties yet.</small>"}${P(id).free.length ? `<button type="button" class="e-pick" data-side="${key}" data-free aria-pressed="${!!x.free}" style="--c:#fff"><i></i>Lock-up card</button>` : ""}</div>`; };
    ctx.popup("Offer a trade", html(h("div", { class: "e-pop", onclick: press, oninput: (ev) => { const k = ev.target.dataset.cash; if (k) deal[k].cash = Math.max(0, Math.floor(+ev.target.value || 0)); } }), `<div class="row e-with">${other.map((p) => `<button type="button" class="e-pick" data-with="${p.id}" aria-pressed="${deal.to === p.id}">${face(p.id)}${name(p.id)}</button>`).join("")}</div><div class="e-swap">${col(me(), "give", "You give")}${col(deal.to, "get", "You get")}</div><div class="row">${btn({ x: "send" }, "Send offer", "primary")}</div>`));
  }
  async function press(ev) {
    const b = ev.target.closest("button"); if (!b) return;
    if (b.dataset.p) { lit = lit === b.dataset.p ? null : b.dataset.p; return moving || draw(); }
    if (b.dataset.with) { deal = { to: b.dataset.with, give: deal.give, get: empty() }; return trade(); }
    if (b.dataset.side) { const x = deal[b.dataset.side]; if ("free" in b.dataset) x.free = x.free ? 0 : 1; else { const i = +b.dataset.prop, k = x.props.indexOf(i); k < 0 ? x.props.push(i) : x.props.splice(k, 1); } return b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); }
    if (!b.dataset.a) return; const a = JSON.parse(b.dataset.a);
    if (a.x === "trade") { deal = null; return trade(); }
    if (a.x === "send") { ctx.closePopup(); return ctx.act({ do: "offer", ...deal }); }
    if (a.x === "quit") { if (await ctx.sure("Give up?", "You'll be out of this game. Your properties go to whoever you owe, or to auction.", "Give up")) ctx.act({ do: "quit" }); return; }
    if (b.closest(".e-pop")) ctx.closePopup(); ctx.act(a);
  }
  root.onclick = (ev) => { if (side.contains(ev.target) || panel.contains(ev.target)) press(ev); };
  const limit = h("span", { class: "e-left" }); function clockNow() { if (ends && e && !e.won) { const m = Math.max(0, Math.ceil((ends - Date.now()) / 60000)); limit.textContent = m ? `${m} min left` : "Last turn"; } limit.hidden = !ends || !!e?.won; }
  const timer = setInterval(clockNow, 5000); side.prepend(limit);
  const ro = new ResizeObserver(() => { // Where the buttons go: on the board, beside it on a small laptop, or under it on a phone.
    if (e && table.isConnected) { const where = root.clientWidth < 560 ? "under" : table.clientWidth < 600 ? "beside" : "on"; if (panel.dataset.at !== where) { panel.dataset.at = where; where === "under" ? table.append(panel) : where === "beside" ? side.prepend(panel) : mid.insertBefore(panel, mid.lastChild); } }
    if (e && table.isConnected) place(); }); ro.observe(root); ro.observe(grid);
  const setup = () => root.replaceChildren(h("div", { class: "e-setup" }, h("div", {}, h("h3", {}, "How long do you want to play?"), h("p", {}, "Buy streets, collect rent and build. With a time limit, whoever is richest at the end wins."), h("div", { class: "e-who" }, v.players.map((id) => seat(ctx, id, v.players)), h("span", {}, v.players.length < 2 ? "Waiting for someone to join" : `${v.players.length} playing`)),
    h("div", { class: "e-limits" }, v.limits.map((n) => h("button", { type: "button", disabled: v.players.length < 2, onclick: () => ctx.act({ do: "begin", limit: n }) }, h("strong", {}, n ? `${n} minutes` : "No limit"), h("span", {}, n ? "Richest player wins" : "Until one player is left"))))), raw(city)));
  return { root, busy: () => !!e && !e.won, stop() { dead = true; clearInterval(timer); ro.disconnect(); }, update(nv) {
    v = nv; if (v.setup) { const first = !root.querySelector(".e-setup"); e = null; shown = {}; lit = null; drawn = null; setup(); if (first) { move.pop(root.querySelectorAll(".e-limits button"), { from: 0.6, each: 0.08, delay: 0.15 }); move.slide(root.querySelectorAll(".e-city path"), { y: 210 }, { each: 0.06, delay: 0.1, time: 0.8, ease: "back.out(1.3)" }); move.pop(root.querySelectorAll(".e-city rect"), { from: 0, each: 0.004, delay: 0.7, time: 0.3 }); } return; }
    const old = e; e = v.e; ends = v.left == null ? 0 : Date.now() + v.left;
    if (!table.isConnected) root.replaceChildren(table, side);
    const s = e.players.map((p) => p.id).join(); if (s !== sig) { sig = s; toks.forEach((t) => t.remove()); toks.clear(); for (const p of e.players) { const t = h("span", { class: "e-tok" }, seat(ctx, p.id, e.players.map((x) => x.id))); toks.set(p.id, t); grid.append(t); } }
    const before = old && old.rolls === e.rolls - 1 && E.P(old, e.roller)?.at;
    if (before != null && before !== false && before !== E.P(e, e.roller).at && !moving && root.offsetParent && !move.calm()) return walk(e.roller, before);
    if (!moving) draw();
  } };
}
