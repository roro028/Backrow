// The rules. Each game keeps its secrets here and sends every player only
// what they may see. A game is { min, start, act, view } plus optional
// "settle", which runs after every move and whenever someone joins or leaves.
const fs = require("fs");
const path = require("path");
const C = require("./content");
const Dive = require("./dive");
const Estate = require("../public/estate");

const VALID = new Set([...fs.readFileSync(path.join(__dirname, "words5.txt"), "utf8").split("\n"), ...C.answers]);
const rnd = (n) => Math.floor(Math.random() * n);
const pick = (a) => a[rnd(a.length)];
const mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const int = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : null);
class Nope extends Error {}
const need = (ok, text) => { if (!ok) throw new Nope(text); };
const allIn = (s, map) => s.players.length > 0 && s.players.every((p) => p in map);

const trivia = {
  min: 1,
  start(s, { topic } = {}) {
    s.topic = Object.hasOwn(C.trivia, topic || "") ? topic : "Mixed";
    const pool = s.topic === "Mixed" ? Object.values(C.trivia).flat() : C.trivia[s.topic];
    s.list = mix(pool).slice(0, 10).map(([q, ...a]) => { const o = mix([0, 1, 2, 3]); return { q, options: o.map((i) => a[i]), right: o.indexOf(0) }; });
    s.at = 0; s.picked = {}; s.shown = false; s.scores = {}; s.over = false;
  },
  reveal(s) {
    if (s.shown || s.over) return;
    s.shown = true;
    for (const [p, i] of Object.entries(s.picked)) s.scores[p] = (s.scores[p] || 0) + (i === s.list[s.at].right ? 1 : 0);
  },
  act(s, me, a) {
    if (a.do === "pick") { const i = int(a.i, 0, 3); need(i !== null && !s.shown && !s.over, "Too late for that one."); s.picked[me] = i; }
    else if (a.do === "show") this.reveal(s);
    else if (a.do === "next" && s.shown && a.at === s.at) { if (++s.at >= s.list.length) s.over = true; s.picked = {}; s.shown = false; }
  },
  settle(s) { if (!s.over && allIn(s, s.picked)) this.reveal(s); },
  view(s, me) {
    const q = s.list[s.at];
    return { topic: s.topic, topics: ["Mixed", ...Object.keys(C.trivia)], at: s.at, of: s.list.length, over: s.over, scores: s.scores, shown: s.shown,
      answered: Object.keys(s.picked), mine: s.picked[me] ?? null, ...(q && { q: q.q, options: q.options }), ...(s.shown && { right: q.right, picked: s.picked }) };
  },
};

const rather = {
  min: 1,
  start(s) { s.list = mix(C.rather); s.at = 0; s.picked = {}; s.shown = false; },
  act(s, me, a) {
    if (a.do === "pick") { const i = int(a.i, 0, 1); need(i !== null && !s.shown, "Everyone has already chosen."); s.picked[me] = i; }
    else if (a.do === "show") s.shown = true;
    else if (a.do === "next" && s.shown && a.at === s.at) { s.at++; if (s.at % s.list.length === 0) s.list = mix(s.list); s.picked = {}; s.shown = false; }
  },
  settle(s) { if (allIn(s, s.picked)) s.shown = true; },
  view: (s, me) => ({ at: s.at, options: s.list[s.at % s.list.length], shown: s.shown, answered: Object.keys(s.picked), mine: s.picked[me] ?? null, ...(s.shown && { picked: s.picked }) }),
};

