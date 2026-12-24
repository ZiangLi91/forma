import { html, T, icon, $ } from "./ui.js";
import { settings, setting, records } from "./store.js";
import { reviewState } from "./exercises.js";
import practice from "./pages/practice.js";
import read from "./pages/read.js";
import dict from "./pages/dict.js";
import review from "./pages/review.js";
import progress from "./pages/progress.js";

const PAGES = {
  practice: { icon: "pen", name: ["练习", "Practice"], render: practice },
  read: { icon: "book", name: ["阅读", "Read"], render: read },
  dict: { icon: "search", name: ["词典", "Dictionary"], render: dict },
  review: { icon: "layers", name: ["复习", "Review"], render: review },
  progress: { icon: "chart", name: ["进度", "Progress"], render: progress },
};
const main = $("#main");
let current = "", cleanup = null, visit = 0;

function applyLanguage() {
  const root = document.documentElement;
  root.dataset.lang = settings.lang;
  root.lang = settings.lang === "en" ? "en" : "zh-Hans";
  for (const b of document.querySelectorAll("[data-set-lang]")) b.setAttribute("aria-pressed", b.dataset.setLang === settings.lang);
}
export function updateNav() {
  const open = reviewState(records().events).filter((x) => x.unresolved).length;
  $("#nav").innerHTML = html`${Object.entries(PAGES).map(([id, p]) => html`
    <a href="#${id}" ${id === current ? html`aria-current="page"` : ""}>${icon(p.icon)}${T(p.name)}${id === "review" && open ? html`<b class="count">${open > 99 ? "99+" : open}</b>` : ""}</a>`)}`;
}
async function route() {
  const [page, ...args] = location.hash.slice(1).split("/").map((s) => { try { return decodeURIComponent(s); } catch { return s; } });
  const id = PAGES[page] ? page : "practice", changed = id !== current, mine = ++visit;
  current = id;
  cleanup?.();
  cleanup = null;
  updateNav();
  if (changed || args.length) window.scrollTo(0, 0);
  main.className = `page-${id}`;
  try {
    const done = await PAGES[id].render(main, args, () => mine === visit);
    if (mine === visit) cleanup = done ?? null; else done?.();
  } catch (error) {
    console.error(error);
    if (mine !== visit) return;
    main.innerHTML = html`<div class="card empty"><h2>${T("没能载入", "This did not load")}</h2><p>${T("请检查网络，然后重试。", "Check your connection, then try again.")}</p><button class="primary" id="retry">${T("重试", "Try again")}</button></div>`;
    $("#retry").onclick = route;
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-set-lang]");
  if (!b || b.dataset.setLang === settings.lang) return;
  setting("lang", b.dataset.setLang);
  applyLanguage();
  // Menus hold plain text, so they are written again.
  document.dispatchEvent(new CustomEvent("forma:lang"));
});
window.addEventListener("hashchange", route);
window.addEventListener("storage", (e) => { if (e.key?.startsWith("forma-latina-progress")) updateNav(); });
document.addEventListener("forma:records", updateNav);
applyLanguage();
route();
if ("serviceWorker" in navigator && window.isSecureContext && window === window.top) navigator.serviceWorker.register("sw.js").catch(() => {});
