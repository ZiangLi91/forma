// Small helpers for building pages: safe HTML, two languages, icons.
class Raw {
  constructor(s) { this.s = s; }
  toString() { return this.s; }
}
export const raw = (s) => new Raw(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const put = (v) => (v instanceof Raw ? v.s : Array.isArray(v) ? v.map(put).join("") : v === null || v === undefined || v === false ? "" : esc(v));
/** Tagged template: every value is escaped unless it is already html. */
export const html = (parts, ...values) => raw(parts.reduce((out, p, i) => out + put(values[i - 1]) + p));

/** zh, en or both. Pages hold both texts; CSS on <html data-lang> picks. */
export const lang = () => document.documentElement.dataset.lang;
export const T = (zh, en) => {
  if (Array.isArray(zh)) [zh, en] = zh;
  return html`<span class="t"><span class="zh" lang="zh-Hans">${zh}</span><span class="en" lang="en">${en}</span></span>`;
};
/** The same as separate lines, for longer texts. */
export const TB = (zh, en) => {
  if (Array.isArray(zh)) [zh, en] = zh;
  return html`<span class="t tb"><span class="zh" lang="zh-Hans">${zh}</span><span class="en" lang="en">${en}</span></span>`;
};
/** Plain text for attributes and <option>, which cannot hold two spans. */
export const P = (zh, en) => {
  if (Array.isArray(zh)) [zh, en] = zh;
  return lang() === "zh" ? zh : lang() === "en" ? en : `${zh} / ${en}`;
};
export const la = (s) => html`<span lang="la">${s}</span>`;

const PATHS = {
  pen: "M4 20l4-1L20 7l-3-3L5 16zM14 6l3 3",
  book: "M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v13",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l4 4",
  layers: "M12 4l8 4-8 4-8-4zM4 12l8 4 8-4M4 16l8 4 8-4",
  chart: "M5 20V11M12 20V4M19 20v-6",
  sound: "M4 10v4h3l5 4V6L7 10zM16 9c1.500 1.500 1.500 4.500 0 6M18.500 6.500c3 3 3 8 0 11",
  star: "M12 4l2.500 5 5.500.8-4 3.900 1 5.500-5-2.700-5 2.700 1-5.500-4-3.900 5.500-.8z",
  left: "M15 5l-7 7 7 7", right: "M9 5l7 7-7 7", close: "M6 6l12 12M18 6L6 18",
};
export const icon = (name) => raw(`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`);

export const $ = (sel, root = document) => root.querySelector(sel);
let timer;
export function toast(zh, en) {
  const box = $("#toast");
  box.innerHTML = T(zh, en);
  box.classList.add("on");
  clearTimeout(timer);
  timer = setTimeout(() => box.classList.remove("on"), 3500);
}