// 2 = right place, 1 = in the word, 0 = not in it
function mark(guess, word) {
  const out = [0, 0, 0, 0, 0], left = {};
  for (let i = 0; i < 5; i++) if (guess[i] === word[i]) out[i] = 2; else left[word[i]] = (left[word[i]] || 0) + 1;
  for (let i = 0; i < 5; i++) if (!out[i] && left[guess[i]] > 0) { out[i] = 1; left[guess[i]]--; }
  return out;
}
const word = {
  min: 1,
  start(s) { s.word = pick(C.answers); s.rows = {}; s.gone = {}; },
  done: (s, p) => s.gone[p] || (s.rows[p] || []).some((r) => r.w === s.word) || (s.rows[p] || []).length >= 6,
  act(s, me, a) {
    if (a.do === "give") { s.gone[me] = true; return; }
    if (a.do !== "guess") return;
    need(!this.done(s, me), "You've finished this word.");
    const w = String(a.w || "").toLowerCase();
    need(/^[a-z]{5}$/.test(w), "Enter a five-letter word.");
    need(VALID.has(w), "That's not in the word list.");
    (s.rows[me] ||= []).push({ w, m: mark(w, s.word) });
  },
  view(s, me) {
    const fin = this.done(s, me), all = s.players.every((p) => this.done(s, p));
    return { rows: s.rows[me] || [], done: fin, won: (s.rows[me] || []).some((r) => r.w === s.word), all, ...(fin && { word: s.word }),
      others: s.players.filter((p) => p !== me).map((p) => ({ id: p, rows: (s.rows[p] || []).map((r) => r.m), done: this.done(s, p) })) };
  },
};

const recent = [];
const links = {
  min: 1,
  start(s) {
    const free = C.links.map((_, i) => i).filter((i) => !recent.includes(i));
    const n = pick(free); recent.push(n); if (recent.length > 8) recent.shift();
    s.groups = C.links[n].map(([name, w]) => ({ name, words: w.split(" ").map((x) => x.replace("_", " ")) }));
    s.words = mix(s.groups.flatMap((g) => g.words)); s.solved = []; s.wrong = 0; s.tried = []; s.note = "";
  },
  act(s, me, a) {
    if (a.do === "mix") { s.words = mix(s.words); return; }
    if (a.do !== "guess") return;
    need(s.wrong < 4 && s.solved.length < 4, "This puzzle is finished.");
    const w = [...new Set(Array.isArray(a.w) ? a.w : [])].filter((x) => s.words.includes(x));
    need(w.length === 4, "Pick four words.");
    const id = [...w].sort().join();
    need(!s.tried.includes(id), "Someone already tried those four.");
    s.tried.push(id);
    const best = s.groups.map((g, i) => [g.words.filter((x) => w.includes(x)).length, i]).sort((x, y) => y[0] - x[0])[0];
    if (best[0] === 4) { s.solved.push({ i: best[1], by: me }); s.words = s.words.filter((x) => !w.includes(x)); s.note = ""; }
    else { s.wrong++; s.note = best[0] === 3 ? "One away" : "Not a group"; }
  },
  view(s) {
    const lost = s.wrong >= 4, show = [...s.solved];
    if (lost) s.groups.forEach((_, i) => { if (!show.some((x) => x.i === i)) show.push({ i, by: null }); });
    return { words: lost ? [] : s.words, left: 4 - s.wrong, note: s.note, tries: s.tried.length, won: s.solved.length === 4, lost, solved: show.map(({ i, by }) => ({ ...s.groups[i], i, by })) };
  },
};

