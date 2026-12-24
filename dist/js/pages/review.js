import { html, T, P, la, icon, $ } from "../ui.js";
import { records, words, wordKey, rateWord, toggleWord } from "../store.js";
import { reviewState, present, solution, TOPICS } from "../exercises.js";
import { say } from "./practice.js";

export default function render(main) {
  let shown = false, all = false;
  const label = (s) => (Array.isArray(s) ? (Array.isArray(s[0]) ? s.map((x, i) => html`${i ? " · " : ""}${T(x)}`) : T(s)) : la(s));
  const gloss = (w) => (w.zh ? T(w.zh, w.gloss) : html`<span lang="en">${w.gloss}</span>`);
  function flashcards() {
    const list = words(), due = list.filter((w) => w.due <= Date.now()).sort((a, b) => a.due - b.due), w = due[0];
    return html`<h2>${T("生词卡", "Word cards")}</h2>
      ${!list.length ? html`<p class="card none">${T("阅读或查词典时点星号，词就会出现在这里。", "Tap the star in the reader or dictionary and the word will appear here.")}</p>`
        : w ? html`<div class="card flash"><p class="kind">${T(`今天还有 ${due.length} 个`, `${due.length} due now`)}</p><p class="big" lang="la">${w.orth}</p>
          <button class="round" data-say="${w.orth}" aria-label="${P("朗读", "Listen")}">${icon("sound")}</button>
          ${shown ? html`<p class="gloss">${gloss(w)}</p><div class="actions"><button class="plain" data-rate="0">${T("没记住", "Forgot")}</button><button class="primary" data-rate="1">${T("记住了", "Knew it")}</button></div>`
            : html`<div class="actions"><button class="primary" data-show>${T("看意思", "Show meaning")}</button></div>`}</div>`
          : html`<p class="card none">${T("今天的词都复习完了。", "All words are done for now.")}</p>`}
      ${list.length ? html`<details class="card"><summary>${T(`全部生词（${list.length}）`, `All words (${list.length})`)}</summary><ul class="rows">${list.map((x) => html`<li><a href="#dict/${x.lemma}" lang="la">${x.orth}</a><span>${gloss(x)}</span><button class="round" data-drop="${wordKey(x)}" aria-label="${P("移除", "Remove")}">${icon("close")}</button></li>`)}</ul></details>` : ""}`;
  }
  function draw() {
    const open = reviewState(records().events).filter((x) => x.unresolved).sort((a, b) => b.history.at(-1).at.localeCompare(a.history.at(-1).at));
    main.innerHTML = html`<h1>${T("复习", "Review")}</h1><h2>${T("错题", "Mistakes")}</h2>
      ${open.length ? html`<div class="card"><div class="row"><p>${T(`${open.length} 道题待复习。连续独立答对两次就会移出。`, `${open.length} to review. Two right answers in a row clear a question.`)}</p><a class="primary" href="#practice/review">${T("练习错题", "Practise them")}</a></div>
        <ul class="rows">${open.slice(0, all ? open.length : 8).map(({ q, recovery }) => {
          const p = present(q), t = TOPICS.find((x) => x.id === q.topic);
          return html`<li><span class="what"><small>${T(t.zh, t.en)}</small><b lang="la">${p.sentence ?? p.big}</b>${p.chips ? html` ${p.chips.map((c) => html`${T(c)} `)}` : ""}</span><span>${label(solution(q))}</span><small>${recovery} / 2</small></li>`;
        })}</ul>${open.length > 8 && !all ? html`<button class="plain" data-all>${T("显示全部", "Show all")}</button>` : ""}</div>`
        : html`<p class="card none">${T("没有待复习的错题。", "No mistakes waiting.")}</p>`}
      ${flashcards()}`;
  }
  draw();
  main.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.say) say(b.dataset.say);
    else if ("show" in b.dataset) { shown = true; draw(); $("[data-rate='1']", main).focus(); }
    else if ("all" in b.dataset) { all = true; draw(); }
    else if (b.dataset.rate) {
      const w = words().filter((x) => x.due <= Date.now()).sort((x, y) => x.due - y.due)[0];
      if (w) rateWord(wordKey(w), b.dataset.rate === "1");
      shown = false;
      draw();
      $("[data-show]", main)?.focus();
    } else if (b.dataset.drop) {
      const w = words().find((x) => wordKey(x) === b.dataset.drop);
      if (w) toggleWord(w);
      draw();
      $("details.card", main)?.setAttribute("open", "");
    }
  };
  document.addEventListener("forma:lang", draw);
  return () => { main.onclick = null; document.removeEventListener("forma:lang", draw); };
}
