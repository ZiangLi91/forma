import {
  CASES,
  NUMBERS,
  NOUNS,
  DECL_NAMES,
  FORMS,
  QUESTIONS,
  QUESTION_MAP,
  normalize,
  pairLabel,
  grade,
  explanation,
  addAttempt,
  statistics,
  weaknesses,
  chooseQuestion,
  validateBackup,
} from "./core.js";
import {
  emptyPracticeSession,
  restorePracticeSession,
  restartPracticeSession,
  togglePracticeSession,
  recordPracticeAttempt,
  practiceSessionEvents,
} from "./session.js";

const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const escape = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const icons = {
  pen: '<path d="m15 4 5 5M4 20l5-1L20 8a2 2 0 0 0-5-5L4 14v6Z"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  chart: '<path d="M4 4v16h17M8 15v-4M13 15V7M18 15v-6"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4M12 14v3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  shuffle:
    '<path d="M3 6h3c5 0 6 12 11 12h4M18 15l3 3-3 3M3 18h3c2 0 3-2 4-4m4-4c1-2 2-4 4-4h3M18 3l3 3-3 3"/>',
  target:
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  repeat:
    '<path d="m18 3 3 3-3 3M21 6H7a4 4 0 0 0-4 4m3 11-3-3 3-3M3 18h14a4 4 0 0 0 4-4"/>',
  book: '<path d="M12 5v16M12 5C8 2 4 3 2 4v15c4-2 7-1 10 2 3-3 6-4 10-2V4c-2-1-6-2-10 1Z"/>',
  spark:
    '<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
};
function renderIcons() {
  $$("[data-icon]").forEach((el) => {
    el.innerHTML = `<svg viewBox="0 0 24 24" class="icon" aria-hidden="true">${icons[el.dataset.icon] || icons.info}</svg>`;
  });
}
const STORAGE_KEY = "forma-latina-progress-v1";
const SESSION_STORAGE_KEY = "forma-latina-session-v1";
let practiceSession = emptyPracticeSession(),
  sessionStorageProblem = "";
try {
  practiceSession = restorePracticeSession(
    JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY)),
  );
} catch (err) {
  sessionStorageProblem = "本次统计暂时无法保存，刷新可能丢失";
}
let storageProblem = "",
  reviewFilter = "open",
  activeTable = "puella";