/* Dominoes: cover every square so each coloured area follows its rule. */
const SIDE = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // right, down, left, up
const ROWS = 6, COLS = 7;
function dominoes(n) {
  for (;;) {
    const at = new Map(), places = [], k = (r, c) => r * COLS + c;
    const free = (r, c) => r >= 0 && c >= 0 && r < ROWS && c < COLS && !at.has(k(r, c));
    while (places.length < n) {
      const spots = [];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (free(r, c)) for (let d = 0; d < 2; d++) {
        const r2 = r + SIDE[d][0], c2 = c + SIDE[d][1];
        if (!free(r2, c2)) continue;
        const touch = [[r, c], [r2, c2]].reduce((t, [y, x]) => t + SIDE.filter(([a, b]) => at.has(k(y + a, x + b))).length, 0);
        if (!places.length ? r === 2 && c === 2 : touch) for (let w = 0; w < touch * touch + 1; w++) spots.push([r, c, d]);
      }
      if (!spots.length) break;
      const [r, c, d] = pick(spots), i = places.length;
      at.set(k(r, c), [i, 0]); at.set(k(r + SIDE[d][0], c + SIDE[d][1]), [i, 1]); places.push([r, c, d]);
    }
    if (places.length < n) continue;
    const all = []; for (let a = 0; a < 7; a++) for (let b = a; b < 7; b++) all.push(Math.random() < 0.5 ? [a, b] : [b, a]);
    const tiles = mix(all).slice(0, n), val = (cell) => { const [i, h] = at.get(cell); return tiles[i][h]; };
    // Cut the shape into areas, liking neighbours with equal numbers.
    const area = new Map(), areas = [];
    for (const first of mix([...at.keys()])) {
      if (area.has(first)) continue;
      const cells = [first], size = pick([1, 2, 2, 3, 3, 4]); area.set(first, areas.length);
      while (cells.length < size) {
        const next = [...new Set(cells.flatMap((x) => SIDE.map(([a, b]) => [Math.floor(x / COLS) + a, x % COLS + b]).filter(([r, c]) => r >= 0 && c >= 0 && r < ROWS && c < COLS).map(([r, c]) => k(r, c))))].filter((x) => at.has(x) && !area.has(x));
        if (!next.length) break;
        const same = next.filter((x) => val(x) === val(first)), x = pick(same.length && Math.random() < 0.8 ? same : next);
        cells.push(x); area.set(x, areas.length);
      }
      const v = cells.map(val), sum = v.reduce((a, b) => a + b, 0), kinds = new Set(v).size;
      let rule = ["sum", sum];
      if (cells.length > 1 && kinds === 1) rule = ["same"];
      else if (cells.length > 2 && kinds === cells.length && Math.random() < 0.4) rule = ["diff"];
      else if (cells.length === 1) { const x = Math.random(); rule = x < 0.35 ? ["any"] : x < 0.5 && sum > 1 ? ["more", sum - 1] : x < 0.65 && sum < 5 ? ["less", sum + 1] : rule; }
      areas.push({ cells, rule });
    }
    return { rows: ROWS, cols: COLS, tiles, areas, answer: places };
  }
}
function ruleOk([kind, n], v) {
  const sum = v.reduce((a, b) => a + b, 0);
  return kind === "any" || (kind === "sum" && sum === n) || (kind === "same" && new Set(v).size === 1) || (kind === "diff" && new Set(v).size === v.length) || (kind === "more" && sum > n) || (kind === "less" && sum < n);
}
const halves = (r, c, d) => [r * COLS + c, (r + SIDE[d][0]) * COLS + c + SIDE[d][1]];
const domino = {
  min: 1,
  start(s, { level } = {}) { s.level = ["Easy", "Medium", "Hard"].includes(level) ? level : "Easy"; s.p = dominoes({ Easy: 5, Medium: 8, Hard: 12 }[s.level]); s.put = {}; s.hints = 0; },
  act(s, me, a) {
    const i = int(a.i, 0, s.p.tiles.length - 1), shape = new Set(s.p.areas.flatMap((x) => x.cells));
    need(!this.view(s).won, "This one is solved.");
    const clear = (cells, but) => { for (const [j, q] of Object.entries(s.put)) if (+j !== but && halves(...q).some((x) => cells.includes(x))) delete s.put[j]; };
    if (a.do === "put") {
      const r = int(a.r, 0, ROWS - 1), c = int(a.c, 0, COLS - 1), d = int(a.d, 0, 3);
      need(i !== null && r !== null && c !== null && d !== null, "That doesn't fit there.");
      const r2 = r + SIDE[d][0], c2 = c + SIDE[d][1], cells = halves(r, c, d);
      need(r2 >= 0 && c2 >= 0 && r2 < ROWS && c2 < COLS && cells.every((x) => shape.has(x)), "That doesn't fit there.");
      need(!Object.entries(s.put).some(([j, q]) => +j !== i && halves(...q).some((x) => cells.includes(x))), "Another domino is in the way.");
      s.put[i] = [r, c, d];
    } else if (a.do === "take" && i !== null) delete s.put[i];
    else if (a.do === "clear") s.put = {};
    else if (a.do === "hint") {
      const todo = s.p.answer.map((_, j) => j).filter((j) => String(s.put[j]) !== String(s.p.answer[j]));
      const j = pick(todo); if (j === undefined) return;
      clear(halves(...s.p.answer[j]), j); s.put[j] = s.p.answer[j]; s.hints++;
    }
  },
  view(s) {
    const val = new Map();
    for (const [i, q] of Object.entries(s.put)) halves(...q).forEach((x, h) => val.set(x, s.p.tiles[i][h]));
    const areas = s.p.areas.map((a) => { const v = a.cells.filter((x) => val.has(x)).map((x) => val.get(x)); const full = v.length === a.cells.length; return { ...a, state: full ? (ruleOk(a.rule, v) ? "good" : "bad") : "open" }; });
    return { level: s.level, rows: s.p.rows, cols: s.p.cols, tiles: s.p.tiles, areas, put: s.put, hints: s.hints, won: areas.every((a) => a.state === "good") };
  },
};

