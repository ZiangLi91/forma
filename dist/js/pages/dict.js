import { html, T, P, $ } from "../ui.js";
import { openDictionary } from "../dictionary.js";
import { wordCard, entryBlock, cardClick, cardToggle } from "./wordcard.js";

export default async function render(main, [query = ""], alive) {
  let dict = null, timer;
  const results = (q) => {
    if (!q.trim()) return html`<div class="card hint"><p>${T("可以输入：", "You can type:")}</p><ul>
      <li>${T("任何变化后的词形，不用写长音：", "any inflected form, without macrons: ")}<a href="#dict/laudabuntur">laudabuntur</a>、<a href="#dict/virumque">virumque</a></li>
      <li>${T("词的开头：", "the beginning of a word: ")}<a href="#dict/amic">amic</a></li>
      <li>${T("英文意思：", "an English meaning: ")}<a href="#dict/freedom">freedom</a></li>
      <li>${T("中文意思（常用词）：", "a Chinese meaning (common words): ")}<a href="#dict/战争">战争</a></li></ul></div>`;
    const { forms, starts, meanings } = dict.search(q);
    const list = (title, entries) => (entries.length ? html`<h2>${title}</h2><div class="results">${entries.map((e) => entryBlock(e, dict))}</div>` : "");
    return html`${forms?.groups.length ? html`<div class="card">${wordCard(q.trim(), dict)}</div>` : ""}
      ${list(T("以此开头的词", "Words that begin so"), starts)}${list(T("意思相符的词", "Words with this meaning"), meanings)}
      ${!forms?.groups.length && !starts.length && !meanings.length ? html`<p class="card none">${T("没有找到。试试只输入词的开头。", "Nothing found. Try only the beginning of the word.")}</p>` : ""}`;
  };
  const draw = () => {
    main.innerHTML = html`<h1>${T("词典", "Dictionary")}</h1>
      <input class="search" id="q" type="search" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="60" value="${query}"
        placeholder="${P("拉丁语、中文或英文", "Latin, Chinese or English")}" aria-label="${P("查词", "Look up")}" />
      <div id="results">${dict ? results(query) : html`<p class="loading">${T("正在载入词典……", "Loading the dictionary …")}</p>`}</div>
      <p class="source">${T("词典数据：Whitaker's Words；Lewis & Short（Perseus，CC BY-SA）；词源来自维基词典（CC BY-SA）。中文释义由机器起草，只审校了最常用的约 2,400 个词，其余抽查约一成不全或不准，请以英文为准。", "Dictionaries: Whitaker's Words; Lewis & Short (Perseus, CC BY-SA); origins from Wiktionary (CC BY-SA). The Chinese glosses were drafted by machine and only the commonest 2,400 were checked one by one.")}</p>`;
  };
  draw();
  if (matchMedia("(pointer: fine)").matches) $("#q", main).focus();
  main.oninput = (e) => {
    if (e.target.id !== "q") return;
    query = e.target.value;
    clearTimeout(timer);
    timer = setTimeout(() => {
      history.replaceState(null, "", query.trim() ? `#dict/${encodeURIComponent(query.trim())}` : "#dict");
      if (dict) $("#results", main).innerHTML = results(query);
    }, 200);
  };
  main.onclick = (e) => { if (dict) cardClick(e, dict); };
  main.addEventListener("toggle", cardToggle, true);
  document.addEventListener("forma:lang", draw);
  const stop = () => {
    clearTimeout(timer);
    main.oninput = main.onclick = null;
    main.removeEventListener("toggle", cardToggle, true);
    document.removeEventListener("forma:lang", draw);
  };
  try { dict = await openDictionary(); } catch (e) { stop(); throw e; }
  if (alive()) $("#results", main).innerHTML = results(query);
  return stop;
}
