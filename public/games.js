// The games panel. The server runs the rules; this only draws what it sends.
import { icon, h, avatar, raw } from "./ui.js";
import { dive, estate, city } from "./bigames.js";
import * as move from "./motion.js";

export const LIST = [
  ["dive", "Deep Dive", "Rare answers sink you deeper", 1, "c2"],
  ["trivia", "Trivia", "Ten questions, most right wins", 1, "c1"],
  ["estate", "Landlords", "Buy streets, charge rent", 2, ""],
  ["word", "Five Letters", "Same word for everyone", 1, "c4"],
  ["rather", "Would You Rather", "Pick a side, see who agrees", 1, ""],
  ["links", "Link Up", "Sort 16 words into four groups", 1, "c2"],
  ["domino", "Domino Fit", "Every area has a rule", 1, "c3"],
  ["cross", "Crossword", "One grid, everyone types", 1, ""],
  ["sketch", "Sketch and Guess", "One draws, the rest race", 2, "paper2"],
  ["four", "Four in a Row", "Two play, others heckle", 2, "c2"],
].map(([id, name, about, min, color]) => ({ id, name, about, min, color }));

/* ---------- little pictures for each game ---------- */
const sq = (cols, cells, size) => `<span class="art squares" style="--n:${cols};--z:${size}px">${cells.map((c) => `<i style="background:${c}"></i>`).join("")}</span>`;
const K = "#000", W = "#fff", B = "var(--c2)";
const pips = { 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8] };
const bone = (a, b, r) => `<span class="bone" style="transform:rotate(${r}deg)">${[a, b].map((n) => `<span>${Array.from({ length: 9 }, (_, i) => `<i${pips[n].includes(i) ? ' class="on"' : ""}></i>`).join("")}</span>`).join("")}</span>`;
const letters = ["  A    ", "CACTUS ", "  T    ", "  OTTER", "  R   O", "      W"].flatMap((l, y) => [...l].map((c, x) => c === " " ? "" : `<rect x="${x * 29}" y="${y * 29}" width="27" height="27" rx="5" fill="#fff" stroke="#0003"/><text x="${x * 29 + 13.5}" y="${y * 29 + 19.5}" text-anchor="middle" font-size="16" font-weight="700" fill="#000">${c}</text>`)).join("");
const discs = ["......", "......", "...y..", ".yr.y.", "yrrry."].flatMap((l, y) => [...l].map((c, x) => `<circle cx="${18 + x * 30}" cy="${18 + y * 30}" r="12" fill="${{ ".": "#0004", y: "#FFD43A", r: "#FF6B5B" }[c]}"/>`)).join("");
const ART = {
  dive: '<svg class="art" viewBox="0 0 190 150" width="190" style="stroke:none"><rect width="190" height="150" rx="22" fill="#7fdcff"/><path d="M0 34h190v94a22 22 0 0 1-22 22H22a22 22 0 0 1-22-22z" fill="#1687d8"/><path d="M0 84h190v44a22 22 0 0 1-22 22H22a22 22 0 0 1-22-22z" fill="#08317a"/><path d="M44 0v32M98 0v62M150 0v96" stroke="#fff" stroke-width="2"/><rect x="30" y="30" width="28" height="28" rx="10" fill="#FF9CC9"/><rect x="84" y="60" width="28" height="28" rx="10" fill="#FFD43A"/><rect x="136" y="94" width="28" height="28" rx="10" fill="#8BE8C4"/><path d="M26 112c10-12 28-12 38 0l12-9v20l-12-9c-10 12-28 12-38-2z" fill="#FF9C6B"/></svg>',
  estate: city.replace('class="e-city"', 'class="art"').replace("xMidYMax slice", "xMidYMid meet"),
  trivia: '<span class="art huge">?</span>',
  rather: '<span class="art sides"><span class="c3">A dragon the size of a cat</span><span class="c4">A cat the size of a dragon</span></span>',
  word: sq(5, [K, W, K, K, W, B, W, K, B, K, B, B, B, B, B], 38),
  links: sq(4, [...["var(--c1)", "var(--c3)", "var(--c4)", W].flatMap((c) => [c, c, c, c])], 42),
  domino: `<span class="art bones">${bone(5, 3, -8)}${bone(2, 4, 6)}</span>`,
  cross: `<svg class="art" viewBox="0 0 203 174" width="190">${letters}</svg>`,
  sketch: '<svg class="art" viewBox="0 0 190 170" width="170" style="fill:none;stroke-width:8"><path d="M46 92l2 62 92 2 1-62" stroke="#000"/><path d="M30 98L94 36l66 60" stroke="#E5484D"/><path d="M82 154v-36l26 1v36" stroke="#2F5BFF"/><circle cx="160" cy="30" r="15" stroke="#E0A800"/></svg>',
  four: `<svg class="art" viewBox="0 0 186 156" width="190" style="stroke:none">${discs}</svg>`,
};
export function art(id) { const el = raw(ART[id]); el.setAttribute("aria-hidden", "true"); return el; }
const infoOf = (id) => LIST.find((g) => g.id === id) || LIST[0], titleOf = (id) => infoOf(id).name;
let cur = null, panel = null, ui = null, seen = 0, sketchInk = [], sketchTurn = 0, sketchEnds = 0;