/* Crossword: laid out fresh each time from the clue list. */
function crossword() {
  let best = null;
  for (let go = 0; go < 60; go++) {
    const N = 11, grid = new Map(), used = [], k = (r, c) => r * 40 + c, pool = mix(C.clues);
    const fits = (w, r, c, d) => {
      const [dr, dc] = d ? [1, 0] : [0, 1];
      if (r < 0 || c < 0 || r + dr * (w.length - 1) >= N || c + dc * (w.length - 1) >= N) return 0;
      if (grid.has(k(r - dr + 1, c - dc + 1)) || grid.has(k(r + dr * w.length + 1, c + dc * w.length + 1))) return 0;
      let cross = 0;
      for (let i = 0; i < w.length; i++) {
        const y = r + dr * i, x = c + dc * i, g = grid.get(k(y + 1, x + 1));
        if (g) { if (g !== w[i]) return 0; cross++; }
        else if (grid.has(k(y + 1 + dc, x + 1 + dr)) || grid.has(k(y + 1 - dc, x + 1 - dr))) return 0;
      }
      return cross;
    };
    const lay = (w, clue, r, c, d) => { [...w].forEach((ch, i) => grid.set(k(r + 1 + (d ? i : 0), c + 1 + (d ? 0 : i)), ch)); used.push({ w, clue, r, c, d }); };
    const [w0, c0] = pool.find(([w]) => w.length >= 6); lay(w0, c0, 5, Math.floor((N - w0.length) / 2), 0);
    for (const [w, clue] of pool.slice(0, 90)) {
      if (used.length >= 11) break;
      if (used.some((u) => u.w === w)) continue;
      let top = null;
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) for (let d = 0; d < 2; d++) { const x = fits(w, r, c, d); if (x && x < w.length && (!top || x + Math.random() * 0.5 > top[0])) top = [x, r, c, d]; }
      if (top) lay(w, clue, top[1], top[2], top[3]);
    }
    const score = used.length * 10 + used.reduce((a, u) => a + u.w.length, 0) - grid.size;
    if (!best || score > best.score) best = { score, used };
  }
  const r0 = Math.min(...best.used.map((u) => u.r)), c0 = Math.min(...best.used.map((u) => u.c));
  const used = best.used.map((u) => ({ ...u, r: u.r - r0, c: u.c - c0 }));
  const rows = Math.max(...used.map((u) => u.r + (u.d ? u.w.length : 1))), cols = Math.max(...used.map((u) => u.c + (u.d ? 1 : u.w.length)));
  const sol = {};
  for (const u of used) [...u.w].forEach((ch, i) => (sol[(u.r + (u.d ? i : 0)) * cols + u.c + (u.d ? 0 : i)] = ch));
  const starts = [...new Set(used.map((u) => u.r * cols + u.c))].sort((a, b) => a - b);
  return { rows, cols, sol, words: used.map((u) => ({ n: starts.indexOf(u.r * cols + u.c) + 1, r: u.r, c: u.c, d: u.d, len: u.w.length, clue: u.clue })).sort((a, b) => a.d - b.d || a.n - b.n) };
}
const cross = {
  min: 1,
  start(s) { s.p = crossword(); s.in = {}; s.bad = []; s.help = []; },
  act(s, me, a) {
    need(!this.view(s).won, "This one is solved.");
    const cell = int(a.cell, 0, 2000);
    if (a.do === "type" && cell !== null && s.p.sol[cell] && !s.help.includes(cell)) {
      const ch = String(a.ch || "").toUpperCase();
      if (/^[A-Z]$/.test(ch)) s.in[cell] = ch; else delete s.in[cell];
      s.bad = s.bad.filter((x) => x !== cell);
    } else if (a.do === "check") s.bad = Object.keys(s.in).map(Number).filter((x) => s.in[x] !== s.p.sol[x]);
    else if (a.do === "reveal" && cell !== null && s.p.sol[cell]) { s.in[cell] = s.p.sol[cell]; if (!s.help.includes(cell)) s.help.push(cell); s.bad = s.bad.filter((x) => x !== cell); }
  },
  view: (s) => ({ rows: s.p.rows, cols: s.p.cols, cells: Object.keys(s.p.sol).map(Number), words: s.p.words, in: s.in, bad: s.bad, help: s.help, won: Object.entries(s.p.sol).every(([x, ch]) => s.in[x] === ch) }),
};

