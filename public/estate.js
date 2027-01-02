// Full rules of the classic buy, rent and build board game, with our own board.
// The server plays by this file and the page uses it to draw, so edit it once.
// One plain object holds the whole game; act() is the only way to change it.
(function (root, make) { typeof module === "object" && module.exports ? (module.exports = make()) : (root.Estate = make()); })(typeof self !== "undefined" ? self : this, function () {
  const SETS = [
    { name: "Clay", color: "#B5764A", build: 50 }, { name: "Sky", color: "#8FD3FF", build: 50 }, { name: "Orchid", color: "#D58BFF", build: 100 }, { name: "Marigold", color: "#FF9F3F", build: 100 },
    { name: "Rose", color: "#FF6F7D", build: 150 }, { name: "Lemon", color: "#FFE14D", build: 150 }, { name: "Leaf", color: "#5FD08A", build: 200 }, { name: "Indigo", color: "#7C8BFF", build: 200 },
  ];
  const st = (name, set, price) => {
    const b = Math.max(2, Math.round(price / 10 - 4) + (price > 340 ? 4 : 0)), r = (n) => Math.round(n / 5) * 5, three = r(b * (42 - b * 0.3));
    return { type: "street", name, set, price, rent: [b, b * 5, b * 15, three, r(three * 1.25), r(three * 1.5)] };
  };
  const rail = (name) => ({ type: "rail", name, price: 200 }), util = (name, art) => ({ type: "util", name, price: 150, art });
  const BOARD = [
    { type: "start", name: "Start" }, st("Hampi", 0, 60), { type: "post", name: "Post" }, st("Gokarna", 0, 60), { type: "tax", name: "Income tax", pay: 200 },
    rail("Howrah Station"), st("Pushkar", 1, 100), { type: "luck", name: "Luck" }, st("Orchha", 1, 100), st("Varanasi", 1, 120),
    { type: "jail", name: "Lock-up" }, st("Kochi", 2, 140), util("Power house", "bolt"), st("Munnar", 2, 140), st("Alleppey", 2, 160),
    rail("Chennai Central"), st("Jodhpur", 3, 180), { type: "post", name: "Post" }, st("Udaipur", 3, 180), st("Jaipur", 3, 200),
    { type: "rest", name: "Chai stop" }, st("Shillong", 4, 220), { type: "luck", name: "Luck" }, st("Gangtok", 4, 220), st("Darjeeling", 4, 240),
    rail("New Delhi Station"), st("Pune", 5, 260), st("Chennai", 5, 260), util("Water works", "drop"), st("Hyderabad", 5, 280),
    { type: "gojail", name: "Go to lock-up" }, st("Kolkata", 6, 300), st("Bengaluru", 6, 300), { type: "post", name: "Post" }, st("Goa", 6, 320),
    rail("Mumbai Central"), { type: "luck", name: "Luck" }, st("Delhi", 7, 350), { type: "tax", name: "Luxury tax", pay: 100 }, st("Mumbai", 7, 400),
  ];
  const LUCK = [
    ["The night train is free. Ride to Start and collect your pay.", { to: 0 }], ["A film shoot needs you in Mumbai. Go there now.", { to: 39 }], ["Cousin's wedding in Darjeeling. Go there.", { to: 24 }], ["Houseboat weekend. Go to Kochi.", { to: 11 }],
    ["Catch the train at Howrah Station.", { to: 5 }], ["You're late! Take the next station. If someone owns it, pay double.", { near: "rail" }], ["Your train is leaving. Go to the next station. If someone owns it, pay double.", { near: "rail" }], ["Power cut. Go to the next power or water company. If owned, roll and pay ten times the dice.", { near: "util" }],
    ["You forgot your wallet. Go back three spaces.", { back: 3 }], ["Caught without a ticket. Go to lock-up.", { jail: 1 }], ["A friend at the station owes you. Keep this to leave lock-up free.", { free: 1 }], ["Your shop had a great Diwali. Collect ₹50.", { cash: 50 }],
    ["Your flat sold for more than you hoped. Collect ₹150.", { cash: 150 }], ["Speeding fine. Pay ₹15.", { cash: -15 }], ["Monsoon repairs. Pay ₹25 a house and ₹100 a hotel.", { fix: [25, 100] }], ["You lost the cricket bet. Pay every player ₹50.", { each: -50 }],
  ];
  const POST = [
    ["Salary came early. Go to Start and collect it.", { to: 0 }], ["The bank made a mistake in your favour. Collect ₹200.", { cash: 200 }], ["Doctor's bill. Pay ₹50.", { cash: -50 }], ["You sold some old gold. Collect ₹50.", { cash: 50 }],
    ["Lawyer's letter: you can walk out of lock-up once. Keep this.", { free: 1 }], ["Police at the door. Go to lock-up.", { jail: 1 }], ["Festival savings are ready. Collect ₹100.", { cash: 100 }], ["Tax refund. Collect ₹20.", { cash: 20 }],
    ["It's your birthday! Every player gives you ₹10.", { each: 10 }], ["Insurance pays out. Collect ₹100.", { cash: 100 }], ["Hospital fees. Pay ₹100.", { cash: -100 }], ["School fees. Pay ₹50.", { cash: -50 }],
    ["You gave good advice. Collect ₹25.", { cash: 25 }], ["Your street needs new lights. Pay ₹40 a house and ₹115 a hotel.", { fix: [40, 115] }], ["Second place in the singing show. Collect ₹10.", { cash: 10 }], ["Grandmother left you ₹100.", { cash: 100 }],
  ];
  const START_CASH = 1500, PAY = 200, OUT = 50;
  class Nope extends Error {}
  const need = (ok, t) => { if (!ok) throw new Nope(t); };
  const rnd = (n) => Math.floor(Math.random() * n);
  const mix = (n) => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const money = (n) => "₹" + n.toLocaleString("en-IN");
  const setOf = (i) => BOARD.flatMap((q, k) => (BOARD[i].type === "street" ? q.set === BOARD[i].set : q.type === BOARD[i].type) ? [k] : []);

  function start(ids) {
    const s = { players: ids.map((id) => ({ id, cash: START_CASH, at: 0, jail: 0, free: [], out: false })), own: {}, built: {}, pawned: {}, turn: 0, phase: "roll", dice: null, doubles: 0, again: false, card: null, debts: [], sales: [], move: 0, sale: null, offer: null, houses: 32, hotels: 12, decks: { luck: mix(16), post: mix(16) }, log: [], won: null, n: 0, rolls: 0, back: null };
    return s;
  }
  const P = (s, id) => s.players.find((p) => p.id === id), cur = (s) => s.players[s.turn], alive = (s) => s.players.filter((p) => !p.out);
  const owned = (s, id) => Object.keys(s.own).filter((i) => s.own[i] === id).map(Number).sort((a, b) => a - b);
  const fullSet = (s, i, id) => setOf(i).every((k) => s.own[k] === id);
  const say = (s, who, text) => { s.log.push({ n: ++s.n, who, text }); if (s.log.length > 60) s.log.shift(); };
  const worth = (s, id) => owned(s, id).reduce((a, i) => a + (s.pawned[i] ? 0 : BOARD[i].price / 2) + (s.built[i] || 0) * (BOARD[i].type === "street" ? SETS[BOARD[i].set].build / 2 : 0), P(s, id).cash);
  // Everything someone has, for deciding a game that ran out of time.
  const total = (s, id) => owned(s, id).reduce((a, i) => a + BOARD[i].price / (s.pawned[i] ? 2 : 1) + (s.built[i] || 0) * (BOARD[i].type === "street" ? SETS[BOARD[i].set].build : 0), P(s, id).cash);
  const timeUp = (s) => { if (s.won || s.phase !== "roll" || s.doubles || s.offer) return false; s.won = alive(s).sort((a, b) => total(s, b.id) - total(s, a.id) || b.cash - a.cash)[0].id; s.timed = true; s.phase = "over"; say(s, s.won, "is the richest when time runs out"); return true; };
  const rentFor = (s, i, dice, trick) => {
    const q = BOARD[i], id = s.own[i];
    if (!id || s.pawned[i]) return 0;
    if (q.type === "rail") return 25 * 2 ** (setOf(i).filter((k) => s.own[k] === id).length - 1) * (trick ? 2 : 1);
    if (q.type === "util") return dice * (trick || fullSet(s, i, id) ? 10 : 4);
    const n = s.built[i] || 0;
    return n ? q.rent[n] : q.rent[0] * (fullSet(s, i, id) ? 2 : 1);
  };

  function owe(s, who, to, amount, why) { if (amount > 0) s.debts.push({ who, to, amount, why }); }
  function toJail(s, p) { p.at = 10; p.jail = 1; s.again = false; s.move = 0; say(s, p.id, "goes to lock-up"); }
  function step(s, p, n) { const to = (p.at + n + 40) % 40; if (n > 0 && to < p.at) { p.cash += PAY; say(s, p.id, `passes Start and collects ${money(PAY)}`); } p.at = to; }
  function land(s, p, trick) {
    const q = BOARD[p.at], i = p.at;
    if (q.price) {
      if (!s.own[i]) { s.phase = "buy"; return; }
      if (s.own[i] === p.id || s.pawned[i]) return;
      let d = s.dice[0] + s.dice[1];
      if (trick && q.type === "util") { s.dice = [1 + rnd(6), 1 + rnd(6)]; d = s.dice[0] + s.dice[1]; }
      const r = rentFor(s, i, d, trick);
      owe(s, p.id, s.own[i], r, `rent for ${q.name}`);
    } else if (q.type === "tax") owe(s, p.id, null, q.pay, q.name.toLowerCase());
    else if (q.type === "gojail") toJail(s, p);
    else if (q.type === "luck" || q.type === "post") draw(s, p, q.type);
  }
  function draw(s, p, deck) {
    const n = s.decks[deck].shift(), [text, e] = (deck === "luck" ? LUCK : POST)[n];
    s.card = { deck, text, who: p.id };
    say(s, p.id, `draws ${deck === "luck" ? "Luck" : "Post"}: ${text}`);
    if (e.free) p.free.push(deck + n); else s.decks[deck].push(n);
    if (e.cash > 0) p.cash += e.cash;
    if (e.cash < 0) owe(s, p.id, null, -e.cash, "a card");
    if (e.fix) { const m = owned(s, p.id).map((i) => s.built[i] || 0); owe(s, p.id, null, m.reduce((a, k) => a + (k === 5 ? e.fix[1] : k * e.fix[0]), 0), "repairs"); }
    if (e.each) for (const o of alive(s)) if (o !== p) e.each > 0 ? owe(s, o.id, p.id, e.each, "a card") : owe(s, p.id, o.id, -e.each, "a card");
    if (e.jail) toJail(s, p);
    if (e.back) { step(s, p, -e.back); land(s, p); }
    if (e.to != null) { step(s, p, (e.to - p.at + 40) % 40 || 40); land(s, p); }
    if (e.near) { let k = 1; while (BOARD[(p.at + k) % 40].type !== e.near) k++; step(s, p, k); land(s, p, true); }
  }
  // Carry on until somebody has to choose something.
  function flow(s) {
    for (;;) {
      if (s.won) return;
      const d = s.debts[0];
      if (d) {
        const p = P(s, d.who), to = d.to && P(s, d.to);
        if (p.out) { s.debts.shift(); continue; }
        if (p.cash < d.amount) { s.hold ||= s.phase; s.phase = "debt"; return; }
        p.cash -= d.amount; if (to && !to.out) to.cash += d.amount;
        say(s, p.id, `pays ${to ? "@" + to.id + " " : ""}${money(d.amount)}${/^rent/.test(d.why) ? " " : " for "}${d.why}`);
        s.debts.shift(); continue;
      }
      if (s.hold) { s.phase = s.hold; s.hold = null; }
      const p = cur(s);
      if (p.out) { s.move = 0; s.again = false; if (s.phase !== "auction") s.phase = "done"; }
      if (s.move) { const n = s.move; s.move = 0; s.phase = "done"; step(s, p, n); land(s, p); continue; }
      if (s.phase === "buy" || s.phase === "auction") return;
      if (s.sales.length) { s.back = s.phase; openSale(s, s.sales.shift()); return; }
      if (s.phase === "done") { if (p.out) { nextTurn(s); continue; } s.phase = s.again ? "roll" : "end"; }
      return;
    }
  }
  function nextTurn(s) { do s.turn = (s.turn + 1) % s.players.length; while (cur(s).out); s.phase = "roll"; s.doubles = 0; s.again = false; s.card = null; if (s.offer) s.offer = null; }
  function openSale(s, i) { const ids = alive(s).map((p) => p.id), k = ids.indexOf(cur(s).id); s.sale = { i, bid: 0, by: null, left: [...ids.slice(k), ...ids.slice(0, Math.max(k, 0))], at: 0 }; if (k < 0) s.sale.left = ids; s.phase = "auction"; say(s, null, `${BOARD[i].name} goes to auction`); }
  function endSale(s) {
    const a = s.sale; s.sale = null; s.phase = s.back || "done"; s.back = null;
    if (a.by) { P(s, a.by).cash -= a.bid; s.own[a.i] = a.by; say(s, a.by, `wins ${BOARD[a.i].name} for ${money(a.bid)}`); } else say(s, null, `Nobody wanted ${BOARD[a.i].name}`);
    flow(s);
  }
  function saleMoves(s) { const a = s.sale; if (!a.left.length || (a.by && a.left.length === 1 && a.left[0] === a.by)) endSale(s); else { a.at %= a.left.length; if (a.left[a.at] === a.by) a.at = (a.at + 1) % a.left.length; } }

  const canBuild = (s, id, i) => { const q = BOARD[i], n = s.built[i] || 0; if (q.type !== "street" || s.own[i] !== id || !fullSet(s, i, id)) return "You need the whole colour set first."; if (setOf(i).some((k) => s.pawned[k])) return "Buy back the pawned streets in this set first."; if (n >= 5) return "This street already has a hotel."; if (setOf(i).some((k) => (s.built[k] || 0) < n)) return "Build evenly: the other streets in this set come first."; if (n === 4 ? !s.hotels : !s.houses) return `The bank has no ${n === 4 ? "hotels" : "houses"} left.`; if (P(s, id).cash < SETS[q.set].build) return "Not enough cash."; return ""; };
  const canSell = (s, id, i) => { const n = s.built[i] || 0; if (s.own[i] !== id || !n) return "Nothing to sell here."; if (setOf(i).some((k) => (s.built[k] || 0) > n)) return "Sell evenly: the streets with more houses come first."; return ""; };
  const canPawn = (s, id, i) => (s.own[i] !== id || s.pawned[i] ? "You can't pawn this." : BOARD[i].type === "street" && setOf(i).some((k) => s.built[k]) ? "Sell the houses in this set first." : "");
  const redeem = (i) => Math.ceil(BOARD[i].price * 0.55);
  function checkOffer(s, o) {
    const a = P(s, o.from), b = P(s, o.to); need(a && b && a !== b && !a.out && !b.out, "Pick someone who is still playing.");
    const side = (p, x) => { need(Number.isInteger(x.cash) && x.cash >= 0 && x.cash <= p.cash, "Not enough cash for that."); need(Number.isInteger(x.free) && x.free >= 0 && x.free <= p.free.length, "No such card."); need(Array.isArray(x.props) && new Set(x.props).size === x.props.length, "Pick the properties again."); for (const i of x.props) { need(s.own[i] === p.id, "That property has changed hands."); need(BOARD[i].type !== "street" || !setOf(i).some((k) => s.built[k]), "Sell the houses in that set first."); } };
    side(a, o.give); side(b, o.get);
    need(o.give.cash + o.give.free + o.give.props.length + o.get.cash + o.get.free + o.get.props.length > 0, "Add something to the trade.");
  }
  // Who the game is waiting for.
  function waiting(s) { if (s.won) return null; if (s.offer) return s.offer.to; if (s.phase === "debt") return s.debts[0].who; if (s.phase === "auction") return s.sale.left[s.sale.at]; return cur(s).id; }

  function act(s, me, a) {
    const p = P(s, me); need(p && !p.out && !s.won, "You're out of this game.");
    const mine = cur(s) === p, q = BOARD[a.i];
    if (["build", "sell", "pawn", "redeem"].includes(a.do)) {
      need(q && q.price, "Pick a property."); need(s.phase !== "auction" || a.do === "sell" || a.do === "pawn", "Finish the auction first.");
      if (a.do === "build") { need(mine && ["roll", "end"].includes(s.phase), "You can build on your own turn."); const e = canBuild(s, me, a.i); need(!e, e); const n = (s.built[a.i] || 0) + 1; p.cash -= SETS[q.set].build; s.built[a.i] = n; n === 5 ? (s.hotels--, (s.houses += 4)) : s.houses--; say(s, me, `builds a ${n === 5 ? "hotel" : "house"} in ${q.name}`); }
      if (a.do === "sell") {
        const e = canSell(s, me, a.i); need(!e, e); const half = SETS[q.set].build / 2;
        if (s.built[a.i] === 5 && s.houses < 4) { for (const k of setOf(a.i)) { const n = s.built[k] || 0; p.cash += n * half; n === 5 ? s.hotels++ : (s.houses += n); delete s.built[k]; } say(s, me, `sells every building in the ${SETS[q.set].name} set`); }
        else { s.built[a.i] === 5 ? (s.hotels++, (s.houses -= 4)) : s.houses++; if (!--s.built[a.i]) delete s.built[a.i]; p.cash += half; say(s, me, `sells a building in ${q.name}`); }
      }
      if (a.do === "pawn") { const e = canPawn(s, me, a.i); need(!e, e); s.pawned[a.i] = true; p.cash += q.price / 2; say(s, me, `pawns ${q.name} for ${money(q.price / 2)}`); }
      if (a.do === "redeem") { need(s.own[a.i] === me && s.pawned[a.i], "This isn't pawned."); need(p.cash >= redeem(a.i), "Not enough cash."); p.cash -= redeem(a.i); delete s.pawned[a.i]; say(s, me, `buys back ${q.name}`); }
      return;
    }
    if (a.do === "offer") { need(s.phase !== "auction" && !s.offer, "Wait for the current deal to finish."); const o = { from: me, to: a.to, give: a.give, get: a.get }; checkOffer(s, o); s.offer = o; say(s, me, `offers @${a.to} a trade`); return; }
    if (a.do === "accept" || a.do === "decline") {
      const o = s.offer; need(o && (o.to === me || (a.do === "decline" && o.from === me)), "There's no trade to answer.");
      s.offer = null; if (a.do === "decline") return say(s, me, o.from === me ? "takes back the trade" : `says no to @${o.from}`);
      checkOffer(s, o); const b = P(s, o.from);
      b.cash += o.get.cash - o.give.cash; p.cash += o.give.cash - o.get.cash;
      o.give.props.forEach((i) => (s.own[i] = me)); o.get.props.forEach((i) => (s.own[i] = b.id));
      const gone = b.free.splice(0, o.give.free), come = p.free.splice(0, o.get.free); p.free.push(...gone); b.free.push(...come);
      say(s, me, `trades with @${b.id}`); return flow(s);
    }
    if (a.do === "quit") return bust(s, p, s.phase === "debt" && s.debts[0].who === me ? s.debts[0].to : null);
    need(!s.offer, "Answer the trade first.");
    if (a.do === "bid" || a.do === "pass") {
      const x = s.sale; need(x && x.left[x.at] === me, "It isn't your bid.");
      if (a.do === "pass") x.left.splice(x.at, 1); else { need(Number.isInteger(a.n) && a.n > x.bid, "Bid more than the last one."); need(a.n <= p.cash, "You don't have that much cash."); x.bid = a.n; x.by = me; x.at++; }
      return saleMoves(s);
    }
    if (s.phase === "debt") {
      const d = s.debts[0]; need(d.who === me, "Waiting for someone to pay.");
      if (a.do === "pay") { need(p.cash >= d.amount, "You still need more cash."); return flow(s); }
      need(false, "Raise the money first.");
    }
    need(mine, "It isn't your turn.");
    if (s.phase === "roll") {
      if (p.jail && a.do === "payout") { need(p.cash >= OUT, "Not enough cash."); p.cash -= OUT; p.jail = 0; return say(s, me, `pays ${money(OUT)} to leave lock-up`); }
      if (p.jail && a.do === "card") { need(p.free.length, "You don't have that card."); const c = p.free.shift(); s.decks[c.slice(0, 4)].push(+c.slice(4)); p.jail = 0; return say(s, me, "uses a card to leave lock-up"); }
      need(a.do === "roll", "Roll the dice."); s.card = null; s.dice = [1 + rnd(6), 1 + rnd(6)]; const [x, y] = s.dice, twin = x === y;
      s.again = false; s.phase = "done"; s.rolls++; s.roller = me; say(s, me, `rolls ${x} and ${y}`);
      if (p.jail) { if (twin) { p.jail = 0; say(s, me, "rolls a double and walks free"); s.move = x + y; } else if (++p.jail > 3) { p.jail = 0; owe(s, me, null, OUT, "leaving lock-up"); s.move = x + y; } return flow(s); }
      if (twin && ++s.doubles === 3) { toJail(s, p); return flow(s); }
      s.again = twin; s.move = x + y; return flow(s);
    }
    if (s.phase === "buy") {
      if (a.do === "buy") { const c = BOARD[p.at]; need(p.cash >= c.price, "Not enough cash. Pawn something or send it to auction."); p.cash -= c.price; s.own[p.at] = me; say(s, me, `buys ${c.name} for ${money(c.price)}`); s.phase = "done"; return flow(s); }
      need(a.do === "auction", "Buy it or send it to auction."); return openSale(s, p.at);
    }
    if (s.phase === "end") { need(a.do === "end", "End your turn."); return nextTurn(s); }
    need(false, "Not now.");
  }
  function bust(s, p, to) {
    const mine = owned(s, p.id), rich = to && P(s, to); p.out = true; if (s.offer && [s.offer.from, s.offer.to].includes(p.id)) s.offer = null;
    for (const i of mine) { const n = s.built[i] || 0; if (n) { n === 5 ? s.hotels++ : (s.houses += n); p.cash += (n * SETS[BOARD[i].set].build) / 2; delete s.built[i]; } }
    if (rich) { rich.cash += p.cash; mine.forEach((i) => (s.own[i] = rich.id)); rich.free.push(...p.free); }
    else { mine.forEach((i) => { delete s.own[i]; delete s.pawned[i]; }); p.free.forEach((c) => s.decks[c.slice(0, 4)].push(+c.slice(4))); s.sales.push(...mine); }
    p.cash = 0; p.free = []; say(s, p.id, "is out of the game");
    s.debts = s.debts.filter((d) => d.who !== p.id).map((d) => (d.to === p.id ? { ...d, to: to } : d)).filter((d) => d.who !== d.to);
    if (s.sale) { const k = s.sale.left.indexOf(p.id); if (k >= 0) { s.sale.left.splice(k, 1); if (k < s.sale.at) s.sale.at--; } if (s.sale.by === p.id) { s.sale.by = null; s.sale.bid = 0; } }
    const left = alive(s); if (left.length === 1) { s.won = left[0].id; s.sales = []; s.debts = []; s.sale = null; s.phase = "over"; return say(s, s.won, "wins the game"); }
    if (s.sale) return saleMoves(s); flow(s);
  }

  // A decent computer player: returns its next move.
  const value = (s, id, i) => { const all = setOf(i), mine = all.filter((k) => s.own[k] === id && k !== i).length, q = BOARD[i]; return (q.price - (s.pawned[i] ? redeem(i) : 0)) * (q.type === "street" ? (mine === all.length - 1 ? 2.3 : mine ? 1.35 : 1.05) : 1 + mine * 0.15); };
  function bot(s, id) {
    const p = P(s, id), mine = owned(s, id);
    if (s.offer) { const o = s.offer, sum = (x, who) => x.cash + x.free * 40 + x.props.reduce((a, i) => a + value(s, who, i), 0); const threat = o.get.props.some((i) => setOf(i).every((k) => k === i || s.own[k] === o.from || o.get.props.includes(k))) ? 1.35 : 1; return { do: sum(o.give, id) >= sum(o.get, id) * 1.1 * threat ? "accept" : "decline" }; }
    if (s.phase === "debt") {
      if (p.cash >= s.debts[0].amount) return { do: "pay" };
      const h = mine.filter((i) => !canSell(s, id, i)).sort((a, b) => BOARD[a].price - BOARD[b].price)[0], m = mine.filter((i) => !canPawn(s, id, i)).sort((a, b) => value(s, id, a) - value(s, id, b))[0];
      return m != null ? { do: "pawn", i: m } : h != null ? { do: "sell", i: h } : { do: "quit" };
    }
    if (s.phase === "auction") { const a = s.sale, top = Math.min(p.cash - 40, Math.round(value(s, id, a.i) * (0.75 + ((a.i * 7 + id.length * 13 + id.charCodeAt(0)) % 30) / 100))); const n = a.bid + (a.bid < 100 ? 10 : 20); return n <= top ? { do: "bid", n } : { do: "pass" }; }
    if (s.phase === "buy") return p.cash >= BOARD[p.at].price + (value(s, id, p.at) > BOARD[p.at].price * 1.3 ? 0 : 60) ? { do: "buy" } : { do: "auction" };
    if (s.phase === "roll" || s.phase === "end") {
      const b = mine.filter((i) => !canBuild(s, id, i) && p.cash - SETS[BOARD[i].set].build >= 180).sort((x, y) => (s.built[x] || 0) - (s.built[y] || 0) || BOARD[y].price - BOARD[x].price)[0]; if (b != null) return { do: "build", i: b };
      const r = mine.find((i) => s.pawned[i] && p.cash - redeem(i) >= 350); if (r != null) return { do: "redeem", i: r };
    }
    if (s.phase === "roll") { if (p.jail) { const free = BOARD.filter((q, i) => q.price && !s.own[i]).length; if (p.free.length && free > 6) return { do: "card" }; if (free > 10 && p.cash > 300) return { do: "payout" }; } return { do: "roll" }; }
    if (s.phase === "end" && (s.tried ||= {})[id] !== s.turnNo && rnd(3) === 0) {
      s.tried[id] = s.turnNo;
      for (const i of mine) { if (BOARD[i].type !== "street") continue; const rest = setOf(i).filter((k) => s.own[k] !== id), k = rest[0]; if (rest.length !== 1 || !s.own[k] || setOf(k).some((z) => s.built[z])) continue; const cash = Math.round(BOARD[k].price * 1.9 / 10) * 10; if (p.cash > cash + 120) return { do: "offer", to: s.own[k], give: { cash, free: 0, props: [] }, get: { cash: 0, free: 0, props: [k] } }; }
    }
    return { do: "end" };
  }
  return { BOARD, SETS, LUCK, POST, start, act, waiting, bot, P, cur, owned, setOf, fullSet, rentFor, canBuild, canSell, canPawn, redeem, worth, total, timeUp, money, Nope };
});
