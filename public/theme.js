// Colours, backgrounds and light or dark. Loaded first so the page never
// flashes the wrong look. Everything here is saved in this browser only.
(() => {
  const NAMES = { fern: "Fern", aurora: "Aurora", dusk: "Dusk", city: "City lights", tide: "Deep sea", curtain: "Curtain", mist: "Mist", blossom: "Blossom", dunes: "Dunes", sky: "Sky" };
  const PRESETS = [
    ["Forest", "dark", "fern", "#84dfa0"], ["Northern lights", "dark", "aurora", "#6fe3d2"], ["Sunset", "dark", "dusk", "#ffb27d"], ["Night city", "dark", "city", "#c9a2ff"], ["Deep sea", "dark", "tide", "#7cc8ff"],
    ["Cinema", "dark", "curtain", "#ffc95c"], ["Morning mist", "light", "mist", "#2c7a5a"], ["Cherry blossom", "light", "blossom", "#b93a70"], ["Desert", "light", "dunes", "#a4531d"], ["Clear sky", "light", "sky", "#2166b5"],
  ].map(([name, mode, bg, accent]) => ({ name, mode, bg, accent }));
  const ACCENTS = ["#84dfa0", "#6fe3d2", "#7cc8ff", "#8fa4ff", "#c9a2ff", "#ff9fce", "#ff8f8f", "#ffb27d", "#ffd75e", "#dfe7e2"];
  const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch { return false; } };

  let look = { mode: "dark", bg: "fern", accent: "#84dfa0", solid: 0 };
  try { Object.assign(look, JSON.parse(get("look"))); } catch {}
  if (!NAMES[look.bg] && !(look.bg === "photo" && get("photo"))) look.bg = "fern";
  const system = matchMedia("(prefers-color-scheme: light)");
  const isLight = () => (look.mode === "auto" ? system.matches : look.mode === "light");
  const source = (bg) => (bg === "photo" ? get("photo") : `/bg-${bg}.webp`);

  /* colour sums */
  const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const toHex = (c) => "#" + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");
  const over = (top, a, under) => top.map((v, i) => v * a + under[i] * (1 - a));
  const lum = (c) => { const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const css = (c, a) => `rgb(${c.map(Math.round).join(" ")}${a == null ? "" : " / " + a.toFixed(3)})`;
  const WHITE = [255, 255, 255], BLACK = [0, 0, 0];
  // Nudge a colour lighter or darker until it stands out enough.
  const until = (c, toward, against, want) => { for (let t = 0; t <= 1; t += 0.04) { const x = over(toward, t, c); if (against.every((b) => contrast(x, b) >= want)) return x; } return toward; };
  const onTop = (c) => (contrast(c, [6, 20, 13]) >= contrast(c, WHITE) ? [6, 20, 13] : WHITE);

  function set(vars, light) {
    const root = document.documentElement;
    for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
    root.style.colorScheme = light ? "light" : "dark";
    root.dataset.light = light ? "1" : "";
    document.querySelector("meta[name=theme-color]")?.setAttribute("content", vars["--night"]);
  }

  async function frost(src) {
    const img = new Image();
    img.src = src;
    await img.decode();
    const w = 48, hgt = Math.max(12, Math.min(96, Math.round((48 * img.naturalHeight) / img.naturalWidth)));
    const mk = (a, b) => { const c = document.createElement("canvas"); c.width = a; c.height = b; const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; return [c, g]; };
    let [c, g] = mk(w * 8, hgt * 8);
    g.drawImage(img, 0, 0, c.width, c.height);
    for (const k of [4, 2, 1]) { const [d, e] = mk(w * k, hgt * k); e.drawImage(c, 0, 0, d.width, d.height); c = d; g = e; }
    const data = g.getImageData(0, 0, w, hgt);
    let px = Array.from({ length: w * hgt }, (_, i) => [...data.data.slice(i * 4, i * 4 + 3)]);
    for (let pass = 0; pass < 3; pass++) px = px.map((_, i) => {   // soften
      const x = i % w, y = Math.floor(i / w), sum = [0, 0, 0]; let n = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = Math.min(w - 1, Math.max(0, x + dx)), Y = Math.min(hgt - 1, Math.max(0, y + dy)), q = px[Y * w + X]; sum[0] += q[0]; sum[1] += q[1]; sum[2] += q[2]; n++; }
      return sum.map((v) => v / n);
    });
    px = px.map((p) => { const grey = p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11; return p.map((v) => v * 0.86 + grey * 0.14); });
    px.forEach((p, i) => p.forEach((v, j) => (data.data[i * 4 + j] = v)));
    g.putImageData(data, 0, 0);
    for (const k of [2, 4, 8]) { const [d, e] = mk(w * k, hgt * k); e.drawImage(c, 0, 0, d.width, d.height); c = d; }
    return { px, url: c.toDataURL("image/webp", 0.9) };
  }

  function work({ px, url }) {
    const light = isLight(), avg = px.reduce((a, p) => a.map((v, i) => v + p[i] / px.length), [0, 0, 0]);
    const ink = light ? over([14, 30, 22], 0.9, avg.map((v) => v * 0.25)) : over([244, 249, 246], 0.96, avg);
    const soft = light ? over([48, 66, 57], 0.88, avg.map((v) => v * 0.35)) : over(WHITE, 0.84, avg.map((v) => v * 0.8 + 30));
    const scrim = light ? over(WHITE, 0.84, avg) : avg.map((v) => v * 0.16 + 4);
    const tints = light ? [0.5, 0.3, 0.42] : [0.13, 0.06, 0.1], tone = over(WHITE, light ? 0.82 : 0.6, avg.map((v) => Math.min(255, v * 1.6)));
    const pane = light ? [0.42, 0.72] : [0.06, 0.11];
    // The brightest and darkest the glass can get, cards included.
    const ends = (a) => px.flatMap((p) => tints.slice(0, 2).map((t) => over(tone, t, over(scrim, a, p)))).flatMap((p) => [p, over(WHITE, pane[1], p)]);
    let a = light ? 0.3 : 0;
    while (a < 0.96 && ends(a).some((p) => contrast(soft, p) < 5)) a += 0.03;
    a = Math.min(0.97, Math.max(a, look.solid || 0));
    const all = ends(a).sort((x, y) => lum(x) - lum(y)), few = [all[0], all[all.length >> 1], all[all.length - 1]];
    const base = hex(look.accent), fern = light ? until(base, BLACK, few, 3.4) : until(base, WHITE, few, 3.4);
    const fernD = until(base, WHITE, [[18, 34, 27]], 5), flat = all[all.length >> 1];
    const glass = `linear-gradient(160deg, ${css(tone, tints[0])}, ${css(tone, tints[1])} 55%, ${css(tone, tints[2])}), linear-gradient(${css(scrim, a)}, ${css(scrim, a)})`;
    return {
      "--ink": css(ink), "--soft": css(soft), "--invert": light ? "#fff" : "#0c1a14",
      "--fern": css(fern), "--on-accent": css(onTop(fern)), "--fern-hi": css(over(light ? BLACK : WHITE, 0.2, fern)), "--fernD": css(fernD), "--onD": css(onTop(fernD)),
      "--line": light ? css(ink, 0.17) : css(WHITE, 0.14), "--pane": css(WHITE, pane[0]), "--pane-up": css(WHITE, pane[1]), "--field": light ? css(WHITE, 0.5) : css(BLACK, 0.2),
      "--bad": css(light ? until([190, 50, 25], BLACK, few, 4.5) : until([255, 140, 120], WHITE, few, 4.5)), "--note": css(light ? until([130, 80, 0], BLACK, few, 4.5) : until([255, 215, 130], WHITE, few, 4.5)),
      "--night": toHex(light ? over(WHITE, 0.55, avg) : avg.map((v) => v * 0.3)), "--ring": css(flat), "--float": css(over(scrim, 0.85, flat), 0.84),
      "--glass": glass, "--blur": `url("${url}")`,
    };
  }

  let turn = 0;
  const memo = {};   // frosted copies already made on this visit
  async function apply(save) {
    const mine = ++turn, src = source(look.bg), id = JSON.stringify([7, look, isLight()]);
    document.documentElement.style.setProperty("--sky", `url("${src}")`);
    let kept = null;
    try { kept = JSON.parse(get("lookvars")); } catch {}
    if (kept?.id === id) return set(kept.vars, isLight());
    const mk = look.bg === "photo" ? src : look.bg;
    memo[mk] ||= frost(src);
    try {
      const vars = work(await memo[mk]);
      if (mine !== turn) return;
      set(vars, isLight());
      if (save !== false) put("lookvars", JSON.stringify({ id, vars }));
    } catch (e) { delete memo[mk]; console.warn("theme", e); }
  }
  system.addEventListener("change", () => look.mode === "auto" && apply());
  apply();
  window.Theme = {
    NAMES, PRESETS, ACCENTS, now: () => ({ ...look }), hasPhoto: () => !!get("photo"), contrast, lum,
    change(x) { look = { ...look, ...x }; put("look", JSON.stringify(look)); return apply(); },
    photo(url) { put("lookvars", null); if (!put("photo", url)) return false; this.change({ bg: "photo" }); return true; },
  };
})();