const SKETCH_MS = 80000;
const sketch = {
  min: 2,
  start(s) { s.scores = {}; s.turn = 0; s.words = mix(C.sketch); this.round(s); },
  round(s) {
    s.turn++;
    s.drawer = s.players.length ? s.players[(s.players.indexOf(s.drawer) + 1) % s.players.length] : null;
    s.word = s.words[s.turn % s.words.length]; s.ink = []; s.got = []; s.log = []; s.shown = false; s.until = Date.now() + SKETCH_MS;
    const turn = s.turn;
    clearTimeout(s.timer);
    s.timer = setTimeout(() => { if (s.turn === turn && !s.shown && !s.ended) { s.shown = true; s.push(); } }, SKETCH_MS);
  },
  end(s) { s.ended = true; clearTimeout(s.timer); },
  act(s, me, a) {
    if (a.do === "ink" && me === s.drawer && !s.shown) {
      const ink = a.ink && typeof a.ink === "object" ? a.ink : {};
      if (ink.clear) s.ink = [];
      else if (Array.isArray(ink.pts) && ink.pts.length <= 400 && s.ink.length < 3000) s.ink.push({ id: String(ink.id).slice(0, 20), c: int(ink.c, 0, 5) ?? 0, w: int(ink.w, 0, 2) ?? 0, pts: ink.pts.map((n) => Math.min(1, Math.max(0, Number(n) || 0))) });
      else return "quiet";
      s.tell({ kind: "ink", ink: ink.clear ? { clear: 1 } : s.ink.at(-1) }, me);
      return "quiet";
    }
    if (a.do === "guess" && me !== s.drawer && !s.shown && !s.got.includes(me)) {
      const g = String(a.w || "").trim().slice(0, 40); if (!g) return;
      const clean = (x) => x.toLowerCase().replace(/[^a-z]/g, "");
      if (clean(g) === clean(s.word)) {
        s.got.push(me);
        s.scores[me] = (s.scores[me] || 0) + Math.max(3, 11 - s.got.length * 2);
        s.scores[s.drawer] = (s.scores[s.drawer] || 0) + 3;
        s.log.push({ by: me, ok: 1 });
      } else s.log.push({ by: me, w: g });
      s.log = s.log.slice(-30);
    } else if (a.do === "skip" && me === s.drawer && !s.shown) s.shown = true;
    else if (a.do === "next" && s.shown && a.turn === s.turn) this.round(s);
  },
  settle(s) {
    if (s.shown) return;
    if (!s.players.includes(s.drawer)) { s.shown = true; return; }
    const guessers = s.players.filter((p) => p !== s.drawer);
    if (guessers.length && guessers.every((p) => s.got.includes(p))) s.shown = true;
  },
  view(s, me, full) {
    const know = s.shown || me === s.drawer || s.got.includes(me);
    return { turn: s.turn, drawer: s.drawer, shown: s.shown, got: s.got, scores: s.scores, log: s.log, left: Math.max(0, s.until - Date.now()), ...(full && { ink: s.ink }), word: know ? s.word : null, blanks: s.word.replace(/[a-z]/g, "_") };
  },
};

