import { html, T, TB, P, la, icon, $, toast, raw } from "../ui.js";
import { recordAttempt, records, loadSession, saveSession, clearSession, persistent } from "../store.js";
import { TOPICS, QUESTION_MAP, chooseQuestion, present, explain, solution, grade } from "../exercises.js";
import { togglePracticeSession, recordPracticeAttempt, practiceSessionEvents } from "../session.js";
import { CASES, NUMBERS, NOUNS, VERBS, TENSES, MOODS, VOICES, PERSONS, PRONOUNS, PRONOUN_GENDERS } from "../morph.js";
import { speak } from "../pronounce.js";
import { settings } from "../store.js";
import { NOTES } from "../notes.js";

// Choices last while the site is open.
const state = { topic: "noun", scope: "all", kind: "all", mode: "mixed", turn: 0, q: null, done: null, hint: false };
const touch = matchMedia("(pointer: coarse)");

export function say(text) {
  const r = speak(text, { style: settings.pron, rate: settings.rate });
  if (r === "unsupported") toast("这个浏览器不能朗读。", "This browser cannot read aloud.");
  if (r === "novoice") toast("设备没有拉丁语或意大利语语音，发音可能不准。可以在系统设置里添加意大利语语音。", "No Latin or Italian voice on this device, so it may sound wrong. You can add an Italian voice in the system settings.");
}

/** Full table of forms, with the asked form marked. */
function paradigm(q) {
  const find = (list, id) => list.find((x) => x.id === id);
  const table = (heads, rows) => html`<div class="scroll"><table class="forms"><thead><tr><th></th>${heads.map((h) => html`<th>${T(h)}</th>`)}</tr></thead><tbody>
    ${rows.map(([name, cells]) => html`<tr><th>${T(name)}</th>${cells.map(([form, on]) => html`<td ${on ? html`class="on"` : ""}>${la(form ?? "–")}</td>`)}</tr>`)}</tbody></table></div>`;
  if (q.noun) {
    const n = find(NOUNS, q.noun);
    return table(NUMBERS.map((x) => [x.zh, x.en]), CASES.map((c, i) => [[c.zh, c.en], NUMBERS.map((x) => [n.forms[x.id][i], q.targets.includes(`${c.id}-${x.id}`)])]));
  }
  if (q.verb) {
    const v = find(VERBS, q.verb), [t, m] = q.key.split(".");
    const keys = VOICES.map((x) => `${t}.${m}.${x.id}`).filter((k) => v.forms[k]);
    return html`<p class="cap">${T(`${v.lemma} · ${find(TENSES, t).zh} ${find(MOODS, m).zh}`, `${v.lemma} · ${find(TENSES, t).en} ${find(MOODS, m).en}`)}</p>
      ${table(keys.map((k) => { const x = find(VOICES, k.split(".")[2]); return [x.zh, x.en]; }), PERSONS.map((p, i) => [[p.zh, p.en], keys.map((k) => [v.forms[k][i], k === q.key && p.id === q.person])]))}`;
  }
  if (q.pronoun) {
    const p = find(PRONOUNS, q.pronoun), genders = Object.keys(p.forms);
    const cols = NUMBERS.flatMap((n) => genders.filter((g) => p.forms[g][n.id]).map((g) => [n, g]));
    return table(cols.map(([n, g]) => [`${n.zh}${PRONOUN_GENDERS[g].zh}`, `${n.en} ${PRONOUN_GENDERS[g].en}`]),
      CASES.map((c, i) => [[c.zh, c.en], cols.map(([n, g]) => [p.forms[g][n.id][i], q.case === c.id && q.number === n.id && q.gender === g])]));
  }
  return "";
}
const pairOrBoth = (label) => (Array.isArray(label) ? T(label) : la(label));

