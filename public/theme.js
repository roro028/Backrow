// Colours, light or dark, and what sits behind the tiles. Loaded first so the
// page never flashes the wrong look. Saved in this browser only.
(() => {
  // colours: [yellow spot, blue spot, pink spot, mint spot]; dark and light: [behind, tile]
  const THEMES = {
    classic: { name: "Classic", mode: "dark", colors: ["#FFD43A", "#2F5BFF", "#FF9CC9", "#8BE8C4"], dark: ["#000000", "#1E1E21"], light: ["#E4E4EA", "#FFFFFF"] },
    candy: { name: "Candy", mode: "light", colors: ["#FFB238", "#6A5AF0", "#FF7DB4", "#5FD6C4"], dark: ["#220B19", "#3D1A30"], light: ["#FFE3EF", "#FFFFFF"] },
    forest: { name: "Forest", mode: "dark", colors: ["#F2B84B", "#2F7D5B", "#CDE7A0", "#7FC8A0"], dark: ["#0A1A13", "#17362A"], light: ["#DFEDDD", "#FFFFFF"] },
    cinema: { name: "Cinema", mode: "dark", colors: ["#F3C65B", "#A11D33", "#E8DCCB", "#EE9A7C"], dark: ["#16060A", "#32101A"], light: ["#F3E3DD", "#FFFFFF"] },
    ocean: { name: "Ocean", mode: "light", colors: ["#FFCF5C", "#1F62D6", "#6FC3FF", "#7FE0D0"], dark: ["#051224", "#10284A"], light: ["#D9E8FF", "#FFFFFF"] },
    plain: { name: "Plain", mode: "light", colors: ["#CFCFD6", "#4A4A55", "#E2E2E8", "#A9A9B5"], dark: ["#0E0E10", "#232327"], light: ["#EDEDF0", "#FFFFFF"] },
    arcade: { name: "Arcade", mode: "dark", colors: ["#FFE14D", "#6F4DFF", "#FF4F9A", "#00E0C6"], dark: ["#0A0A2A", "#1C1C4A"], light: ["#E6E4FF", "#FFFFFF"] },
    mango: { name: "Mango", mode: "light", colors: ["#FFC93C", "#2E7D4F", "#FF9636", "#F5A79F"], dark: ["#211304", "#40290D"], light: ["#FFEDBE", "#FFFFFF"] },
    lilac: { name: "Lilac", mode: "light", colors: ["#FFE14D", "#5B2BD6", "#FF7352", "#B79BFF"], dark: ["#160A2E", "#2F1D57"], light: ["#DFD3FF", "#FFFFFF"] },
  };
  const SCENES = { dusk: "Sunset", aurora: "Northern lights", city: "City lights", blossom: "Blossom", fern: "Fern", tide: "Deep sea", curtain: "Curtain", mist: "Mist", dunes: "Dunes", sky: "Sky" };
  const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch { return false; } };

  let look = { theme: "classic", mode: "dark", behind: "plain", colors: null };
  try { Object.assign(look, JSON.parse(get("tiles"))); } catch {}
  if (!Object.hasOwn(THEMES, look.theme)) look.theme = "classic";
  if (!Array.isArray(look.colors) || look.colors.length !== 4 || !look.colors.every((c) => /^#[0-9a-f]{6}$/i.test(c))) look.colors = null;
  if (!SCENES[look.behind] && !(look.behind === "photo" && get("photo"))) look.behind = "plain";
  const system = matchMedia("(prefers-color-scheme: light)");
  const isLight = () => (look.mode === "auto" ? system.matches : look.mode === "light");

  const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const css = (c) => `rgb(${c.map(Math.round).join(" ")})`;
  const over = (top, a, under) => top.map((v, i) => v * a + under[i] * (1 - a));
  const lum = (c) => { const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const WHITE = [255, 255, 255], BLACK = [0, 0, 0];
  const on = (c) => (contrast(c, BLACK) >= contrast(c, WHITE) ? BLACK : WHITE);
  // Nudge a colour until it can be read as text on a tile.
  const readable = (c, toward, tiles) => { for (let t = 0; t < 1; t += 0.04) { const x = over(toward, t, c); if (tiles.every((b) => contrast(x, b) >= 4.6)) return x; } return toward; };

  const colors = () => look.colors || THEMES[look.theme].colors;
  function apply() {
    const light = isLight(), [ground, tile] = THEMES[look.theme][light ? "light" : "dark"].map(hex), ink = light ? BLACK : WHITE;
    const tile2 = over(ink, light ? 0.07 : 0.11, tile), c = colors().map(hex), root = document.documentElement;
    const vars = { "--ground": css(ground), "--tile": css(tile), "--tile2": css(tile2), "--tile3": css(over(ink, light ? 0.13 : 0.2, tile)), "--ink": css(ink), "--invert": css(tile), "--soft": css(readable(over(ink, 0.62, tile), ink, [tile, tile2])),
      "--line": css(over(ink, 0.2, tile)), "--good": css(readable(c[3], ink, [tile, tile2])), "--bad": css(readable(light ? [200, 40, 48] : [255, 120, 120], ink, [tile, tile2])) };
    c.forEach((x, i) => { vars[`--c${i + 1}`] = css(x); vars[`--on${i + 1}`] = css(on(x)); });
    for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
    root.style.setProperty("--behind", look.behind === "plain" ? "none" : `url("${look.behind === "photo" ? get("photo") : `/bg-${look.behind}.webp`}")`);
    root.style.colorScheme = light ? "light" : "dark";
    root.dataset.light = light ? "1" : "";
    root.dataset.behind = look.behind;
    document.querySelector("meta[name=theme-color]")?.setAttribute("content", THEMES[look.theme][light ? "light" : "dark"][0]);
  }
  system.addEventListener("change", () => look.mode === "auto" && apply());
  apply();
  window.Theme = {
    THEMES, SCENES, colors, isLight, contrast, now: () => ({ ...look }), hasPhoto: () => !!get("photo"),
    change(x) { look = { ...look, ...x }; put("tiles", JSON.stringify(look)); apply(); },
    photo(url) { if (!put("photo", url)) return false; this.change({ behind: "photo" }); return true; },
  };
})();