const four = {
  min: 2,
  start(s, _, me) { s.seats = [me, s.players.find((p) => p !== me) || null]; s.wins = [0, 0]; s.first = 0; this.fresh(s); },
  fresh(s) { s.grid = Array(42).fill(null); s.turn = s.first; s.line = null; s.full = false; },
  act(s, me, a) {
    if (a.do === "sit") { const i = s.seats.findIndex((p) => !p); need(i >= 0 && !s.seats.includes(me), "Both seats are taken."); s.seats[i] = me; s.wins[i] = 0; return; }
    if (a.do === "again") { need(s.line || s.full, "Finish this round first."); s.first = 1 - s.first; this.fresh(s); return; }
    if (a.do !== "drop") return;
    need(!s.line && !s.full, "This round is over.");
    need(s.seats[0] && s.seats[1], "Waiting for a second player.");
    need(s.seats[s.turn] === me, "It's not your turn.");
    const c = int(a.c, 0, 6); need(c !== null && s.grid[c] === null, "That column is full.");
    let r = 5; while (s.grid[r * 7 + c] !== null) r--;
    s.grid[r * 7 + c] = s.turn; s.last = r * 7 + c;
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const run = [[r, c]];
      for (const k of [1, -1]) for (let i = 1; i < 4; i++) { const y = r + dr * i * k, x = c + dc * i * k; if (y < 0 || x < 0 || y > 5 || x > 6 || s.grid[y * 7 + x] !== s.turn) break; run.push([y, x]); }
      if (run.length >= 4) s.line = run.map(([y, x]) => y * 7 + x);
    }
    if (s.line) s.wins[s.turn]++; else if (s.grid.every((x) => x !== null)) s.full = true; else s.turn = 1 - s.turn;
  },
  settle(s) { s.seats = s.seats.map((p) => (s.players.includes(p) ? p : null)); },
  view: (s) => ({ seats: s.seats, grid: s.grid, turn: s.turn, line: s.line, full: s.full, wins: s.wins, last: s.last ?? null }),
};

