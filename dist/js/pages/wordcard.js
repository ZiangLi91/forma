// The card that explains one word: used by the reader and the dictionary.
import { html, T, P, la, icon, raw } from "../ui.js";
import { settings, toggleWord, words, wordKey } from "../store.js";
import { lewisShort } from "../dictionary.js";
import { POS, GENDER, parseLabels } from "../labels.js";
import { ipa, syllables, syllabify, stressIndex } from "../pronounce.js";
import { rootOf } from "../roots.js";
import { say } from "./practice.js";

/** Chinese and English meaning. Without Chinese, the English stands for both. */
export function meaning(entry, dict) {
  const zh = dict.zhOf(entry), en = entry.gloss;
  return zh ? html`<span class="t tb"><span class="zh" lang="zh-Hans">${zh}</span><span class="en" lang="en">${en}</span></span>` : html`<span lang="en">${en}</span>`;
}
const head = (e) => e.orth || e.lemma;
const saved = (e, set) => set.has(`${e.lemma}|${e.pos}`);
const sayable = (e) => head(e).replace(/[^\p{L}\p{M} ]/gu, "");

export function entryBlock(entry, dict, parses = null, open = false) {
  const root = rootOf(entry.lemma) ?? rootOf(head(entry));
  const mine = saved(entry, new Set(words().map(wordKey)));
  const labels = parses ? parseLabels(parses, entry) : [];
  return html`<article class="entry" data-lemma="${entry.lemma}" data-pos="${entry.pos}">
    <header><h3>${la(head(entry))}</h3><span class="parts" lang="la">${entry.parts}</span>
      <button class="round" data-say="${sayable(entry)}" aria-label="${P("朗读", "Listen")}">${icon("sound")}</button>
      <button class="round star" data-save aria-pressed="${mine}" aria-label="${P("收藏到复习", "Save for review")}">${icon("star")}</button></header>
    <p class="kind">${T(POS[entry.pos] ?? ["", ""])}${entry.pos === "N" && GENDER[entry.gender] ? html` · ${T(GENDER[entry.gender])}` : ""}</p>
    ${labels.length ? html`<ul class="parses">${labels.map((l) => html`<li>${T(l)}</li>`)}</ul>` : ""}
    <p class="gloss">${meaning(entry, dict)}</p>
    ${root ? html`<div class="root"><h4>${T("词源", "Origin")}</h4><p>${T(root.zh, root.en)}</p>
      <h4>${T("衍生词", "Derivatives")}</h4><p class="kin">${root.words.map((w) => html`<span><b lang="en">${w.en}</b> <span class="zh" lang="zh-Hans">${w.zh}</span></span>`)}</p></div>` : ""}
    <details class="ls" ${open ? raw("open") : ""}><summary>${T("Lewis & Short 详解（英文）", "Full Lewis & Short article")}</summary><div></div></details>
  </article>`;
}
export function pronunciation(word) {
  const parts = syllables(word), stress = parts.length > 1 ? stressIndex(syllabify(word)) : -1;
  return html`<div class="sound">${parts.length > 1 ? html`<p class="syl" lang="la">${parts.map((s, i) => html`${i ? raw("·") : ""}${i === stress ? html`<b>${s}</b>` : s}`)}</p>` : ""}
    <p class="ipa"><span>${T("古典", "Classical")} <i>${ipa(word, "classical")}</i></span> <span>${T("教会", "Church")} <i>${ipa(word, "church")}</i></span></p></div>`;
}
export function wordCard(word, dict) {
  const { enclitic, groups } = dict.analyze(word);
  // Unlikely readings wait behind a fold.
  const likely = groups.filter((g, i) => i < 3 && (i === 0 || g.score <= groups[0].score + 3)), rest = groups.filter((g) => !likely.includes(g)).slice(0, 6);
  return html`<div class="word-head"><h2 lang="la">${word}</h2><button class="round" data-say="${word}" aria-label="${P("朗读", "Listen")}">${icon("sound")}</button></div>
    ${pronunciation(word)}
    ${enclitic ? html`<p class="enclitic">${T(`带有后附词 -${enclitic}（${{ que: "和", ne: "吗", ue: "或", ve: "或", cum: "和……一起" }[enclitic] ?? ""}）`, `with the ending -${enclitic} (${{ que: "and", ne: "question", ue: "or", ve: "or", cum: "with" }[enclitic] ?? ""})`)}</p>` : ""}
    ${likely.map((g) => entryBlock(g.entry, dict, g.parses))}
    ${rest.length ? html`<details><summary>${T(`其他可能（${rest.length}）`, `Other possibilities (${rest.length})`)}</summary>${rest.map((g) => entryBlock(g.entry, dict, g.parses))}</details>` : ""}
    ${groups.length ? "" : html`<p class="none">${T("词典里没有找到，可能是人名、地名或少见的拼法。", "Not in the dictionary: perhaps a name or a rare spelling.")}</p>`}`;
}
/** Buttons inside any word card. Returns true when it handled the click. */
export function cardClick(e, dict) {
  const speakButton = e.target.closest("[data-say]");
  if (speakButton) { say(speakButton.dataset.say); return true; }
  const save = e.target.closest("[data-save]");
  if (save) {
    const box = save.closest("[data-lemma]"), { lemma, pos } = box.dataset;
    const entry = dict.find(lemma, pos);
    const on = toggleWord({ lemma, pos, orth: head(entry), gloss: entry.gloss, zh: dict.zhOf(entry) });
    save.setAttribute("aria-pressed", on);
    return true;
  }
  return false;
}
/** Fetch the long article when its fold is opened ("toggle" does not bubble). */
export function cardToggle(e) {
  const d = e.target;
  if (!d.matches?.(".ls") || !d.open || d.dataset.loaded) return;
  d.dataset.loaded = "1";
  const box = d.querySelector("div");
  box.innerHTML = html`<p>${T("正在载入……", "Loading …")}</p>`;
  lewisShort(d.closest("[data-lemma]").dataset.lemma).then((rows) => {
    box.innerHTML = rows.length ? html`${rows.map(([, name, gen, gender, notes, senses, more]) => html`<h4 lang="la">${name}${gen ? `, ${gen}` : ""}${gender ? ` (${gender})` : ""}</h4>
      <p lang="en">${notes}</p><ol lang="en">${senses.map((s) => html`<li>${s}</li>`)}</ol>${more ? html`<p class="kind">${T(`另有 ${more} 条细分义项未收入`, `${more} finer senses left out`)}</p>` : ""}`)}`
      : html`<p>${T("Lewis & Short 没有收这个词。", "Lewis & Short has no article for this word.")}</p>`;
  }).catch(() => {
    delete d.dataset.loaded;
    d.open = false;
    box.innerHTML = html`<p>${T("没能载入，请再打开一次。", "It did not load; please open it again.")}</p>`;
  });
}
