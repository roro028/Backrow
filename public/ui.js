// Small building blocks shared by the chat and the call.
const P = {
  home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  friends: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5a6 6 0 0 1 3 5.5"/>',
  chat: '<path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-5 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
  clip: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="M5 17l5-4 3 2 3-3 4 4"/>',
  send: '<path d="M4 12l16-7-6 15-3-6z"/>',
  phone: '<path d="M6 4h3l2 5-2 1.5a11 11 0 0 0 4.5 4.500L15 13l5 2v3a2 2 0 0 1-2 2A14 14 0 0 1 4 6a2 2 0 0 1 2-2z"/>',
  cam: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="M15 11l6-4v10l-6-4"/>',
  camOff: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="M15 11l6-4v10l-6-4M4 3l16 18"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  micOff: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M4 3l16 18"/>',
  share: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 14V8m-3 3 3-3 3 3M8 21h8"/>',
  pop: '<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="12" y="12" width="6" height="5" fill="currentColor"/>',
  size: '<circle cx="8" cy="15" r="4"/><circle cx="17" cy="8" r="3"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  hang: '<path d="M3 14c5-5 13-5 18 0l-2 3-4-1.500v-2.300a12 12 0 0 0-6 0v2.300L5 17z"/>',
  info: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
  back: '<path d="M14 6l-6 6 6 6"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12.5l4.5 4.500L19 7.5"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
  bin: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14a4.5 4.5 0 0 0 8 0M9 9.5v.5M15 9.5v.5"/>',
  game: '<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7.5 10.5v4M5.5 12.5h4M15 11.5v.1M18 13.5v.1"/>',
  pen: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>',
  marker: '<path d="M9 14L18 4l3 3-9 9zM9 14l-3 4h5l1-2M3 21h10"/>',
  point: '<path d="M6 3l13 8-6 1.5L10 19z"/>',
  undo: '<path d="M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3"/>',
  vol: '<path d="M4 10v4h3l5 4V6L7 10zM15.5 9.5a4 4 0 0 1 0 5M18 7a7.5 7.5 0 0 1 0 10"/>',
  crown: '<path d="M4 18h16M4 15l-1-8 5 3 4-6 4 6 5-3-1 8z"/>',
  turn: '<path d="M19 8a8 8 0 1 0 1 6M20 4v5h-5"/>',
  film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 5v14M16 5v14M3 12h18"/>',
  paint: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.5.3-2.8 2-2.8H18a3 3 0 0 0 3-3.3C20.5 7 16.7 3 12 3z"/><path d="M7.5 12v.1M9.5 8v.1M14 7.5v.1"/>',
  play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.600l2.1 2.100M16.3 16.300l2.1 2.100M5.6 18.400l2.1-2.100M16.3 7.700l2.1-2.1"/>',
};
export function icon(name) {
  const t = document.createElement("template");
  t.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${P[name]}</svg>`;
  return t.content.firstChild;
}
// h("button", { class: "x", onclick }, "text", child)
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el[k] = v;
    else if (k === "class") el.className = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.flat(9).filter((k) => k != null && k !== false && k !== ""));
  return el;
}
const TINTS = ["#F2A541", "#E86A92", "#4FA3D9", "#A58BEA", "#4DB894", "#F0785A"];
export function avatar(p, on) {
  const tint = TINTS[[...p.id || "x"].reduce((n, c) => n + c.charCodeAt(0), 0) % TINTS.length];
  const face = p.avatar ? h("img", { src: "/f/" + p.avatar, alt: "", draggable: "false" }) : h("b", { style: `background:${tint}` }, [...p.name || "?"][0].toUpperCase());
  return h("span", { class: "av" + (on ? " on" : "") }, face);
}
// A piece of markup we wrote ourselves, never anything a person typed.
export function raw(html) {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstChild;
}