const b = (cls, label, onclick, extra = {}) => h("button", { type: "button", class: cls, onclick, ...extra }, label);
const who = (id) => panel.ctx.person(id);
const isMe = (id) => id === panel.ctx.me();
const nameOf = (id) => (isMe(id) ? "You" : who(id).name.split(" ")[0]);
const faces = (ids) => h("span", { class: "minis" }, ids.map((i) => h("span", { title: nameOf(i) }, avatar(who(i)))));
function say(text) { const n = panel?.el.querySelector(".gamenote"); if (n) n.textContent = text || ""; }
const act = (a) => { say(""); return panel.ctx.ask({ do: "act", a }).then(() => true, (e) => { say(e.message); return false; }); };
const begin = (game, opts) => panel.ctx.ask({ do: "start", game, opts }).catch((e) => say(e.message));
let tally = {};
function scores(map) {
  const rows = Object.entries(map).sort((x, y) => y[1] - x[1]);
  if (!rows.length) return "";
  const won = rows.filter(([id, n]) => n > (tally[id] ?? n)).map(([id]) => id), list = h("ol", { class: "scores" }, rows.map(([id, n]) => h("li", { "data-who": id }, avatar(who(id)), h("span", {}, nameOf(id)), h("strong", {}, String(n)))));
  tally = { ...map };
  if (won.length) setTimeout(() => won.forEach((id) => { const li = list.querySelector(`[data-who="${id}"]`); move.bump(li?.querySelector("strong"), 2); move.bump(li?.querySelector(".av"), 1.3); }));
  return list;
}

const going = () => cur?.id === "estate" ? !!cur.view.e && !cur.view.e.won : cur?.id === "dive" && ["ask", "shown"].includes(cur.view.screen);
export const isBig = () => cur?.id === "estate" || cur?.id === "dive";
// A long game ends for everyone, so check before closing one half way.
export const mayLeave = async (sure = panel?.ctx.sure) => !going() || !sure || sure(`End ${titleOf(cur.id)}?`, "It ends for everyone in the call, and it can't be picked up again.", "End game");
export const turnNote = (id) => (cur?.id === "estate" && cur.view.waiting === id ? "Your turn in Landlords" : "");

export function gamePanel(el, ctx) { ui?.stop?.(); panel = { el, ctx }; ui = null; draw(); }
export function closeGame() { ui?.stop?.(); cur = null; ui = null; panel = null; seen = 0; }
// Returns true when somebody just started a new game.
export function onGame(game) {
  const fresh = !!game && game.n !== seen;
  if (fresh) { ui?.stop?.(); ui = null; seen = game.n; sketchTurn = 0; }
  cur = game;
  if (game?.id === "sketch") {
    if (game.view.ink) sketchInk = game.view.ink;
    else if (game.view.turn !== sketchTurn) sketchInk = [];
    sketchTurn = game.view.turn;
    sketchEnds = Date.now() + game.view.left;
  }
  if (!game) { ui?.stop?.(); ui = null; }
  if (panel?.el.isConnected && !panel.el.hidden) draw();
  return fresh;
}
export function onGameInk(ink) {
  if (ink.clear) sketchInk = []; else sketchInk.push(ink);
  ui?.ink?.();
}
export function gameKey(e, open) {
  if (!open || !cur || !ui?.key) return false;
  if (e.key === "Tab" || e.key === "Escape") return false;
  return ui.key(e) !== false;
}

function head(title, ...buttons) {
  return h("header", { class: "dockhead" }, h("h2", {}, title), ...buttons, h("button", { type: "button", class: "sq", "aria-label": "Hide panel", onclick: () => panel.ctx.close() }, icon("x")));
}
function draw() {
  panel.el.className = "scroll tile" + (cur ? (isBig() ? " play night" : " play " + infoOf(cur.id).color) : "");
  panel.ctx.size?.();
  if (!cur) {
    panel.el.replaceChildren(head("Games"), h("p", { class: "fine" }, "One game at a time for the whole call. Start one and the others can join in from Games."),
      h("div", { class: "gamelist" }, LIST.map(({ id, name, about, min, color }) => h("button", { type: "button", class: "gamecard " + color, disabled: min > 1 && panel.ctx.alone(), onclick: () => begin(id) },
        h("span", {}, h("strong", {}, name), h("small", {}, min > 1 && panel.ctx.alone() ? "Needs at least two people." : about))))),
      h("p", { class: "gamenote", role: "status" }));
    return;
  }
  if (!ui) {
    ui = MAKE[cur.id]();
    panel.el.replaceChildren(head(titleOf(cur.id)), h("div", { class: "game g-" + cur.id }, ui.root), h("p", { class: "gamenote", role: "status" }),
      h("div", { class: "row gamefoot" }, isBig() ? "" : b("ghost", "New game", () => begin(cur.id, ui.opts?.())), b("ghost", "All games", async () => { if (await mayLeave()) panel?.ctx.ask({ do: "end" }).catch((e) => say(e.message)); })));
  }
  const first = !ui.drawn;
  ui.drawn = true;
  ui.update(cur.view);
  if (first) { move.slide(panel.el.querySelector(".game"), { y: 40, scale: 0.95 }, { time: 0.55, ease: "back.out(1.3)" }); move.slide(panel.el.querySelectorAll(".gamefoot > *"), { y: 20 }, { each: 0.06, delay: 0.2 }); }
}