export default function render(main, args) {
  if (args[0] === "review") { state.mode = "review"; state.topic = "all"; state.scope = "all"; state.kind = "all"; state.q = null; }
  else if (args[0] === "topic" && TOPICS.some((t) => t.id === args[1])) { state.mode = "mixed"; state.topic = args[1]; state.scope = "all"; state.q = null; }
  if (args.length) history.replaceState(null, "", "#practice");
  let session = loadSession();

  function next() {
    state.done = null;
    state.hint = false;
    state.q = chooseQuestion(records().events, { ...state, previous: state.q?.id }, Math.random);
    state.turn++;
  }
  const filters = () => {
    const topic = TOPICS.find((t) => t.id === state.topic);
    const option = (v, label, now) => html`<option value="${v}" ${v === now ? raw("selected") : ""}>${label}</option>`;
    return html`
      <div class="tabs" role="group" aria-label="${P("练习内容", "Topic")}">
        ${[{ id: "all", zh: "全部", en: "All" }, ...TOPICS].map((t) => html`<button data-topic="${t.id}" aria-pressed="${t.id === state.topic}">${T(t.zh, t.en)}</button>`)}
      </div>
      <div class="filters">
        <label>${T("方式", "Mode")}<select data-f="mode">${option("mixed", P("综合练习", "Mixed"), state.mode)}${option("weak", P("专攻弱项", "Weak spots"), state.mode)}${option("review", P("只练错题", "Mistakes only"), state.mode)}</select></label>
        ${topic ? html`<label>${T("范围", "Range")}<select data-f="scope">${option("all", P("全部", "All"), state.scope)}${topic.scopes.map((s) => option(s.id, P(s.zh, s.en), state.scope))}</select></label>` : ""}
        <label>${T("题型", "Type")}<select data-f="kind">${option("all", P("填写和选择", "Write and choose"), state.kind)}${option("write", P("填写词形", "Write"), state.kind)}${option("choice", P("选择", "Choose"), state.kind)}</select></label>
      </div>`;
  };
  const scoreLine = () => {
    const own = practiceSessionEvents(session, records().events).filter((e) => !e.assisted);
    return html`<div class="session">
      <span>${session.startedAt ? html`${T("本次成绩", "This session")} <b>${own.filter((e) => e.correct).length} / ${own.length}</b>` : T("想单独记一次成绩？", "Want a score for this session?")}</span>
      <button data-s="toggle">${session.active ? T("暂停", "Pause") : session.startedAt ? T("继续", "Resume") : T("开始计分", "Start scoring")}</button>
      ${session.startedAt ? html`<button data-s="clear">${T("清零", "Reset")}</button>` : ""}</div>`;
  };
  const answerArea = (q) => {
    const off = state.done ? raw("disabled") : "";
    if (q.kind === "write")
      return html`<label class="sr" for="answer">${T("答案", "Answer")}</label>
        <input id="answer" class="answer" lang="la" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="60"
          placeholder="${P("可以不写长音", "Macrons optional")}" value="${state.done?.answer ?? ""}" ${off} />`;
    if (q.kind === "pairs") {
      const chosen = state.done?.answer ?? [];
      return html`<div class="pairs">${NUMBERS.map((n) => html`<fieldset><legend>${T(n.zh, n.en)}</legend>${CASES.map((c) => {
        const v = `${c.id}-${n.id}`;
        const mark = state.done ? (q.targets.includes(v) ? "right" : chosen.includes(v) ? "wrong" : "") : "";
        return html`<label class="${mark}"><input type="checkbox" name="a" value="${v}" ${chosen.includes(v) ? raw("checked") : ""} ${off} />${T(c.zh, c.en)}</label>`;
      })}</fieldset>`)}</div>`;
    }
    return html`<div class="options">${q.options.map((o, i) => {
      const mark = state.done ? (q.targets.includes(o.value) ? "right" : state.done.answer?.includes(o.value) ? "wrong" : "") : "";
      return html`<button type="button" class="option ${mark}" data-choice="${i}" ${off}><kbd>${i + 1}</kbd><span>${pairOrBoth(o.label)}</span></button>`;
    })}</div>`;
  };
  const feedback = (q) => {
    const d = state.done, s = solution(q);
    if (!d) return "";
    const shown = q.kind === "pairs" ? s.map((x, i) => html`${i ? raw(" · ") : ""}${T(x)}`) : pairOrBoth(s);
    return html`<section class="feedback ${d.correct && !d.assisted ? "good" : d.assisted ? "seen" : "bad"}" role="status">
      <h3>${d.assisted ? T("答案", "Answer") : d.correct ? T("正确！", "Correct!") : T("再记一下", "Not quite")}</h3>
      ${!d.correct || d.assisted || q.kind === "write" ? html`<p class="solution">${shown}</p>` : ""}
      ${TB(explain(q))}
      ${q.noun || q.verb || q.pronoun ? html`<details><summary>${T("看完整变化表", "Show the whole table")}</summary>${paradigm(q)}</details>` : ""}
    </section>`;
  };
  const card = () => {
    const q = state.q;
    if (!q) {
      const review = state.mode === "review";
      return html`<div class="card empty"><h2>${review ? T("这里没有待复习的错题", "No mistakes to review here") : T("没有符合条件的题", "No question fits these choices")}</h2>
        <button class="primary" data-act="mixed">${T("继续综合练习", "Go on with mixed practice")}</button></div>`;
    }
    const p = present(q);
    const spoken = q.sentence && !q.sentence.includes("___") ? q.sentence : p.big && q.kind !== "write" ? p.big : "";
    return html`<form class="card question" id="question">
      <div class="meta">${T(p.meta)}${spoken ? html`<button type="button" class="round" data-act="say" aria-label="${P("朗读", "Listen")}">${icon("sound")}</button>` : ""}</div>
      ${p.sentence ? html`<p class="sentence" lang="la">${p.sentence.split("___").flatMap((s, i) => (i ? [html`<i class="gap">?</i>`, s] : [s]))}</p>` : html`<p class="big" lang="la">${p.big}</p>`}
      ${p.note ? html`<p class="note">${TB(p.note)}</p>` : ""}
      <p class="ask">${T(p.ask)}${p.chips ? p.chips.map((c) => html` <strong>${T(c)}</strong>`) : ""}</p>
      ${answerArea(q)}
      ${feedback(q)}
      <div class="actions">${state.done
        ? html`<button type="button" class="primary" data-act="next">${T("下一题", "Next")}</button>`
        : html`${q.kind === "choice" ? "" : html`<button class="primary">${T("检查", "Check")}</button>`}<button type="button" class="plain" data-act="show">${T("看答案", "Show answer")}</button>`}</div>
    </form>`;
  };
  const notes = () => (state.topic === "all" ? "" : html`<details class="card rules"><summary>${T("知识要点", "Key points")}</summary><ul>${NOTES[state.topic].map((n) => html`<li>${TB(n)}</li>`)}</ul></details>`);
  function draw(focus = true) {
    main.innerHTML = html`<h1 class="sr">${T("练习", "Practice")}</h1>${filters()}${card()}${notes()}${scoreLine()}
      ${persistent ? "" : html`<p class="warn">${T("浏览器不允许保存，关掉网页后这次的记录会消失。", "The browser refuses to save, so today's records will be lost when you close the page.")}</p>`}`;
    if (!focus) return;
    if (state.done) {
      const b = $("[data-act=next]", main);
      b.focus({ preventScroll: true });
      $(".feedback", main).scrollIntoView({ block: "nearest" });
      b.scrollIntoView({ block: "nearest" });
    } else if (!touch.matches) $("#answer", main)?.focus({ preventScroll: true });
  }
  function submit(answer, assisted = false) {
    if (state.done) return;
    const result = grade(state.q, answer);
    if (!result.valid) { toast("先写出或选出答案。", "Write or choose an answer first."); return; }
    const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    recordAttempt({ id, qid: state.q.id, answer, assisted });
    if (!assisted) { session = recordPracticeAttempt(session, id); saveSession(session); }
    state.done = { answer, correct: result.correct, assisted };
    document.dispatchEvent(new CustomEvent("forma:records"));
    draw();
  }

  if (!state.q || !QUESTION_MAP.has(state.q.id)) next();
  draw();

  main.onsubmit = (e) => {
    e.preventDefault();
    if (state.done || !state.q) return;
    submit(state.q.kind === "write" ? $("#answer", main).value : [...main.querySelectorAll("[name=a]:checked")].map((x) => x.value));
  };
  main.onchange = (e) => {
    const f = e.target.dataset.f;
    if (!f) return;
    state[f] = e.target.value;
    next();
    draw(false);
    $(`[data-f=${f}]`, main)?.focus();
  };
  main.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const { topic, act, choice, s } = b.dataset;
    if (topic) { state.topic = topic; state.scope = "all"; next(); draw(false); $(`[data-topic=${topic}]`, main).focus(); }
    else if (choice !== undefined) submit([state.q.options[choice].value]);
    else if (act === "next") { next(); draw(); $("#question", main)?.scrollIntoView({ block: "nearest" }); }
    else if (act === "show") submit(state.q.kind === "write" ? state.q.form : state.q.targets, true);
    else if (act === "mixed") { state.mode = "mixed"; state.kind = "all"; next(); draw(); }
    else if (act === "say") say(state.q.sentence ?? state.q.form);
    else if (s === "toggle") { session = togglePracticeSession(session); saveSession(session); draw(false); }
    else if (s === "clear") { clearSession(); session = loadSession(); draw(false); }
  };
  const key = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches("input,select,textarea")) return;
    const b = /^[1-4]$/.test(e.key) && main.querySelector(`[data-choice="${e.key - 1}"]:not(:disabled)`);
    if (b) { e.preventDefault(); b.click(); }
  };
  const language = () => {
    const typed = $("#answer", main)?.value;
    draw(false);
    if (typed && !state.done) $("#answer", main).value = typed;
  };
  document.addEventListener("keydown", key);
  document.addEventListener("forma:lang", language);
  return () => {
    main.onsubmit = main.onchange = main.onclick = null;
    document.removeEventListener("keydown", key);
    document.removeEventListener("forma:lang", language);
  };
}
