import { html, T, P, $, toast } from "../ui.js";
import { records, clearRecords, clearSession, exportAll, importAll, words } from "../store.js";
import { statistics, TOPICS } from "../exercises.js";
import { CASES, NUMBERS, DECLENSIONS } from "../morph.js";

const rate = (b) => (b.total ? Math.round((b.correct / b.total) * 100) : null);
export default function render(main) {
  let asking = false, copy = "";
  const bar = (name, b) => html`<li><span>${T(name)}</span><span class="track"><i style="width:${rate(b) ?? 0}%"></i></span><span class="num">${b.total ? `${rate(b)}%` : "–"} <small>${b.correct}/${b.total}</small></span></li>`;
  function draw() {
    const { events, kept } = records(), s = statistics(events);
    const days = new Set(events.map((e) => new Date(e.at).toDateString())).size;
    main.innerHTML = html`<h1>${T("进度", "Progress")}</h1>
      <div class="stats">${[[rate(s) === null ? "–" : `${rate(s)}%`, "正确率", "Accuracy"], [s.total, "独立作答", "Answered"], [s.bestStreak, "最长连对", "Best streak"], [days, "练习天数", "Days"], [words().length, "生词", "Saved words"]].map(([n, zh, en]) => html`<div class="card"><b>${n}</b><span>${T(zh, en)}</span></div>`)}</div>
      <section class="card"><h2>${T("各项练习", "By topic")}</h2><ul class="bars">${TOPICS.map((t) => bar([t.zh, t.en], s.byTopic[t.id]))}</ul></section>
      <div class="two"><section class="card"><h2>${T("名词：按格", "Nouns by case")}</h2><ul class="bars">${CASES.map((c) => bar([c.zh, c.en], s.byCase[c.id]))}</ul></section>
      <section class="card"><h2>${T("名词：按变格和数", "Nouns by declension and number")}</h2><ul class="bars">${[1, 2, 3, 4, 5].map((d) => bar([DECLENSIONS[d].zh, DECLENSIONS[d].en], s.byDecl[d]))}${NUMBERS.map((n) => bar([n.zh, n.en], s.byNumber[n.id]))}</ul></section></div>
      <p class="kind">${T("看过答案的题不计入正确率。", "Questions whose answer you asked to see do not count.")}</p>
      <section class="card"><h2>${T("备份", "Backup")}</h2><p>${T("记录只存在这台设备的这个浏览器里。换设备或清理浏览器之前，请先导出。", "Your records live only in this browser. Export them before you change device or clear the browser.")}</p>
        ${kept.length ? html`<p class="kind">${T(`另有 ${kept.length} 条记录这个版本不认识，已原样保留。`, `${kept.length} records this version does not know are kept as they are.`)}</p>` : ""}
        <div class="actions"><button class="primary" data-act="export">${T("导出", "Export")}</button><button class="plain" data-act="copy">${T("复制备份文字", "Copy as text")}</button>
          <label class="plain file">${T("导入备份", "Import")}<input type="file" accept=".json,application/json" /></label></div>
        ${copy ? html`<textarea readonly rows="5" aria-label="${P("备份文字", "Backup text")}">${copy}</textarea>` : ""}
      </section>
      <section class="card"><h2>${T("清空练习记录", "Erase practice records")}</h2>${asking ? html`<p>${T("确定清空吗？不能撤销，生词会保留。", "Erase them? This cannot be undone. Saved words stay.")}</p><div class="actions"><button class="danger" data-act="erase">${T("清空", "Erase")}</button><button class="plain" data-act="keep">${T("取消", "Cancel")}</button></div>`
        : html`<button class="plain" data-act="ask">${T("清空……", "Erase …")}</button>`}</section>
      <p class="source">${T("开源项目，代码为 MIT 许可。", "Open source, MIT licence.")} <a href="https://github.com/ZiangLi91/forma">GitHub</a> · <a href="data/SOURCES.md">${T("词典和文本来源", "Sources of dictionaries and texts")}</a></p>`;
  }
  draw();
  main.onclick = async (e) => {
    const act = e.target.closest("button")?.dataset.act;
    if (act === "export") {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([exportAll()], { type: "application/json" }));
      a.download = `forma-${new Date().toLocaleDateString("sv")}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } else if (act === "copy") {
      try { await navigator.clipboard.writeText(exportAll()); toast("已复制。", "Copied."); } catch { copy = exportAll(); draw(); $("textarea", main).select(); }
    } else if (act === "ask" || act === "keep") { asking = act === "ask"; draw(); }
    else if (act === "erase") {
      clearRecords();
      clearSession();
      asking = false;
      document.dispatchEvent(new CustomEvent("forma:records"));
      draw();
    }
  };
  main.onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const n = importAll(await file.text());
      if (!n.saved) toast("已读入备份，但浏览器没能保存，关掉网页后会消失。", "The backup was read, but the browser could not save it; it will be gone when you close the page.");
      else toast(`已导入 ${n.events} 条记录、${n.words} 个生词。`, `Imported ${n.events} records and ${n.words} words.`);
      document.dispatchEvent(new CustomEvent("forma:records"));
      draw();
    } catch { toast("这不是 Forma 的备份文件，没有改动任何记录。", "This is not a Forma backup. Nothing was changed."); }
    e.target.value = "";
  };
  document.addEventListener("forma:lang", draw);
  return () => { main.onclick = main.onchange = null; document.removeEventListener("forma:lang", draw); };
}