/* ---------- trivia and would you rather ---------- */
// A new question slides in; once it's shown, the right answer jumps.
function asked(root, v, key) {
  const now = v.at + (v.shown ? "s" : ""), opts = root.querySelectorAll(".option");
  if (now === key) return key;
  if (!v.shown) { move.slide(root.querySelector(".question"), { y: 24 }); move.slide(opts, { x: 50, scale: 0.94 }, { each: 0.07, delay: 0.08, ease: "back.out(1.5)" }); }
  else { const right = root.querySelector(".option.right"); move.bump(right || opts, 1.09); move.shake(root.querySelector(".option.wrong")); move.pop(root.querySelectorAll(".option .av"), { each: 0.06 }); move.slide(root.querySelector(".wide"), { y: 24 }, { delay: 0.15, ease: "back.out(1.7)" }); if (right?.classList.contains("mine")) move.confetti(right, 36); }
  return now;
}
function ends(v, first, root) { if (!first) return; move.slide(root.querySelectorAll(".scores li"), { x: -40 }, { each: 0.09, ease: "back.out(1.6)" }); if (Object.keys(v.scores).length) move.confetti(root); }
function choices(v, options, rightOne) {
  return h("div", { class: "options" }, options.map((o, i) => {
    const pickers = v.picked ? Object.keys(v.picked).filter((p) => v.picked[p] === i) : [];
    const cls = ["option", v.mine === i && "mine", v.shown && rightOne === i && "right", v.shown && rightOne != null && v.mine === i && rightOne !== i && "wrong"].filter(Boolean).join(" ");
    return h("button", { type: "button", class: cls, disabled: v.shown, "aria-pressed": String(v.mine === i), onclick: () => act({ do: "pick", i }) }, h("span", {}, o), pickers.length ? faces(pickers) : "");
  }));
}
const waiting = (v) => v.shown ? "" : h("div", { class: "row wait" }, v.answered.length ? [faces(v.answered), h("small", {}, v.answered.length === 1 ? "has answered" : "have answered")] : h("small", {}, "Nobody has answered yet"), v.answered.length ? b("ghost push", "Show answer", () => act({ do: "show" })) : "");