// Everyone answers at once. Answers stay here until the question closes.
const READ = 3000, THINK = 25000, LENGTHS = [10, 15, 20, 25];
const dive = {
  min: 1,
  start(s, { n } = {}) { s.pts = {}; s.wins = {}; s.rounds = 0; s.used = new Set(); s.screen = "pick"; s.said = {}; if (LENGTHS.includes(n)) this.round(s, n); },
  end(s) { clearTimeout(s.timer); },
  round(s, n) {
    let pool = Dive.QUESTIONS.map((_, i) => i).filter((i) => !s.used.has(i));
    if (pool.length < n) { s.used.clear(); pool = Dive.QUESTIONS.map((_, i) => i); }
    s.list = mix(pool).slice(0, n); s.list.forEach((i) => s.used.add(i)); s.n = n; s.at = -1; s.pts = {}; s.top = null; s.won = [];
    this.next(s);
  },
  next(s) {
    clearTimeout(s.timer); s.said = {}; s.tips = null;
    if (++s.at >= s.n) { s.screen = "over"; s.rounds++; const best = Math.max(0, ...Object.values(s.pts)); s.won = best ? Object.keys(s.pts).filter((p) => s.pts[p] === best) : []; for (const p of s.won) s.wins[p] = (s.wins[p] || 0) + 1; return; }
    s.screen = "ask"; s.opens = Date.now() + READ; s.closes = s.opens + THINK;
    s.timer = setTimeout(() => { this.reveal(s); s.push(); }, READ + THINK + 400);
  },
  reveal(s) {
    if (s.screen !== "ask") return;
    clearTimeout(s.timer); s.screen = "shown"; const q = Dive.QUESTIONS[s.list[s.at]], taken = new Set(Object.values(s.said).map((a) => a.name));
    for (const [p, a] of Object.entries(s.said)) { s.pts[p] = (s.pts[p] || 0) + Dive.TIERS[a.t].pts; if (!s.top || a.t > s.top.t) s.top = { ...a, who: p, q: q.q }; }
    s.tips = q.best.map((l) => mix(l.filter((x) => !taken.has(x))).slice(0, 2).join(", "));
  },
  act(s, me, a) {
    if (a.do === "begin") { need(["pick", "over"].includes(s.screen), "Finish this round first."); need(LENGTHS.includes(a.n), "Pick 10, 15, 20 or 25."); return this.round(s, a.n); }
    if (a.do === "again") { if (s.screen === "over") s.screen = "pick"; return; }
    if (a.do === "next") { if (s.screen === "shown" && a.at === s.at) this.next(s); return; }
    if (a.do !== "answer") return;
    need(s.screen === "ask" && a.at === s.at && Date.now() >= s.opens, "Too late for that one."); need(!s.said[me], "You've already answered.");
    const w = String(a.w || "").slice(0, 60).trim(), hit = Dive.check(s.list[s.at], w); need(hit, `"${w}" isn't on the list. Try another.`); s.said[me] = hit;
  },
  settle(s) { if (s.screen === "ask" && allIn(s, s.said)) this.reveal(s); },
  view(s, me) {
    const q = s.screen === "ask" || s.screen === "shown" ? Dive.QUESTIONS[s.list[s.at]].q : null;
    return { screen: s.screen, tiers: Dive.TIERS, lengths: LENGTHS, at: s.at, n: s.n || 10, q, opens: s.opens - Date.now(), closes: s.closes - Date.now(), answered: Object.keys(s.said), mine: s.said[me] || null, pts: s.pts, wins: s.wins, rounds: s.rounds, top: s.top, won: s.won,
      players: [...new Set([...s.players, ...Object.keys(s.pts)])], ...(s.screen === "shown" && { said: s.said, tips: s.tips }) };
  },
};