let state = {
  events: [],
  mode: "mixed",
  type: "both",
  noun: "all",
  turn: 0,
  current: null,
  page: "practice",
};
try {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    const saved = JSON.parse(raw);
    const events = validateBackup({
      app: "forma-latina",
      version: 1,
      events: saved.events,
    });
    state = { ...state, events };
    if (["mixed", "weak", "review"].includes(saved.mode))
      state.mode = saved.mode;
    if (["both", "produce", "recognize"].includes(saved.type))
      state.type = saved.type;
    if (["all", ...NOUNS.map((n) => n.id)].includes(saved.noun))
      state.noun = saved.noun;
    if (Number.isSafeInteger(saved.turn) && saved.turn >= 0)
      state.turn = saved.turn;
    if (["practice", "mistakes", "progress"].includes(saved.page))
      state.page = saved.page;
    const current = saved.current;
    if (
      current &&
      typeof current.id === "string" &&
      QUESTION_MAP.has(current.qid)
    ) {
      const event = events.find((e) => e.id === current.id);
      state.current = {
        id: current.id,
        qid: current.qid,
        assisted: event?.assisted ?? !!current.assisted,
        checked: !!event,
        draft:
          typeof event?.answer === "string"
            ? event.answer
            : typeof current.draft === "string"
              ? current.draft.slice(0, 100)
              : "",
        selected: Array.isArray(event?.answer)
          ? event.answer
          : Array.isArray(current.selected)
            ? current.selected.filter((p) => FORMS.some((f) => f.pair === p))
            : [],
      };
    }
  }
} catch (err) {
  storageProblem = "暂时无法读取记录，请及时导出备份";
}
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    storageProblem = "";
  } catch (err) {
    storageProblem = "记录未能保存，请导出备份";
  }
  updateSaveStatus();
}
function updateSaveStatus() {
  const el = $("#save-status"),
    problem = storageProblem || sessionStorageProblem;
  el.classList.toggle("warning", !!problem);
  el.innerHTML = `<i></i>${problem || "进度已保存至此浏览器"}`;
}
function updatePracticeSession(change) {
  // Honor the latest switch state if another open tab changed it.
  if (!sessionStorageProblem) {
    try {
      practiceSession = restorePracticeSession(
        JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY)),
      );
    } catch (err) {
      sessionStorageProblem = "本次统计暂时无法保存，刷新可能丢失";
    }
  }
  practiceSession = change(practiceSession);
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(practiceSession));
    sessionStorageProblem = "";
  } catch (err) {
    sessionStorageProblem = "本次统计暂时无法保存，刷新可能丢失";
  }
  renderPracticeSession();
  updateSaveStatus();
}
function renderPracticeSession() {
  const events = practiceSessionEvents(practiceSession, state.events),
    s = statistics(events);
  $("#practice-session").classList.toggle(
    "is-counting",
    practiceSession.active,
  );
  $("#practice-session-state").textContent = practiceSession.active
    ? "统计中"
    : practiceSession.startedAt
      ? "已关闭"
      : "未开启";
  $("#practice-session-rate").textContent = rate(s);
  $("#practice-session-detail").textContent =
    `答对 ${s.correct} / 独立作答 ${s.total} · 辅助 ${s.assisted} 题`;
  $("#session-toggle").textContent = practiceSession.active
    ? "关闭统计"
    : practiceSession.startedAt
      ? "继续统计"
      : "开始统计";
  $("#session-toggle").setAttribute(
    "aria-pressed",
    String(practiceSession.active),
  );
  $("#practice-session-hint").textContent = practiceSession.active
    ? "统计开启期间的提交；重新统计会从零开始。"
    : practiceSession.startedAt
      ? "结果已保留。继续统计可接着记，重新统计可从零开始。"
      : "点击开始统计，从下一次提交起单独计算正确率。";
}
function uid() {
  return (
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}
function rate(s) {
  return s.total ? `${Math.round((s.correct / s.total) * 100)}%` : "—";
}
function dayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function dateLabel(at) {
  return new Date(at).toLocaleString("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}
function q() {
  return state.current ? QUESTION_MAP.get(state.current.qid) : null;
}
function syncCurrentResult() {
  if (!state.current) return;
  const event = state.events.find((e) => e.id === state.current.id);
  if (!event) return;
  state.current.checked = true;
  state.current.assisted = event.assisted;
  if (Array.isArray(event.answer)) state.current.selected = event.answer;
  else state.current.draft = event.answer;
}
function makeCurrent(question) {
  return question
    ? {
        id: uid(),
        qid: question.id,
        assisted: false,
        checked: false,
        draft: "",
        selected: [],
      }
    : null;
}
function selectNext({ forced = null, increment = false } = {}) {
  if (increment) state.turn++;
  const next =
    forced ||
    chooseQuestion(state.events, {
      mode: state.mode,
      type: state.type,
      noun: state.noun,
      previous: state.current?.qid,
      turn: state.turn,
    });
  state.current = makeCurrent(next);
  save();
  renderPractice();
}
if (!state.current)
  state.current = makeCurrent(
    chooseQuestion(state.events, {
      mode: state.mode,
      type: state.type,
      noun: state.noun,
      turn: state.turn,
    }),
  );
function setPage(page) {
  state.page = page;
  ["practice", "mistakes", "progress"].forEach(
    (p) => ($(`#${p}-page`).hidden = p !== page),
  );
  $$("[data-page]").forEach((el) => {
    el.classList.toggle("active", el.dataset.page === page);
    if (el.dataset.page === page) el.setAttribute("aria-current", "page");
    else el.removeAttribute("aria-current");
  });
  $("#page-name").textContent = {
    practice: "开始练习",
    mistakes: "错题回顾",
    progress: "学习进度",
  }[page];
  if (page === "mistakes") renderMistakes();
  if (page === "progress") renderProgress();
  save();
  window.scrollTo({ top: 0, behavior: "instant" });
}
function renderPractice() {
  $$("[data-mode]").forEach((el) => {
    const selected = el.dataset.mode === state.mode;
    el.classList.toggle("selected", selected);
    el.setAttribute("aria-pressed", String(selected));
  });
  $("#question-style").value = state.type;
  $("#noun-filter").value = state.noun;
  const hasHistory = state.events.length > 0;
  $("#mode-note").textContent =
    state.mode === "mixed"
      ? `均衡覆盖${state.noun === "all" ? "五类名词" : "所选名词"}；${state.type === "both" ? "每 4 题穿插 1 道格数识别。" : state.type === "produce" ? "专注写出完整词形。" : "专注识别格与数的全部可能。"}`
      : state.mode === "weak"
        ? hasHistory
          ? "优先练习已出现的弱项；当前范围没有弱项时，从全范围开始。"
          : "还没有练习记录。先从全范围开始，之后会自动聚焦弱项。"
        : "只练待巩固错题；同一道题连续独立答对 2 次，即完成巩固。";
  $("#session-count").textContent =
    `练习第 ${String(state.turn + 1).padStart(2, "0")} 题`;
  $("#input-error").textContent = "";
  $("#feedback").innerHTML = "";
  const current = q();
  $("#answer-form").hidden = !current;
  $(".exercise-bottom").hidden = !current;
  if (!current) {
    $("#question-type").textContent = "回顾完成";
    $("#question-area").innerHTML =
      '<div class="empty-state"><span class="empty-mark">✧</span><h2>这里已经练顺了。</h2><p>当前筛选范围没有待巩固错题。可以换个范围，或回到混合复习继续积累。</p><button class="primary-button" id="back-mixed">继续混合复习 →</button></div>';
    $("#back-mixed").onclick = () => {
      state.mode = "mixed";
      selectNext();
    };
    updateOverview();
    return;
  }
  const n = NOUNS.find((n) => n.id === current.noun),
    checked = state.current.checked;
  $("#question-type").textContent =
    current.type === "produce"
      ? "词形产出 · 凭记忆写出来"
      : "格数识别 · 找出全部可能";
  $("#question-area").innerHTML =
    `<div class="question-content"><div class="noun-meta"><b>${DECL_NAMES[n.decl]}</b> <span>· ${n.gender}</span></div><h2 class="lemma ${current.type === "recognize" ? "recognition" : ""}" lang="la">${current.type === "produce" ? n.lemma : current.form}</h2><div class="noun-meaning">${n.meaning}${current.type === "recognize" ? ` · 原形 ${n.lemma}` : ""}</div><div class="prompt-divider"></div>${current.type === "produce" ? `<p class="prompt-label">请写出这个词的</p><div class="target-chips"><span>${CASES.find((c) => c.id === current.case).label}</span><i>·</i><span>${NUMBERS.find((x) => x.id === current.number).label}</span></div>` : '<p class="prompt-label">请选择所有可能的「格 + 数」组合</p>'}</div>`;
  if (current.type === "produce") {
    $("#answer-area").innerHTML =
      '<label class="answer-label" for="latin-answer">你的答案</label><div class="input-wrap"><input id="latin-answer" class="answer-input" type="text" lang="la" placeholder="写下你记得的词形…" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="done" maxlength="100" aria-describedby="answer-hint input-error"></div><p class="input-hint" id="answer-hint">不必输入长音符号 · 忽略大小写与首尾空格</p>';
    const input = $("#latin-answer");
    input.value = state.current.draft;
    input.disabled = checked;
    input.oninput = () => {
      state.current.draft = input.value;
      $("#input-error").textContent = "";
      save();
    };
  } else {
    $("#answer-area").innerHTML =
      `<p class="recognize-hint">长音符号已省略 · 可多选 · 只考这五格的常用形式</p><div class="choices" role="group" aria-label="选择格与数"><div class="choices-header"><span></span><span>单数</span><span>复数</span></div>${CASES.map(
        (c) =>
          `<div class="choice-row"><span>${c.label}</span>${NUMBERS.map(
            (num) => {
              const pair = `${c.id}-${num.id}`;
              return `<label class="pair-choice"><input type="checkbox" value="${pair}" aria-label="${c.label}${num.label}" ${state.current.selected.includes(pair) ? "checked" : ""} ${checked ? "disabled" : ""}><span>${c.label}${num.label}</span></label>`;
            },
          ).join("")}</div>`,
      ).join("")}</div>`;
    $$(".choices input").forEach(
      (input) =>
        (input.onchange = () => {
          state.current.selected = $$(".choices input:checked").map(
            (el) => el.value,
          );
          $("#input-error").textContent = "";
          save();
        }),
    );
  }
  $("#submit-answer").hidden = checked;
  $("#next-question").hidden = !checked;
  $("#keyboard-tip").textContent = checked
    ? "Enter 继续下一题"
    : "Enter 检查答案";
  if (checked) renderFeedback();
  updateOverview();
}
function renderFeedback() {
  const current = q(),
    event = state.events.find((e) => e.id === state.current.id);
  if (!event) return;
  const result = grade(current, event.answer),
    assisted = event.assisted;
  const heading = assisted
    ? result.correct
      ? "查表后答对了，再独立试一次。"
      : "先看清这次的变化。"
    : result.correct
      ? "答对了，把这个词形记住。"
      : "差一点，把这个词尾留下来。";
  const answer =
    current.type === "produce"
      ? current.form
      : current.targets.map(pairLabel).join(" / ");
  $("#feedback").innerHTML =
    `<div class="feedback-box ${!result.correct ? "wrong" : assisted ? "assisted" : ""}"><div class="feedback-title"><span aria-hidden="true">${result.correct ? "✓" : "↺"}</span>${heading}</div>${!result.correct ? `<p>正确答案</p><p class="${current.type === "produce" ? "feedback-answer" : ""}">${answer}</p>` : ""}<p>${explanation(current)}</p>${result.variant ? "<p>你写的是合法变体 manū；本练习默认展示常用形式 manuī。</p>" : ""}${assisted ? '<p class="feedback-extra">本题已标记辅助作答，不计入独立正确率与巩固次数。</p>' : ""}</div>`;
  const input = $("#latin-answer");
  if (input) input.classList.add(result.correct ? "correct" : "incorrect");
}
function submitAnswer(event) {
  event?.preventDefault();
  if (!state.current || state.current.checked) return;
  const current = q(),
    answer =
      current.type === "produce"
        ? $("#latin-answer").value
        : $$(".choices input:checked").map((el) => el.value),
    result = grade(current, answer);
  if (!result.valid) {
    $("#input-error").textContent =
      current.type === "produce"
        ? "先写一个词形，再检查答案。"
        : "请至少选择一种格与数组合。";
    $("#latin-answer")?.focus();
    return;
  }
  const attempt = {
    id: state.current.id,
    qid: current.id,
    answer,
    assisted: state.current.assisted,
    at: new Date().toISOString(),
  };
  const previousEvents = state.events;
  state.events = addAttempt(state.events, attempt);
  state.current.checked = true;
  if (state.events !== previousEvents)
    updatePracticeSession((session) =>
      recordPracticeAttempt(session, attempt.id),
    );
  if (current.type === "produce") state.current.draft = answer;
  else state.current.selected = answer;
  save();
  renderPractice();
  $("#next-question").focus({ preventScroll: true });
  $("#feedback").scrollIntoView({ block: "nearest", behavior: "auto" });
}
function updateOverview() {
  renderPracticeSession();
  const today = state.events.filter((e) => dayKey(new Date(e.at)) === dayKey()),
    s = statistics(today),
    all = statistics(state.events),
    pending = weaknesses(state.events).filter((x) => x.unresolved).length;
  $("#today-date").textContent = new Date().toLocaleDateString("zh-CN", {
    month: "long",
    day: "numeric",
  });
  $("#today-total").textContent = today.length;
  $("#daily-ring").style.setProperty(
    "--completion",
    `${Math.min((today.length / 20) * 100, 100)}%`,
  );
  $("#daily-ring").setAttribute(
    "aria-label",
    `今天已练 ${today.length} 题，轻目标 20 题`,
  );
  $("#today-rate").textContent = rate(s);
  $("#current-streak").textContent = all.streak;
  $("#daily-caption").textContent =
    today.length >= 20 ? "今日小目标，完成了。" : "一点一滴，也在向前。";
  $("#today-footer").textContent = today.length
    ? `独立作答 ${s.total} 次${s.assisted ? ` · 查表辅助 ${s.assisted} 次` : ` · 再积累一道题。`}`
    : "从一道题开始。";
  $$("[data-mistake-count]").forEach((el) => {
    el.textContent = pending;
    el.dataset.zero = String(pending === 0);
  });
}
function renderMistakes() {
  const all = weaknesses(state.events).filter((x) => x.wrong),
    open = all.filter((x) => x.unresolved),
    resolved = all.filter((x) => !x.unresolved);
  $("#open-count").textContent = open.length;
  $("#resolved-count").textContent = resolved.length;
  $$("[data-review-filter]").forEach((el) => {
    el.classList.toggle("selected", el.dataset.reviewFilter === reviewFilter);
    el.setAttribute(
      "aria-pressed",
      String(el.dataset.reviewFilter === reviewFilter),
    );
  });
  $("#start-review").disabled = !open.length;
  const list = (reviewFilter === "open" ? open : resolved).sort(
    (a, b) => b.weight - a.weight || b.wrong - a.wrong,
  );
  if (!list.length) {
    $("#mistake-list").innerHTML =
      `<div class="empty-state"><span class="empty-mark">✧</span><h2>${reviewFilter === "open" ? "没有待巩固的错题。" : "让一次答错，变成两次记住。"}</h2><p>${reviewFilter === "open" ? "练习中的错题会自动出现在这里。先去写几个词尾吧。" : "错题连续独立答对两次后，会出现在这里。"}</p><button class="primary-button" id="empty-practice">回到练习 →</button></div>`;
    $("#empty-practice").onclick = () => setPage("practice");
    return;
  }
  $("#mistake-list").innerHTML = list
    .map((x) => {
      const n = NOUNS.find((n) => n.id === x.q.noun),
        lastWrong = x.history.findLast((e) => !e.correct);
      const wrong = Array.isArray(lastWrong.answer)
        ? lastWrong.answer.map(pairLabel).join("、")
        : escape(lastWrong.answer);
      const answer =
        x.q.type === "produce"
          ? x.q.form
          : x.q.targets.map(pairLabel).join("、");
      return `<article class="mistake-card"><div><div class="mistake-top"><strong lang="la">${x.q.type === "produce" ? n.lemma : x.q.form}</strong><span class="small-tag">${x.q.type === "produce" ? "词形产出" : "格数识别"}</span></div><p class="mistake-prompt">${x.q.type === "produce" ? pairLabel(x.q.targets[0]) : "找出所有格与数"} · ${DECL_NAMES[n.decl]}</p><p class="mistake-detail">曾答：${wrong}<br>应答：<em>${answer}</em></p><p class="mistake-meta">答错 ${x.wrong} 次 · 已连续独立答对 ${Math.min(x.recovery, 2)} / 2 次</p></div><div class="mistake-action"><div class="recovery" aria-hidden="true"><i class="${x.recovery >= 1 ? "filled" : ""}"></i><i class="${x.recovery >= 2 ? "filled" : ""}"></i></div><button class="secondary-button" data-retry="${x.q.id}">再练一次 ↗</button></div></article>`;
    })
    .join("");
  $$("[data-retry]").forEach(
    (btn) =>
      (btn.onclick = () => {
        state.mode = "review";
        state.type = "both";
        state.noun = "all";
        selectNext({
          forced: QUESTION_MAP.get(btn.dataset.retry),
          increment: true,
        });
        setPage("practice");
      }),
  );
}
function statRows(items) {
  return items
    .map(
      ({ label, s }) =>
        `<div class="stat-row"><div class="stat-row-label"><span>${label}</span><span>${s.correct} / ${s.total}${s.assisted ? ` · 辅助 ${s.assisted}` : ""}</span><b>${rate(s)}</b></div><div class="bar-track"><div class="bar-fill ${s.total && s.correct / s.total < 0.65 ? "low" : ""}" style="width:${s.total ? (s.correct / s.total) * 100 : 0}%"></div></div></div>`,
    )
    .join("");
}
function renderProgress() {
  const s = statistics(state.events),
    days = new Set(state.events.map((e) => dayKey(new Date(e.at))));
  const metrics = [
    ["累计作答", state.events.length, `独立 ${s.total} · 辅助 ${s.assisted}`],
    ["独立正确率", rate(s), `独立答对 ${s.correct} 题`],
    ["最长连对", s.bestStreak, "仅统计不查表作答"],
    ["练习天数", days.size, "每次回来，都有积累"],
  ];
  $("#progress-metrics").innerHTML = metrics
    .map(
      ([label, value, sub]) =>
        `<div class="metric-card"><label>${label}</label><strong>${value}</strong><small>${sub}</small></div>`,
    )
    .join("");
  $("#case-stats").innerHTML = statRows(
    CASES.map((c) => ({ label: c.label, s: s.byCase[c.id] })),
  );
  $("#decl-stats").innerHTML = statRows(
    NOUNS.map((n) => ({
      label: `${DECL_NAMES[n.decl]} · ${n.id}`,
      s: s.byDecl[n.decl],
    })),
  );
  $("#number-stats").innerHTML = statRows(
    NUMBERS.map((n) => ({ label: n.label, s: s.byNumber[n.id] })),
  );
  const daily = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - 6 + i);
    return {
      d,
      count: state.events.filter((e) => dayKey(new Date(e.at)) === dayKey(d))
        .length,
    };
  });
  const max = Math.max(1, ...daily.map((d) => d.count));
  $("#activity-chart").innerHTML =
    `<div class="activity">${daily.map(({ d, count }, i) => `<div class="activity-day" aria-label="${d.getMonth() + 1} 月 ${d.getDate()} 日，练习 ${count} 次"><b>${count || "·"}</b><span class="activity-bar" style="--height:${(count / max) * 58}px"></span><span>${i === 6 ? "今天" : `${d.getMonth() + 1}/${d.getDate()}`}</span></div>`).join("")}</div>`;
  $("#history-list").innerHTML = state.events.length
    ? [...state.events]
        .reverse()
        .slice(0, 20)
        .map((e) => {
          const current = QUESTION_MAP.get(e.qid),
            n = NOUNS.find((n) => n.id === current.noun);
          return `<div class="history-row"><time datetime="${e.at}">${dateLabel(e.at)}</time><div><strong>${current.type === "produce" ? n.lemma : current.form}</strong>${current.type === "produce" ? pairLabel(current.targets[0]) : "格数识别"}</div><span class="history-result ${e.assisted ? "assisted" : !e.correct ? "wrong" : ""}">${e.assisted ? "辅助 · " : ""}${e.correct ? "正确" : "待复习"}</span></div>`;
        })
        .join("")
    : '<p class="history-empty">第一道题，就是这份记录的开始。</p>';
}
function openTable() {
  if (!q()) return;
  if (!state.current.checked) {
    state.current.assisted = true;
    save();
  }
  activeTable = q().noun;
  $("#table-assistance").textContent = state.current.checked
    ? "答案已提交，查看参考表不会改变本题记录。"
    : "本题已标记为辅助作答，不计入独立正确率。下一题重新开始。";
  renderTable();
  $("#table-dialog").showModal();
}
function renderTable() {
  $("#table-tabs").innerHTML = NOUNS.map(
    (n) =>
      `<button class="${activeTable === n.id ? "selected" : ""}" aria-pressed="${activeTable === n.id}" data-table-noun="${n.id}">${n.lemma}</button>`,
  ).join("");
  const n = NOUNS.find((n) => n.id === activeTable);
  $("#table-content").innerHTML =
    `<p class="table-meta">${n.lemma}, ${n.genitive} · ${n.meaning} · ${DECL_NAMES[n.decl]}</p><table class="decl-table"><caption class="sr-only">${n.lemma} 的五格单复数变格表</caption><thead><tr><th scope="col">格</th><th scope="col">单数</th><th scope="col">复数</th></tr></thead><tbody>${CASES.map((c, i) => `<tr><td>${c.label}</td>${NUMBERS.map((num) => `<td lang="la" class="${q()?.noun === activeTable && q()?.targets.includes(`${c.id}-${num.id}`) ? "highlight" : ""}">${n.forms[num.id][i]}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  $$("[data-table-noun]").forEach(
    (btn) =>
      (btn.onclick = () => {
        activeTable = btn.dataset.tableNoun;
        renderTable();
      }),
  );
}
$("#answer-form").addEventListener("submit", submitAnswer);
$("#session-toggle").onclick = () =>
  updatePracticeSession((session) => togglePracticeSession(session));
$("#session-restart").onclick = () =>
  updatePracticeSession(() => restartPracticeSession());
$("#next-question").onclick = () => {
  selectNext({ increment: true });
  const input = $("#latin-answer");
  if (input) input.focus({ preventScroll: true });
  $(".exercise-toolbar").scrollIntoView({ block: "nearest", behavior: "auto" });
};
$$("[data-page]").forEach(
  (el) => (el.onclick = () => setPage(el.dataset.page)),
);
$(".brand").onclick = (e) => {
  e.preventDefault();
  setPage("practice");
};
$$("[data-mode]").forEach(
  (el) =>
    (el.onclick = () => {
      if (el.dataset.mode === state.mode) return;
      state.mode = el.dataset.mode;
      selectNext();
    }),
);
$("#question-style").onchange = (e) => {
  state.type = e.target.value;
  selectNext();
};
$("#noun-filter").onchange = (e) => {
  state.noun = e.target.value;
  selectNext();
};
$("#show-table").onclick = openTable;
$("#help-open").onclick = () => $("#help-dialog").showModal();
$("#mobile-help").onclick = () => $("#help-dialog").showModal();
$$("[data-close]").forEach(
  (btn) => (btn.onclick = () => $(`#${btn.dataset.close}`).close()),
);
$$("dialog").forEach((dialog) =>
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        dialog.close();
    }
  }),
);
$$("[data-review-filter]").forEach(
  (btn) =>
    (btn.onclick = () => {
      reviewFilter = btn.dataset.reviewFilter;
      renderMistakes();
    }),
);
$("#start-review").onclick = () => {
  state.mode = "review";
  state.type = "both";
  state.noun = "all";
  selectNext();
  setPage("practice");
};
$("#export-data").onclick = () => {
  const data = {
    app: "forma-latina",
    version: 1,
    exportedAt: new Date().toISOString(),
    events: state.events,
  };
  const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = `forma-progress-${dayKey()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  $("#backup-message").textContent =
    `已导出 ${state.events.length} 条记录。可在其他设备导入继续。`;
};
$("#import-data").onclick = () => $("#import-file").click();
$("#import-file").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    if (file.size > 20 * 1024 * 1024)
      throw new Error("文件太大，请选择 20 MB 以内的进度备份。");
    const incoming = validateBackup(JSON.parse(await file.text())),
      seen = new Set(state.events.map((e) => e.id));
    const fresh = incoming.filter((e) => !seen.has(e.id));
    state.events = [...state.events, ...fresh].sort(
      (a, b) => Date.parse(a.at) - Date.parse(b.at),
    );
    syncCurrentResult();
    save();
    renderPractice();
    renderProgress();
    $("#backup-message").textContent =
      `已合并 ${fresh.length} 条记录，跳过 ${incoming.length - fresh.length} 条重复记录。`;
  } catch (err) {
    $("#backup-message").textContent =
      err instanceof SyntaxError
        ? "文件不是有效的 JSON 备份；原有记录未改变。"
        : `${err.message} 原有记录未改变。`;
  }
  e.target.value = "";
};
document.addEventListener("keydown", (e) => {
  if (
    e.key === "Enter" &&
    !e.isComposing &&
    state.page === "practice" &&
    state.current?.checked &&
    !document.querySelector("dialog[open]") &&
    !["BUTTON", "SELECT", "A"].includes(document.activeElement.tagName)
  ) {
    e.preventDefault();
    $("#next-question").click();
  }
});
window.addEventListener("storage", (e) => {
  if (e.key === SESSION_STORAGE_KEY) {
    try {
      practiceSession = restorePracticeSession(JSON.parse(e.newValue));
      sessionStorageProblem = "";
      renderPracticeSession();
      updateSaveStatus();
    } catch (err) {
      /* Keep the current session if another tab supplies malformed data. */
    }
    return;
  }
  if (e.key !== STORAGE_KEY || !e.newValue) return;
  try {
    const other = JSON.parse(e.newValue),
      events = validateBackup({
        app: "forma-latina",
        version: 1,
        events: other.events,
      }),
      seen = new Set(state.events.map((e) => e.id));
    const fresh = events.filter((e) => !seen.has(e.id));
    if (fresh.length) {
      state.events = [...state.events, ...fresh].sort(
        (a, b) => Date.parse(a.at) - Date.parse(b.at),
      );
      syncCurrentResult();
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ ...other, events: state.events }),
        );
        storageProblem = "";
      } catch (err) {
        storageProblem = "记录未能保存，请导出备份";
      }
      updateSaveStatus();
      renderPractice();
      if (state.page === "progress") renderProgress();
      if (state.page === "mistakes") renderMistakes();
    }
  } catch (err) {
    /* Invalid data from another tab does not replace local progress. */
  }
});
$("#noun-list").innerHTML = NOUNS.map(
  (n) =>
    `<div class="noun-row"><div><span class="noun-latin" lang="la">${n.lemma}</span><span class="noun-chinese">${n.meaning}</span></div><span class="decl-badge">${["", "Ⅰ", "Ⅱ", "Ⅲ", "Ⅳ", "Ⅴ"][n.decl]}</span></div>`,
).join("");
renderIcons();
renderPractice();
setPage(state.page);
updateSaveStatus();
