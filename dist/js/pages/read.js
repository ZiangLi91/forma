import { html, T, TB, P, la, icon, $, raw } from "../ui.js";
import { settings, setting } from "../store.js";
import { READINGS } from "../readings.js";
import { openDictionary, openLibrary, openText } from "../dictionary.js";
import { tokenize } from "../analyze.js";
import { sentences, pages } from "../text.js";
import { wordCard, cardClick, cardToggle, meaning } from "./wordcard.js";
import { say } from "./practice.js";

const LEVELS = { 1: ["入门", "Easier"], 2: ["进阶", "Middle"], 3: ["较难", "Harder"] };
const ERAS = { classical: ["古典时期", "Classical"], imperial: ["帝国时期", "Imperial"], late: ["古代晚期与圣经", "Late antiquity and the Bible"], medieval: ["中世纪", "Medieval"], modern: ["近代科学与哲学", "Early modern science and philosophy"] };
const local = ([latin, zh, en]) => html`${T(zh, en)}${latin && latin !== en ? html` <i class="orig" lang="la">${latin}</i>` : ""}`;
const thousands = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n < 10000 ? 1 : 0)}k` : String(n));

async function shelf(main, alive) {
  main.innerHTML = html`<p class="loading">${T("正在载入……", "Loading …")}</p>`;
  const library = await openLibrary();
  if (!alive()) return;
  let filter = "";
  const hit = (w) => !filter || [...w.author, ...w.title].join(" ").toLowerCase().includes(filter);
  const lists = () => html`
    <h2>${T("精读选段", "Guided passages")}</h2><p class="lead">${T("标出长音，每句都有中英译文和语法说明。", "With vowel lengths, translations and a grammar note for every sentence.")}</p>
    <div class="grid">${READINGS.filter(hit).map((r) => html`<a class="card tile" href="#read/g/${r.id}"><span class="level l${r.level}">${T(LEVELS[r.level])}</span><b>${T(r.title[1], r.title[2])}</b><i lang="la">${r.title[0]}</i><small>${r.id === "schola" ? T("原创短文", "Written for Forma") : html`${T(r.author[1], r.author[2])}${r.year ? ` · ${r.year}` : ""}`}</small></a>`)}</div>
    <h2>${T("文库", "Library")}</h2><p class="lead">${T(`${library.length} 部公版原著，点任意词都能查。`, `${library.length} works in the public domain. Tap any word to look it up.`)}</p>
    ${Object.entries(ERAS).map(([era, name]) => {
      const works = library.filter((w) => w.era === era && hit(w));
      return works.length ? html`<h3 class="era">${T(name)}</h3><div class="grid">${works.map((w) => html`<a class="card tile" href="#read/w/${w.id}"><span class="level l${w.level}">${T(LEVELS[w.level])}</span><b>${T(w.title[1], w.title[2])}</b><i lang="la">${w.title[0]}</i>
        <small>${T(w.author[1], w.author[2])} · ${w.year}<br />${T(`${w.parts.length} 篇，${thousands(w.parts.reduce((n, p) => n + p.words, 0))} 词`, `${w.parts.length} part${w.parts.length > 1 ? "s" : ""}, ${thousands(w.parts.reduce((n, p) => n + p.words, 0))} words`)}</small></a>`)}</div>` : "";
    })}`;
  const draw = () => {
    main.innerHTML = html`<h1>${T("阅读", "Read")}</h1>
      ${settings.last ? html`<a class="card resume" href="${settings.last}">${T("继续上次的阅读", "Go on reading")}${icon("right")}</a>` : ""}
      <input class="search" id="find" type="search" value="${filter}" placeholder="${P("找作者或作品", "Find an author or work")}" aria-label="${P("找作者或作品", "Find an author or work")}" />
      <div id="shelf">${lists()}</div>`;
    $("#find").oninput = (e) => { filter = e.target.value.trim().toLowerCase(); $("#shelf").innerHTML = lists(); };
  };
  draw();
  document.addEventListener("forma:lang", draw);
  return () => document.removeEventListener("forma:lang", draw);
}

async function contents(main, work) {
  main.innerHTML = html`<a class="back" href="#read">${icon("left")}${T("全部作品", "All works")}</a>
    <h1>${local(work.title)}</h1><p class="lead">${local(work.author)} · ${work.year}</p>
    <div class="grid small">${work.parts.map((p, i) => html`<a class="card tile" href="#read/w/${work.id}/${i + 1}"><b lang="la">${p.name}</b><small>${T(`${thousands(p.words)} 词`, `${thousands(p.words)} words`)}</small></a>`)}</div>`;
}

/**
 * The reader. `blocks` is a list of paragraphs, each a list of pieces:
 * { la, before, number, zh, en, note } or { heading }.
 */
async function reader(main, alive, { blocks, verse, top, foot }) {
  let dict = null;
  const list = blocks.flat().filter((s) => s.la), wordList = [];
  let selected = null, shown = false;
  const text = html`${blocks.map((block) => (block.heading ? html`<h3>${la(block.heading)}</h3>` : html`<p>${block.map((s) => {
    const n = list.indexOf(s);
    return html`${s.before ?? ""}<span class="s" data-s="${n}">${s.number ? html`<sup>${s.number}</sup>` : ""}${tokenize(s.la).map((t) => {
      if (!t.word) return t.text;
      wordList.push({ text: t.text, s: n });
      return html`<span class="w" data-w="${wordList.length - 1}">${t.text}</span>`;
    })}</span>`;
  })}</p>`))}`;
  const draw = () => {
    main.innerHTML = html`${top()}
      <div class="tools"><div class="seg" role="group" aria-label="${P("学习方式", "Study by")}"><button data-view="word">${T("逐字", "Word")}</button><button data-view="sentence">${T("逐句", "Sentence")}</button></div>
        <label class="sr" for="pron">${T("发音方式", "Pronunciation")}</label><select id="pron">${[["classical", P("古典发音", "Classical")], ["church", P("教会发音", "Church")]].map(([v, l]) => html`<option value="${v}" ${v === settings.pron ? raw("selected") : ""}>${l}</option>`)}</select>
        <label class="sr" for="rate">${T("朗读速度", "Speed")}</label><select id="rate">${[[0.6, P("慢速", "Slow")], [0.8, P("中速", "Medium")], [1, P("常速", "Normal")]].map(([v, l]) => html`<option value="${v}" ${v === settings.rate ? raw("selected") : ""}>${l}</option>`)}</select></div>
      <div class="reader"><div class="text ${verse ? "verse" : ""}" lang="la" tabindex="0" aria-label="${P("课文。用左右方向键移动。", "Text. Move with the left and right arrow keys.")}">${text}</div>
        <aside class="panel" id="panel" hidden></aside></div>${foot?.() ?? ""}`;
    apply();
    if (selected !== null) select(selected, false);
  };
  const apply = () => {
    $(".text", main).dataset.view = settings.view;
    for (const b of main.querySelectorAll("[data-view]")) if (b.tagName === "BUTTON") b.setAttribute("aria-pressed", b.dataset.view === settings.view);
  };
  const size = () => (settings.view === "word" ? wordList.length : list.length);
  const steps = () => html`<div class="steps"><button data-step="-1" ${selected ? "" : raw("disabled")}>${icon("left")}${T("上一个", "Previous")}</button><button data-step="1" ${selected < size() - 1 ? "" : raw("disabled")}>${T("下一个", "Next")}${icon("right")}</button><button class="round" data-close aria-label="${P("关闭", "Close")}">${icon("close")}</button></div>`;
  const sentenceCard = (s) => html`<p class="sentence" lang="la">${s.la}</p>
    <button class="plain" data-say="${s.la}">${icon("sound")}${T("朗读这句", "Listen")}</button>
    ${s.zh ? (shown ? html`<div class="translation">${TB(s.zh, s.en)}</div><p class="tip">${TB(s.note)}</p>`
      : html`<button class="primary" data-show>${T("自己想好了，看译文", "Show the translation")}</button>`) : ""}
    <h4>${T("逐词对照", "Word by word")}</h4><dl class="gloss-list">${tokenize(s.la).filter((t) => t.word).map((t) => {
      const e = dict.analyze(t.text).groups[0]?.entry;
      return html`<div><dt lang="la">${t.text}</dt><dd>${e ? meaning({ ...e, gloss: e.gloss.split(";")[0] }, dict) : "?"}</dd></div>`;
    })}</dl>`;
  async function select(n, scroll = true) {
    selected = n;
    const word = settings.view === "word", panel = $("#panel", main);
    main.querySelectorAll(".on").forEach((x) => x.classList.remove("on"));
    const target = $(word ? `[data-w="${n}"]` : `[data-s="${n}"]`, main);
    target.classList.add("on");
    panel.hidden = false;
    main.classList.add("with-panel");
    if (!dict) {
      panel.innerHTML = html`<p class="loading">${T("第一次打开词典，需要几秒……", "Opening the dictionary for the first time …")}</p>`;
      try { dict = await openDictionary(); } catch {
        if (alive()) panel.innerHTML = html`${steps()}<p>${T("词典没能载入，请检查网络后再点一次。", "The dictionary did not load. Check your connection and tap again.")}</p>`;
        return;
      }
      if (!alive() || selected !== n || panel !== $("#panel", main)) return;
    }
    panel.innerHTML = html`${steps()}${word ? wordCard(wordList[n].text, dict) : sentenceCard(list[n])}`;
    panel.scrollTop = 0;
    if (scroll) {
      // Keep the word in view above the sheet on phones.
      const r = target.getBoundingClientRect(), sheet = getComputedStyle(panel).position === "fixed" ? panel.getBoundingClientRect().top : innerHeight;
      if (r.bottom > sheet - 12 || r.top < 70) scrollBy({ top: r.top - Math.max(90, sheet / 3), behavior: "smooth" });
    }
  }
  function close() {
    selected = null;
    main.classList.remove("with-panel");
    const panel = $("#panel", main);
    if (panel) panel.hidden = true;
    main.querySelectorAll(".on").forEach((x) => x.classList.remove("on"));
  }
  main.onclick = (e) => {
    if (e.target.closest("#panel") && cardClick(e, dict)) return;
    const b = e.target.closest("button");
    if (b?.dataset.view) { const at = selected; const s = at === null ? null : settings.view === "word" ? wordList[at].s : at; const change = b.dataset.view !== settings.view; setting("view", b.dataset.view); apply(); if (change && s !== null) { shown = false; select(settings.view === "word" ? wordList.findIndex((w) => w.s === s) : s, false); } }
    else if (b?.dataset.step) { shown = false; select(selected + Number(b.dataset.step)).then(() => $(`[data-step="${b.dataset.step}"]:not(:disabled)`, main)?.focus({ preventScroll: true })); }
    else if (b && "close" in b.dataset) close();
    else if (b && "show" in b.dataset) { shown = true; select(selected, false); }
    else {
      const t = e.target.closest(settings.view === "word" ? "[data-w]" : "[data-s]");
      if (t) { shown = false; select(Number(t.dataset[settings.view === "word" ? "w" : "s"])); }
    }
  };
  main.onchange = (e) => {
    if (e.target.id === "pron") setting("pron", e.target.value);
    if (e.target.id === "rate") setting("rate", Number(e.target.value));
    if (e.target.id === "jump") location.hash = e.target.value;
  };
  const key = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches("input,select,textarea")) return;
    if (e.key === "Escape" && selected !== null) close();
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d || (selected === null && !e.target.closest(".text"))) return;
    e.preventDefault();
    const n = selected === null ? 0 : selected + d;
    if (n >= 0 && n < size()) { shown = false; select(n); }
  };
  main.addEventListener("toggle", cardToggle, true);
  document.addEventListener("keydown", key);
  document.addEventListener("forma:lang", draw);
  draw();
  return () => {
    main.onclick = main.onchange = null;
    main.classList.remove("with-panel");
    main.removeEventListener("toggle", cardToggle, true);
    document.removeEventListener("keydown", key);
    document.removeEventListener("forma:lang", draw);
  };
}

function guided(main, alive, r) {
  setting("last", `#read/g/${r.id}`);
  const all = r.s.map(([latin, zh, en, nz, ne]) => ({ la: latin, zh, en, note: [nz, ne] }));
  const i = READINGS.indexOf(r), more = READINGS[i + 1];
  // Verse goes line by line; prose runs on.
  const blocks = r.verse ? all.map((s) => [s]) : [all.map((s, n) => ({ ...s, before: n ? " " : "" }))];
  return reader(main, alive, {
    blocks, verse: r.verse,
    top: () => html`<a class="back" href="#read">${icon("left")}${T("全部作品", "All works")}</a><h1>${local(r.title)}</h1><p class="lead">${r.id === "schola" ? "" : html`${T(r.author[1], r.author[2])}${r.year ? ` · ${r.year}` : ""}<br />`}${T(r.about)}</p>`,
    foot: () => html`<div class="pager">${r.work ? html`<a href="#read/w/${r.work}">${T("读原著", "Read the whole work")}</a>` : raw("<span></span>")}${more ? html`<a href="#read/g/${more.id}">${T(`下一篇：${more.title[1]}`, `Next: ${more.title[2]}`)}${icon("right")}</a>` : ""}</div>`,
  });
}