// The rules live in public/estate.js, because the page needs the board too.
const LIMITS = [0, 60, 90], GRACE = 20000;
const estate = {
  min: 2,
  start(s) { s.e = null; s.gone = {}; },
  end(s) { clearTimeout(s.timer); },
  act(s, me, a) {
    if (a.do === "begin") { need(!s.e || s.e.won, "A game is already going."); need(LIMITS.includes(a.limit), "Pick how long to play."); need(s.players.length >= 2, "This game needs at least two people in the call."); s.e = Estate.start(mix(s.players)); s.until = a.limit ? Date.now() + a.limit * 60000 : 0; s.limit = a.limit; return; }
    if (a.do === "again") { if (s.e?.won) s.e = null; return; }
    need(s.e, "Pick how long to play first."); need(Estate.P(s.e, me), "You're watching this one. You can join the next game.");
    const side = (x) => ({ cash: int(x?.cash, 0, 1e6) ?? -1, free: int(x?.free, 0, 2) ?? -1, props: Array.isArray(x?.props) ? x.props.slice(0, 28).map((i) => int(i, 0, 39) ?? -1) : [] });
    this.go(s, me, { do: String(a.do), i: int(a.i, 0, 39) ?? -1, n: a.n, to: String(a.to), give: side(a.give), get: side(a.get) });
  },
  go(s, me, a) { try { Estate.act(s.e, me, a); } catch (e) { if (e instanceof Estate.Nope) throw new Nope(e.message); throw e; } },
  // If someone has left the call, the computer makes their simplest move so
  // the others aren't stuck. They take over again as soon as they're back.
  auto(s, id) { const e = s.e; if (e.offer) return { do: "decline" }; const m = Estate.bot(e, id); return ["offer", "build", "redeem"].includes(m.do) ? { do: e.phase === "end" ? "end" : "roll" } : m; },
  settle(s) {
    clearTimeout(s.timer); const e = s.e; if (!e) return;
    for (const p of e.players) if (s.players.includes(p.id)) delete s.gone[p.id]; else s.gone[p.id] ||= Date.now();
    if (s.until && Date.now() > s.until) Estate.timeUp(e);
    const w = Estate.waiting(e); if (!w || s.players.includes(w) || !s.players.length) return;
    s.timer = setTimeout(() => { try { this.go(s, w, this.auto(s, w)); } catch (x) { if (!(x instanceof Nope)) throw x; } this.settle(s); s.push(); }, Math.max(1200, s.gone[w] + GRACE - Date.now()));
  },
  view(s) {
    if (!s.e) return { setup: true, limits: LIMITS, players: s.players };
    const { decks, ...e } = s.e;
    return { e, waiting: Estate.waiting(s.e), away: e.players.map((p) => p.id).filter((p) => !s.players.includes(p)), limit: s.limit, left: s.until ? Math.max(0, s.until - Date.now()) : null };
  },
};

const GAMES = { dive, estate, trivia, rather, word, links, domino, cross, sketch, four };

// One game at a time per call. "tell(person, message)" reaches one player.
class Table {
  constructor(players, tell) { this.players = players; this.tell = tell; this.g = null; }
  start(me, id, opts) {
    need(Object.hasOwn(GAMES, id), "That game isn't here.");
    const G = GAMES[id];
    need(this.players.length >= G.min, "This game needs at least two people in the call.");
    this.stop();
    const s = { players: [...this.players] };
    s.push = () => this.show();
    s.tell = (msg, except) => { for (const p of this.players) if (p !== except) this.tell(p, msg); };
    this.g = { id, by: me, s, G, n: (this.n = (this.n || 0) + 1) };
    G.start(s, opts && typeof opts === "object" ? opts : {}, me);
    this.show();
  }
  act(me, a) {
    need(this.g, "That game has ended.");
    const { G, s } = this.g;
    if (!a || typeof a !== "object") return;
    if (G.act(s, me, a) === "quiet") return;
    G.settle?.(s);
    this.show();
  }
  seat(players) { // someone came or went
    this.players = players;
    if (!this.g) return;
    this.g.s.players = [...players];
    this.g.G.settle?.(this.g.s);
    this.show();
  }
  stop() { if (this.g) this.g.G.end?.(this.g.s); this.g = null; }
  end() { this.stop(); this.show(); }
  show(only) {
    for (const p of only ? [only] : this.players) this.tell(p, { kind: "game", game: this.g && { id: this.g.id, by: this.g.by, n: this.g.n, view: this.g.G.view(this.g.s, p, !!only) } });
  }
}
module.exports = { Table, Nope, GAMES, _test: { dominoes, crossword, mark, halves, ruleOk, VALID } };