const big = () => ({ act, say, who: (id) => who(id ?? panel.ctx.me()), isMe, name: nameOf, popup: panel.ctx.popup, closePopup: panel.ctx.closePopup, sure: panel.ctx.sure });
const MAKE = {
  dive: () => dive(big()),
  estate: () => estate(big()),
  trivia() {
    const root = h("div");
    let topic = "Mixed", key = "";
    return { root, opts: () => ({ topic }), update(v) {
      topic = v.topic;
      const chips = h("div", { class: "chips", role: "group", "aria-label": "Topic" }, v.topics.map((t) => b("chip" + (t === v.topic ? " sel" : ""), t, () => begin("trivia", { topic: t }), { "aria-pressed": String(t === v.topic) })));
      if (v.over) return void (root.replaceChildren(h("h3", {}, "Final scores"), scores(v.scores) || h("p", {}, "Nobody scored this time."), h("h3", {}, "Play again with"), chips), ends(v, key !== "over" && (key = "over"), root));
      root.replaceChildren(...(v.at === 0 && !v.shown && !v.answered.length ? [chips] : []),
        h("p", { class: "fine" }, `Question ${v.at + 1} of ${v.of}`), h("p", { class: "question" }, v.q), choices(v, v.options, v.right), waiting(v),
        ...(v.shown ? [b("primary wide", v.at + 1 === v.of ? "See final scores" : "Next question", () => act({ do: "next", at: v.at }))] : []), scores(v.scores));
      key = asked(root, v, key);
    } };
  },
  rather() {
    const root = h("div");
    let key = "";
    return { root, update(v) {
      root.replaceChildren(h("p", { class: "question" }, "Would you rather"), choices(v, v.options, null), waiting(v), ...(v.shown ? [b("primary wide", "Next one", () => act({ do: "next", at: v.at }))] : []));
      key = asked(root, v, key);
    } };
  },

  /* ---------- five letters ---------- */
  word() {
    let typed = "", v = null, busy = false, flipping = null;
    const grid = h("div", { class: "wgrid", role: "img" }), keys = h("div", { class: "wkeys" }), others = h("div", { class: "wothers" }), end = h("p", { class: "result" });
    const M = ["no", "near", "yes"], key = h("p", { class: "fine legend" }, h("i", { class: "yes" }), "right spot ", h("i", { class: "near" }), "wrong spot ", h("i", { class: "no" }), "not in the word");
    const enter = async () => { if (busy || v.done) return; if (typed.length < 5) return say("Enter a five-letter word."); busy = true; const w = typed; if (await act({ do: "guess", w })) { typed = ""; if (!flipping) paintIt(); } else move.shake([...grid.children].slice(v.rows.length * 5, v.rows.length * 5 + 5)); busy = false; };
    const press = (k) => { if (!v || v.done) return; say(""); if (k === "Enter") return enter(); if (k === "Backspace") typed = typed.slice(0, -1); else if (/^[a-z]$/i.test(k) && typed.length < 5) typed += k.toLowerCase(); if (flipping) [...typed.padEnd(5)].forEach((c, i) => { const x = grid.children[v.rows.length * 5 + i]; if (x) { x.textContent = c.trim(); x.className = c.trim() ? "typing" : ""; } }); else paintIt(); if (/^[a-z]$/i.test(k)) move.bump(grid.children[v.rows.length * 5 + typed.length - 1], 1.25); };
    function paintIt() {
      const rows = [...v.rows.map((r) => [...r.w].map((c, i) => [c, M[r.m[i]]]))];
      if (!v.done && rows.length < 6) rows.push([...typed.padEnd(5)].map((c) => [c.trim(), c.trim() ? "typing" : ""]));
      while (rows.length < 6) rows.push(Array(5).fill(["", ""]));
      grid.setAttribute("aria-label", v.rows.map((r) => r.w + ": " + r.m.map((x) => ["not in word", "wrong place", "right"][x]).join(", ")).join(". ") || "No guesses yet");
      grid.replaceChildren(...rows.flat().map(([c, s]) => h("span", { class: s }, c)));
      const best = {};
      for (const r of v.rows) [...r.w].forEach((c, i) => (best[c] = Math.max(best[c] ?? -1, r.m[i])));
      keys.replaceChildren(...["qwertyuiop", "asdfghjkl", "+zxcvbnm-"].map((l) => h("div", {}, [...l].map((c) => c === "+" ? b("big", "Enter", () => press("Enter")) : c === "-" ? b("big", "⌫", () => press("Backspace"), { "aria-label": "Delete" }) : b(best[c] != null ? M[best[c]] : "", c, () => press(c))))));
    }
    // Turn the new row over one letter at a time, showing its colours as it goes.
    function reveal(row) {
      if (move.calm() || document.hidden) return;
      const el = [...grid.children].slice(row * 5, row * 5 + 5), cls = el.map((x) => x.className), marks = [...keys.querySelectorAll("button")].map((x) => [x, x.className]);
      el.forEach((x) => (x.className = "typing")); marks.forEach(([x]) => x.classList.remove("yes", "near", "no"));
      const tl = (flipping = move.g.timeline({ onComplete: () => { flipping = null; marks.forEach(([x, c]) => (x.className = c)); if (v.done) { if (v.won) { move.wave(el); move.confetti(grid); } move.slide(end, { y: 14 }); } } }));
      el.forEach((x, i) => tl.to(x, { rotationX: 90, duration: 0.17, ease: "power2.in" }, i * 0.17).add(() => (x.className = cls[i])).to(x, { rotationX: 0, duration: 0.3, ease: "back.out(2)", clearProps: "transform" }));
    }
    return { root: h("div", {}, grid, key, end, keys, others), stop: () => flipping?.kill(), update(nv) {
      const more = v && nv.rows.length === v.rows.length + 1; if (more) typed = ""; const friends = v && v.others.flatMap((o) => o.rows).length;
      if (flipping && !more) { flipping.progress(1); flipping = null; }
      v = nv; paintIt(); if (more) reveal(v.rows.length - 1); if (v.others.flatMap((o) => o.rows).length > friends) setTimeout(() => move.bump(others.children, 1.08));
      keys.hidden = v.done;
      end.replaceChildren(...(v.done ? [v.won ? "You got it in " + v.rows.length + ". " : "The word was ", h("strong", {}, v.word.toUpperCase()), v.all ? "" : ". Waiting for the others."] : []));
      others.replaceChildren(...v.others.map((o) => h("div", {}, h("small", {}, nameOf(o.id) + (o.done ? " (done)" : "")), h("div", { class: "wmini" }, o.rows.flat().map((m) => h("i", { class: M[m] }))))));
    }, key(e) { if (e.key === "Enter" && e.target.closest("button")) return false; if (e.key.length > 1 && !["Enter", "Backspace"].includes(e.key)) return false; e.preventDefault(); press(e.key); } };
  },

  /* ---------- link up ---------- */
  links() {
    let chosen = new Set(), v = null;
    const root = h("div");
    const spots = () => [...root.querySelectorAll(".tileword")].map((el) => [el.textContent, el]);
    function paintIt(tapped) {
      const go = b("primary", "Submit", async () => { if (await act({ do: "guess", w: [...chosen] })) chosen.clear(); paintIt(); }, { disabled: chosen.size !== 4 });
      root.replaceChildren(
        ...v.solved.map((g) => h("div", { class: "group t" + g.i }, h("strong", {}, g.name), h("span", {}, g.words.join(", ")), g.by ? h("small", {}, "Found by " + nameOf(g.by).replace("You", "you")) : "")),
        h("div", { class: "tiles" }, v.words.map((w) => b("tileword" + (chosen.has(w) ? " sel" : "") + (w.length > 8 ? " long" : ""), w, () => { if (chosen.has(w)) chosen.delete(w); else if (chosen.size < 4) chosen.add(w); paintIt(w); }, { "aria-pressed": String(chosen.has(w)) }))),
        v.won ? h("p", { class: "result" }, "Solved! Nice teamwork.") : v.lost ? h("p", { class: "result" }, "Out of tries. Those were the groups.") :
          h("div", {}, h("p", { class: "fine" }, (v.note ? v.note + ". " : "") + `${v.left} ${v.left === 1 ? "mistake" : "mistakes"} left for the team`), h("div", { class: "row" }, b("ghost", "Shuffle", () => act({ do: "mix" })), b("ghost", "Clear", () => { chosen.clear(); paintIt(); }), go)));
      if (tapped) move.bump(spots().find(([w]) => w === tapped)?.[1], 0.86);
    }
    return { root, update(nv) {
      const old = v, tried = [...chosen]; v = nv; chosen = new Set([...chosen].filter((w) => v.words.includes(w)));
      if (!old) { paintIt(); return move.pop(spots().map(([, el]) => el), { from: 0.5, each: 0.025 }); }
      move.flip(spots, () => paintIt(), { flat: true });
      if (v.solved.length > old.solved.length) { move.slide([...root.querySelectorAll(".group")].slice(old.solved.length), { y: 60, scale: 0.7 }, { each: 0.12, ease: "back.out(1.6)", time: 0.6 }); if (v.won) { move.confetti(root); move.wave(root.querySelectorAll(".group"), { each: 0.1, delay: 0.4 }); } }
      else if (v.left < old.left) move.shake(spots().filter(([w]) => !tried.length || tried.includes(w)).map(([, el]) => el));
    } };
  },

  /* ---------- domino fit ---------- */
  domino() {
    const D = [[0, 1], [1, 0], [0, -1], [-1, 0]], SPOTS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
    let v = null, sel = null, d = 0, shape = new Set();
    const board = h("div", { class: "board" }), tray = h("div", { class: "tray" }), foot = h("div"), levels = h("div", { class: "chips", role: "group", "aria-label": "Level" });
    const half = (n) => h("span", { class: "half" }, Array.from({ length: 9 }, (_, i) => h("i", { class: SPOTS[n].includes(i) ? "on" : "" })));
    const label = ([k, n]) => ({ any: "", sum: String(n), same: "=", diff: "≠", more: ">" + n, less: "<" + n })[k];
    const tell = ([k, n]) => ({ any: "Anything", sum: `Adds up to ${n}`, same: "All the same number", diff: "All different numbers", more: `More than ${n}`, less: `Less than ${n}` })[k];
    const cellsOf = (q) => [q[0] * v.cols + q[1], (q[0] + D[q[2]][0]) * v.cols + q[1] + D[q[2]][1]];
    // Where the chosen domino would go if you tapped this square.
    function fit(cell) {
      const taken = new Set(Object.entries(v.put).filter(([i]) => +i !== sel).flatMap(([, q]) => cellsOf(q)));
      for (let t = 0; t < 4; t++) {
        const k = (d + t) % 4, r = Math.floor(cell / v.cols), c = cell % v.cols, r2 = r + D[k][0], c2 = c + D[k][1];
        if (r2 < 0 || c2 < 0 || r2 >= v.rows || c2 >= v.cols) continue;
        const q = [r, c, k];
        if (cellsOf(q).every((x) => shape.has(x) && !taken.has(x))) return q;
      }
      return null;
    }
    const put = (q, i, ghost) => {
      const [r, c, k] = q, [dr, dc] = D[k], el = h(ghost ? "div" : "button", { class: "domino d" + k + (ghost ? " ghost" : ""), ...(ghost ? {} : { type: "button", "aria-label": `Take back ${v.tiles[i].join(" and ")}`, onclick: () => { sel = i; d = k; act({ do: "take", i }); } }),
        style: `grid-row:${Math.min(r, r + dr) + 1}/span ${dr ? 2 : 1};grid-column:${Math.min(c, c + dc) + 1}/span ${dc ? 2 : 1}` }, half(v.tiles[i][0]), half(v.tiles[i][1]));
      return el;
    };
    const turn = () => { d = (d + 1) % 4; paintTray(); const s = tray.querySelector(".sel"); if (s && !move.calm()) move.g.fromTo(s, { rotation: -90 }, { rotation: 0, duration: 0.35, ease: "back.out(1.8)", clearProps: "transform" }); };
    function paintTray() {
      const left = v.tiles.map((_, i) => i).filter((i) => !v.put[i]);
      tray.replaceChildren(...left.map((i) => h("button", { type: "button", class: "domino d" + (sel === i ? d : 0) + (sel === i ? " sel" : ""), "aria-label": `Domino ${v.tiles[i].join(" and ")}`, "aria-pressed": String(sel === i), onclick: () => { if (sel === i) turn(); else { sel = i; paintTray(); } } }, half(v.tiles[i][0]), half(v.tiles[i][1]))));
    }
    return { root: h("div", {}, levels, board, tray, foot), opts: () => ({ level: v?.level }), update(nv) {
      const old = v; v = nv; shape = new Set(v.areas.flatMap((a) => a.cells));
      if (sel != null && v.put[sel]) sel = null;
      levels.replaceChildren(...["Easy", "Medium", "Hard"].map((l) => b("chip" + (l === v.level ? " sel" : ""), l, () => begin("domino", { level: l }), { "aria-pressed": String(l === v.level) })));
      const rs = [...shape].map((x) => Math.floor(x / v.cols)), cs = [...shape].map((x) => x % v.cols);
      board.style.cssText = `--rows:${v.rows};--cols:${v.cols};margin-top:calc(var(--cell) * ${-Math.min(...rs)});margin-bottom:calc(var(--cell) * ${Math.max(...rs) + 1 - v.rows} + 20px);left:calc(var(--cell) * ${(v.cols - 1 - Math.min(...cs) - Math.max(...cs)) / 2})`;
      const kids = [];
      v.areas.forEach((a, n) => {
        const first = Math.min(...a.cells);
        for (const x of a.cells) {
          const r = Math.floor(x / v.cols), c = x % v.cols, same = (y, z) => z >= 0 && z < v.cols && a.cells.includes(y * v.cols + z);
          const el = h("button", { type: "button", class: `cell a${n % 6}${a.rule[0] === "any" ? " any" : ""}`, title: tell(a.rule), "aria-label": `Row ${r + 1}, column ${c + 1}. ${tell(a.rule)}`,
            style: `grid-row:${r + 1};grid-column:${c + 1};border-width:${same(r - 1, c) ? 0 : 2}px ${same(r, c + 1) ? 0 : 2}px ${same(r + 1, c) ? 0 : 2}px ${same(r, c - 1) ? 0 : 2}px`,
            onclick: () => { if (sel == null) return say("Pick a domino below first."); const q = fit(x); q ? act({ do: "put", i: sel, r: q[0], c: q[1], d: q[2] }) : say("That doesn't fit there."); },
            onpointerenter: (e) => { board.querySelector(".ghost")?.remove(); if (sel == null || e.pointerType !== "mouse") return; const q = fit(x); if (q) board.append(put(q, sel, true)); } });
          kids.push(el);
          if (x === first && a.rule[0] !== "any") kids.push(h("span", { class: "rule " + a.state, style: `grid-row:${r + 1};grid-column:${c + 1}` }, label(a.rule)));
        }
      });
      board.onpointerleave = () => board.querySelector(".ghost")?.remove();
      const good = board.querySelectorAll(".rule.good").length, laid = Object.entries(v.put).map(([i, q]) => [i, put(q, +i)]);
      board.replaceChildren(...kids, ...laid.map(([, el]) => el));
      paintTray();
      if (!old || old.level !== v.level) { move.pop(board.querySelectorAll(".cell"), { from: 0.3, each: 0.02, time: 0.4 }); move.pop(tray.children, { each: 0.05, delay: 0.2 }); }
      else { const set = laid.filter(([i]) => String(old.put[i]) !== String(v.put[i])).map(([, el]) => el); move.slide(set, { y: -46, scale: 1.3 }, { time: 0.42, ease: "bounce.out" }); if (board.querySelectorAll(".rule.good").length > good) move.bump(board.querySelectorAll(".rule.good"), 1.5); if (v.won && !old.won) { move.wave(laid.map(([, el]) => el), { delay: 0.3 }); move.confetti(board); } }
      foot.replaceChildren(v.won ? h("p", { class: "result" }, v.hints ? `Solved with ${v.hints} ${v.hints === 1 ? "hint" : "hints"}.` : "Solved without hints!") :
        h("div", {}, h("p", { class: "fine" }, "Tap a domino, then a square. Tap it again or press R to turn it. = means all the same, ≠ means all different, and a number is the total."), h("div", { class: "row" }, b("ghost", "Turn", turn, { disabled: false }), b("ghost", "Hint", () => act({ do: "hint" })), b("ghost", "Start over", () => act({ do: "clear" })))));
    }, key(e) { if (e.key.toLowerCase() !== "r") return false; turn(); } };
  },

  /* ---------- crossword ---------- */
  cross() {
    let v = null, at = null, down = 0, cells = new Map(), made = false, saving = new Map();
    const grid = h("div", { class: "xgrid" }), clue = h("p", { class: "xclue" }), lists = h("div", { class: "xlists" }), foot = h("div");
    const input = h("input", { class: "xinput", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", "aria-label": "Letter" });
    const cellsOf = (w) => Array.from({ length: w.len }, (_, i) => (w.r + (w.d ? i : 0)) * v.cols + w.c + (w.d ? 0 : i));
    const wordAt = (x, d) => v.words.find((w) => w.d === d && cellsOf(w).includes(x));
    const now = () => wordAt(at, down) || wordAt(at, 1 - down);
    const go = (x, d = down) => { at = x; down = wordAt(x, d) ? d : 1 - d; mark(); input.focus({ preventScroll: true }); };
    const step = (n) => { const l = cellsOf(now()), i = l.indexOf(at) + n; if (l[i] != null) { at = l[i]; mark(); } };
    // Keep showing what was just typed until the server has it.
    const save = (cell, ch) => { saving.set(cell, ch); act({ do: "type", cell, ch }).then(() => saving.get(cell) === ch && saving.delete(cell)); };
    const type = (ch) => { const x = at; v.in[x] = ch; cells.get(x).lastChild.textContent = ch; move.bump(cells.get(x).lastChild, 1.9); save(x, ch); step(1); };
    const rub = () => { if (!v.in[at]) step(-1); delete v.in[at]; cells.get(at).lastChild.textContent = ""; save(at, ""); };
    input.oninput = () => { const ch = input.value.slice(-1).toUpperCase(); input.value = ""; if (/[A-Z]/.test(ch)) type(ch); };
    const key = (e) => {
      if (v.won) return false;
      const k = e.key, move = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[k];
      if (move) { let r = Math.floor(at / v.cols), c = at % v.cols; do { r += move[0]; c += move[1]; } while (r >= 0 && c >= 0 && r < v.rows && c < v.cols && !cells.has(r * v.cols + c)); if (r >= 0 && c >= 0 && r < v.rows && c < v.cols) go(r * v.cols + c, move[0] ? 1 : 0); }
      else if (k === "Backspace") rub();
      else if (k === " ") go(at, 1 - down);
      else if (/^[a-z]$/i.test(k)) type(k.toUpperCase());
      else return false;
      e.preventDefault();
    };
    input.onkeydown = (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === "Tab") { const w = v.words, i = w.indexOf(now()) + (e.shiftKey ? -1 : 1); if (w[i]) { e.preventDefault(); go(cellsOf(w[i])[0], w[i].d); } return; } key(e); e.stopPropagation(); };
    function mark() {
      const w = now(), l = new Set(cellsOf(w));
      cells.forEach((el, x) => { el.classList.toggle("word", l.has(x)); el.classList.toggle("at", x === at); });
      clue.replaceChildren(h("strong", {}, `${w.n} ${w.d ? "down" : "across"} `), `${w.clue} (${w.len})`);
      lists.querySelectorAll("button").forEach((el, i) => el.classList.toggle("sel", v.words[i] === w || (v.words[i].n === w.n && v.words[i].d === w.d)));
      input.setAttribute("aria-label", `${w.n} ${w.d ? "down" : "across"}, ${w.clue}, letter ${cellsOf(w).indexOf(at) + 1} of ${w.len}`);
    }
    return { root: h("div", {}, h("div", { class: "xwrap" }, grid, input), clue, foot, lists), update(nv) {
      const old = v, fresh = !made; v = nv;
      saving.forEach((ch, x) => { if (ch) v.in[x] = ch; else delete v.in[x]; });
      if (!made) {
        made = true;
        grid.style.cssText = `--cols:${v.cols}`;
        for (const x of v.cells) {
          const r = Math.floor(x / v.cols), c = x % v.cols, n = v.words.find((w) => w.r === r && w.c === c)?.n;
          const el = h("button", { type: "button", tabindex: "-1", class: "xcell", "aria-label": `Row ${r + 1}, column ${c + 1}`, style: `grid-row:${r + 1};grid-column:${c + 1}`, onclick: () => go(x, x === at ? 1 - down : down) }, h("small", {}, n || ""), h("b", {}));
          cells.set(x, el); grid.append(el);
        }
        const col = (d, t) => h("div", {}, h("h3", {}, t), v.words.filter((w) => w.d === d).map((w) => b("text", [h("strong", {}, w.n + " "), w.clue], () => go(cellsOf(w)[0], d))));
        lists.append(col(0, "Across"), col(1, "Down"));
        at = cellsOf(v.words[0])[0]; down = v.words[0].d;
      }
      cells.forEach((el, x) => { el.lastChild.textContent = v.in[x] || ""; el.classList.toggle("bad", v.bad.includes(x)); el.classList.toggle("help", v.help.includes(x)); });
      if (fresh) move.pop([...cells.values()], { from: 0, each: 0.012, time: 0.35 });
      else { if (v.bad.length && String(old.bad) !== String(v.bad)) move.shake(v.bad.map((x) => cells.get(x))); move.bump(v.help.filter((x) => !old.help.includes(x)).map((x) => cells.get(x)), 1.4); if (v.won && !old.won) { move.wave([...cells.values()], { each: 0.02, up: -8 }); move.confetti(grid); } }
      mark();
      foot.replaceChildren(v.won ? h("p", { class: "result" }, "Finished! Every word is right.") : h("div", { class: "row" }, b("ghost", "Check", async () => { if (await act({ do: "check" })) setTimeout(() => say(cur?.view.bad?.length ? `${cur.view.bad.length} wrong so far` : "No mistakes so far"), 60); }), b("ghost", "Reveal letter", () => act({ do: "reveal", cell: at }))));
    }, key: (e) => (key(e) === false ? /^[a-z]$/i.test(e.key) : (input.focus({ preventScroll: true }), true)) };
  },

  /* ---------- sketch and guess ---------- */
  sketch() {
    const SK = ["#1b2a22", "#d83a3a", "#2b6fd6", "#2f9a55", "#e39a1c", "#f6f8f5"], NAMES = ["Black", "Red", "Blue", "Green", "Orange", "Eraser"], SIZE = [0.008, 0.02, 0.07];
    let v = null, c = 0, w = 0, id = null, queue = [], timer = null;
    const canvas = h("canvas", { class: "paper", width: 800, height: 600 }), g = canvas.getContext("2d"), top = h("div", { class: "row sktop" }), clock = h("strong", { class: "clock" }), tools = h("div", { class: "row sktools" }), log = h("div", { class: "sklog", "aria-live": "polite" }), tail = h("div");
    const guess = h("input", { placeholder: "Type your guess", "aria-label": "Your guess", maxlength: "40", autocomplete: "off" });
    const form = h("form", { class: "addrow", onsubmit: (e) => { e.preventDefault(); if (guess.value.trim()) act({ do: "guess", w: guess.value }); guess.value = ""; } }, guess, h("button", { class: "primary" }, "Guess"));
    const redraw = () => { g.fillStyle = SK[5]; g.fillRect(0, 0, 800, 600); const join = new Map(); for (const s of sketchInk) { const k = s.id; if (!join.has(k)) join.set(k, { ...s, pts: [] }); join.get(k).pts.push(...s.pts); } for (const s of join.values()) { g.lineCap = g.lineJoin = "round"; g.strokeStyle = SK[s.c]; g.lineWidth = SIZE[s.c === 5 ? 2 : s.w] * 800; g.beginPath(); g.moveTo(s.pts[0] * 800, s.pts[1] * 600); if (s.pts.length === 2) g.lineTo(s.pts[0] * 800 + 0.1, s.pts[1] * 600); for (let i = 2; i < s.pts.length; i += 2) g.lineTo(s.pts[i] * 800, s.pts[i + 1] * 600); g.stroke(); } };
    const spot = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height].map((n) => Math.round(Math.min(1, Math.max(0, n)) * 1e4) / 1e4); };
    const flush = () => { timer = null; if (queue.length) act({ do: "ink", ink: { id, c, w, pts: queue } }); queue = []; };
    const add = (p) => { queue.push(...p); sketchInk.push({ id, c, w, pts: p }); redraw(); };
    const can = () => v && isMe(v.drawer) && !v.shown;
    canvas.onpointerdown = (e) => { if (!can()) return; e.preventDefault(); canvas.setPointerCapture(e.pointerId); id = Math.random().toString(36).slice(2, 9); add(spot(e)); flush(); };
    canvas.onpointermove = (e) => { if (!id || !can()) return; add(spot(e)); timer ||= setTimeout(flush, 70); };
    canvas.onpointerup = canvas.onpointercancel = () => { clearTimeout(timer); flush(); id = null; };
    const tick = setInterval(() => { if (v && !v.shown) clock.textContent = Math.max(0, Math.ceil((sketchEnds - Date.now()) / 1000)) + " s"; }, 250);
    const paintTools = () => tools.replaceChildren(...SK.map((col, i) => h("button", { type: "button", class: "swatch" + (c === i ? " sel" : ""), style: `--c:${col}`, title: NAMES[i], "aria-label": NAMES[i], "aria-pressed": String(c === i), onclick: () => { c = i; paintTools(); } }, i === 5 ? "✕" : "")),
      b("ghost", w ? "Thick" : "Thin", () => { w = 1 - w; paintTools(); }), b("ghost", "Clear", () => { sketchInk = []; redraw(); act({ do: "ink", ink: { clear: 1 } }); }));
    return { root: h("div", {}, top, canvas, tools, form, tail, log), ink: redraw, stop: () => clearInterval(tick), update(nv) {
      const old = v; v = nv;
      const mine = isMe(v.drawer), got = v.got.includes(panel.ctx.me());
      top.replaceChildren(h("span", { class: "grow" }, v.shown ? ["The word was ", h("strong", {}, v.word)] : mine ? ["Draw ", h("strong", {}, v.word)] : got ? ["You got it: ", h("strong", {}, v.word)] : [`${nameOf(v.drawer)} is drawing `, h("span", { class: "blanks", "aria-label": `${v.blanks.replace(/ /g, "").length} letters` }, v.blanks)]), v.shown ? "" : clock);
      tools.hidden = !mine || v.shown; form.hidden = mine || v.shown || got;
      canvas.classList.toggle("live", can());
      paintTools(); redraw();
      tail.replaceChildren(v.shown ? b("primary wide", "Next drawing", () => act({ do: "next", turn: v.turn })) : mine ? b("ghost", "Skip this word", () => act({ do: "skip" })) : "", scores(v.scores));
      log.replaceChildren(...v.log.slice(-8).reverse().map((l) => h("p", { class: l.ok ? "ok" : "" }, h("strong", {}, nameOf(l.by) + " "), l.ok ? "guessed it" : l.w)));
      if (!old || old.turn !== v.turn) { move.slide(top, { y: -20 }); move.slide(canvas, { scale: 0.92 }, { ease: "back.out(1.5)" }); }
      else { if (v.log.length !== old.log.length) move.slide(log.firstChild, { x: -24 }, { time: 0.35 }); if (got && !old.got.includes(panel.ctx.me())) move.confetti(canvas, 45); if (v.shown && !old.shown) move.bump(top, 1.08); }
    } };
  },

  /* ---------- four in a row ---------- */
  four() {
    const root = h("div");
    let old = null;
    return { root, update(v) {
      const mySeat = v.seats.indexOf(panel.ctx.me()), over = v.line || v.full, empty = v.seats.some((s) => !s);
      const text = v.line ? (v.seats[v.turn] ? `${nameOf(v.seats[v.turn])} ${isMe(v.seats[v.turn]) ? "win" : "wins"}!` : "Round over") : v.full ? "It's a draw." : empty ? "Waiting for a second player." : mySeat === v.turn ? "Your turn" : `${nameOf(v.seats[v.turn])} to play`;
      root.replaceChildren(h("div", { class: "seats" }, v.seats.map((s, i) => h("div", { class: "seat p" + i + (!over && v.turn === i ? " turn" : "") }, h("i", { class: "disc p" + i }), h("span", {}, s ? nameOf(s) : "Empty seat"), h("strong", {}, String(v.wins[i]))))),
        h("p", { class: "result", role: "status" }, text),
        h("div", { class: "fgrid" }, Array.from({ length: 7 }, (_, c) => h("button", { type: "button", class: "col", "aria-label": `Drop in column ${c + 1}`, disabled: !!over || mySeat !== v.turn || empty, onclick: () => act({ do: "drop", c }) },
          Array.from({ length: 6 }, (_, r) => { const x = r * 7 + c, d = v.grid[x]; return h("i", { class: "disc" + (d === null ? "" : " p" + d) + (v.line?.includes(x) ? " win" : "") + (v.last === x ? " last" : "") }); })))),
        h("div", { class: "row" }, over ? b("primary", "Play again", () => act({ do: "again" })) : "", empty && mySeat < 0 ? b("primary", "Take the seat", () => act({ do: "sit" })) : ""));
      const last = root.querySelector(".disc.last"), full = (s) => s.grid.filter((d) => d !== null).length;
      if (!old) move.pop(root.querySelectorAll(".fgrid .disc"), { from: 0, each: 0.012, time: 0.35 });
      else if (last && full(v) > full(old)) { move.drop(last, -(last.offsetTop + last.offsetHeight), { time: 0.35 + Math.floor(v.last / 7) * 0.07 }); if (v.line && !old.line) { move.wave(root.querySelectorAll(".win"), { delay: 0.7, each: 0.1, up: -12 }); setTimeout(() => move.confetti(root.querySelector(".fgrid")), move.calm() ? 0 : 700); } }
      if (!old || old.turn !== v.turn) move.bump(root.querySelector(".seat.turn"), 1.07);
      old = v;
    } };
  },
};