async function book(main, alive, work, part, page) {
  const p = work.parts[part - 1];
  main.innerHTML = html`<p class="loading">${T("正在载入……", "Loading …")}</p>`;
  const all = pages(await openText(p.file));
  if (!alive()) return;
  page = Math.min(Math.max(page, 1), all.length);
  setting("last", `#read/w/${work.id}/${part}/${page}`);
  const blocks = all[page - 1].map((para) => {
    if (para.startsWith("# ")) return Object.assign([], { heading: para.slice(2) });
    const number = para.match(/^\[(\d+[a-z]?)\]\s*/), body = number ? para.slice(number[0].length) : para;
    let at = 0;
    return sentences(body).map((s, i) => {
      const from = body.indexOf(s, at), before = body.slice(at, from);
      at = from + s.length;
      return { la: s, before, number: i ? "" : number?.[1] };
    });
  });
  const link = (n) => `#read/w/${work.id}/${part}/${n}`;
  const chapters = all.flatMap((pg, i) => pg.filter((x) => x.startsWith("# ")).map((x) => [x.slice(2), i + 1]));
  const jump = () => html`<label class="sr" for="jump">${T("跳到", "Go to")}</label><select id="jump">${chapters.length > 1
    ? html`${chapters[0][1] < page || chapters.some(([, n]) => n === page) ? "" : html`<option selected>…</option>`}${chapters.map(([name, n], i) => html`<option value="${link(n)}" ${i === chapters.findLastIndex(([, m]) => m <= page) ? raw("selected") : ""}>${name}</option>`)}`
    : all.map((_, i) => html`<option value="${link(i + 1)}" ${i + 1 === page ? raw("selected") : ""}>${i + 1} / ${all.length}</option>`)}</select>`;
  return reader(main, alive, {
    blocks, verse: work.verse,
    top: () => html`<a class="back" href="#read${work.parts.length > 1 ? `/w/${work.id}` : ""}">${icon("left")}${T(work.title[1], work.title[2])}</a><h1 lang="la">${p.name}</h1>`,
    foot: () => html`<div class="pager">${page > 1 ? html`<a href="${link(page - 1)}">${icon("left")}${T("上一页", "Previous")}</a>` : raw("<span></span>")}
      ${jump()}
      ${page < all.length ? html`<a href="${link(page + 1)}">${T("下一页", "Next")}${icon("right")}</a>` : part < work.parts.length ? html`<a href="#read/w/${work.id}/${part + 1}">${T("下一篇", "Next part")}${icon("right")}</a>` : raw("<span></span>")}</div>`,
  });
}

export default async function render(main, [kind, id, part, page], alive) {
  if (kind === "g") {
    const r = READINGS.find((x) => x.id === id);
    if (r) return guided(main, alive, r);
  }
  if (kind === "w") {
    const work = (await openLibrary()).find((w) => w.id === id);
    if (!alive()) return;
    if (work) {
      const n = work.parts.length === 1 ? 1 : Number(part);
      return work.parts[n - 1] ? book(main, alive, work, n, Number(page) || 1) : contents(main, work);
    }
  }
  return shelf(main, alive);
}
