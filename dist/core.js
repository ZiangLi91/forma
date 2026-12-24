export const CASES = [
  {
    id: "nom",
    label: "主格",
    latin: "Nominativus",
    hint: "常用来标记句子的主语。",
  },
  {
    id: "acc",
    label: "宾格",
    latin: "Accusativus",
    hint: "常用来标记直接宾语；也用于 ad 等介词之后。",
  },
  {
    id: "gen",
    label: "属格",
    latin: "Genitivus",
    hint: "常表示所属关系，可以先联想“……的”。",
  },
  {
    id: "dat",
    label: "与格",
    latin: "Dativus",
    hint: "常表示接受者或受益者，可以联想“给、为”。",
  },
  {
    id: "abl",
    label: "夺格",
    latin: "Ablativus",
    hint: "可表示工具、来源等；也用于 cum 等介词之后。",
  },
];
export const NUMBERS = [
  { id: "sg", label: "单数" },
  { id: "pl", label: "复数" },
];
export const NOUNS = [
  {
    id: "puella",
    lemma: "puella",
    genitive: "puellae",
    meaning: "女孩",
    gender: "阴性",
    decl: 1,
    forms: {
      sg: ["puella", "puellam", "puellae", "puellae", "puellā"],
      pl: ["puellae", "puellās", "puellārum", "puellīs", "puellīs"],
    },
  },
  {
    id: "servus",
    lemma: "servus",
    genitive: "servī",
    meaning: "奴隶",
    gender: "阳性",
    decl: 2,
    forms: {
      sg: ["servus", "servum", "servī", "servō", "servō"],
      pl: ["servī", "servōs", "servōrum", "servīs", "servīs"],
    },
  },
  {
    id: "rex",
    lemma: "rēx",
    genitive: "rēgis",
    meaning: "国王",
    gender: "阳性",
    decl: 3,
    forms: {
      sg: ["rēx", "rēgem", "rēgis", "rēgī", "rēge"],
      pl: ["rēgēs", "rēgēs", "rēgum", "rēgibus", "rēgibus"],
    },
  },
  {
    id: "manus",
    lemma: "manus",
    genitive: "manūs",
    meaning: "手",
    gender: "阴性",
    decl: 4,
    forms: {
      sg: ["manus", "manum", "manūs", "manuī", "manū"],
      pl: ["manūs", "manūs", "manuum", "manibus", "manibus"],
    },
  },
  {
    id: "dies",
    lemma: "diēs",
    genitive: "diēī",
    meaning: "日子",
    gender: "通常阳性",
    decl: 5,
    forms: {
      sg: ["diēs", "diem", "diēī", "diēī", "diē"],
      pl: ["diēs", "diēs", "diērum", "diēbus", "diēbus"],
    },
  },
];
export const DECL_NAMES = [
  "",
  "第一变格",
  "第二变格",
  "第三变格",
  "第四变格",
  "第五变格",
];
export const ENDINGS = {
  1: {
    sg: ["-a", "-am", "-ae", "-ae", "-ā"],
    pl: ["-ae", "-ās", "-ārum", "-īs", "-īs"],
  },
  2: {
    sg: ["-us", "-um", "-ī", "-ō", "-ō"],
    pl: ["-ī", "-ōs", "-ōrum", "-īs", "-īs"],
  },
  3: {
    sg: ["rēx（主格特形）", "-em", "-is", "-ī", "-e"],
    pl: ["-ēs", "-ēs", "-um", "-ibus", "-ibus"],
  },
  4: {
    sg: ["-us", "-um", "-ūs", "-uī", "-ū"],
    pl: ["-ūs", "-ūs", "-uum", "-ibus", "-ibus"],
  },
  5: {
    sg: ["-ēs", "-em", "-ēī", "-ēī", "-ē"],
    pl: ["-ēs", "-ēs", "-ērum", "-ēbus", "-ēbus"],
  },
};
export function normalize(value) {
  return String(value)
    .normalize("NFKC")
    .normalize("NFD")
    .replace(/\u0304/g, "")
    .normalize("NFC")
    .trim()
    .toLowerCase();
}
export const FORMS = NOUNS.flatMap((n) =>
  NUMBERS.flatMap((num) =>
    CASES.map((c, i) => ({
      noun: n.id,
      decl: n.decl,
      case: c.id,
      number: num.id,
      form: n.forms[num.id][i],
      pair: `${c.id}-${num.id}`,
    })),
  ),
);
export const QUESTIONS = [
  ...FORMS.map((f) => ({
    id: `p:${f.noun}:${f.pair}`,
    type: "produce",
    noun: f.noun,
    form: f.form,
    targets: [f.pair],
    case: f.case,
    number: f.number,
  })),
  ...NOUNS.flatMap((n) =>
    [
      ...new Set(
        FORMS.filter((f) => f.noun === n.id).map((f) => normalize(f.form)),
      ),
    ].map((form) => ({
      id: `r:${n.id}:${form}`,
      type: "recognize",
      noun: n.id,
      form,
      targets: FORMS.filter(
        (f) => f.noun === n.id && normalize(f.form) === form,
      ).map((f) => f.pair),
    })),
  ),
];
export const QUESTION_MAP = new Map(QUESTIONS.map((q) => [q.id, q]));
export function pairLabel(pair) {
  const [c, n] = pair.split("-");
  return `${CASES.find((x) => x.id === c).label} · ${NUMBERS.find((x) => x.id === n).label}`;
}
export function grade(q, answer) {
  if (!q) return { valid: false, correct: false };
  if (q.type === "produce") {
    if (typeof answer !== "string" || !answer.trim())
      return { valid: false, correct: false };
    const a = normalize(answer);
    const variant = q.id === "p:manus:dat-sg" && a === "manu";
    return {
      valid: true,
      correct: a === normalize(q.form) || variant,
      variant,
    };
  }
  if (!Array.isArray(answer) || !answer.length)
    return { valid: false, correct: false };
  const selected = [...new Set(answer)];
  return {
    valid: true,
    correct:
      selected.length === q.targets.length &&
      selected.every((x) => q.targets.includes(x)),
  };
}
export function explanation(q) {
  const n = NOUNS.find((n) => n.id === q.noun);
  if (q.type === "recognize")
    return `${q.form} 可以是${q.targets.map(pairLabel).join("、")}。${q.targets.length > 1 ? "词形本身不能唯一确定格与数，阅读时还要结合句意。" : "先认出词尾，再结合句子判断它的作用。"}`;
  const c = CASES.find((c) => c.id === q.case),
    num = NUMBERS.find((x) => x.id === q.number);
  const ending = ENDINGS[n.decl][q.number][CASES.indexOf(c)];
  const extra =
    q.id === "p:manus:gen-pl"
      ? "注意保留两个 u：man-uum。"
      : n.decl === 3 && q.case !== "nom"
        ? "rēx 的变化以 rēg- 为基础。"
        : c.hint;
  return `${DECL_NAMES[n.decl]}，${c.label}${num.label}：${ending} → ${q.form}。${extra}`;
}
export function addAttempt(events, attempt) {
  if (events.some((e) => e.id === attempt.id)) return events;
  const q = QUESTION_MAP.get(attempt.qid),
    result = grade(q, attempt.answer);
  if (!result.valid) return events;
  return [
    ...events,
    {
      id: attempt.id,
      qid: q.id,
      answer: attempt.answer,
      correct: result.correct,
      assisted: !!attempt.assisted,
      at: attempt.at || new Date().toISOString(),
    },
  ];
}
export function statistics(events) {
  const bucket = () => ({ total: 0, correct: 0, assisted: 0 });
  const result = {
    ...bucket(),
    streak: 0,
    bestStreak: 0,
    byCase: Object.fromEntries(CASES.map((c) => [c.id, bucket()])),
    byNumber: Object.fromEntries(NUMBERS.map((n) => [n.id, bucket()])),
    byDecl: Object.fromEntries(NOUNS.map((n) => [n.decl, bucket()])),
  };
  for (const e of events) {
    const q = QUESTION_MAP.get(e.qid);
    if (!q) continue;
    const n = NOUNS.find((n) => n.id === q.noun);
    const apply = (b) => {
      if (e.assisted) b.assisted++;
      else {
        b.total++;
        if (e.correct) b.correct++;
      }
    };
    apply(result);
    apply(result.byDecl[n.decl]);
    for (const c of new Set(q.targets.map((p) => p.split("-")[0])))
      apply(result.byCase[c]);
    for (const num of new Set(q.targets.map((p) => p.split("-")[1])))
      apply(result.byNumber[num]);
    result.streak = e.correct && !e.assisted ? result.streak + 1 : 0;
    result.bestStreak = Math.max(result.bestStreak, result.streak);
  }
  return result;
}
export function questionHistory(events, qid) {
  return events.filter((e) => e.qid === qid);
}
export function weaknesses(events) {
  return QUESTIONS.map((q) => {
    const history = questionHistory(events, q.id),
      independent = history.filter((e) => !e.assisted);
    const wrong = history.filter((e) => !e.correct),
      lastWrong = history.findLastIndex((e) => !e.correct);
    let recovery = 0;
    for (let i = lastWrong + 1; i < history.length; i++) {
      if (history[i].correct && !history[i].assisted) recovery++;
      else recovery = 0;
    }
    const unresolved = lastWrong >= 0 && recovery < 2;
    const rate = independent.length
      ? independent.filter((e) => e.correct).length / independent.length
      : 0;
    const assisted = history.filter((e) => e.assisted).length;
    return {
      q,
      history,
      wrong: wrong.length,
      recovery,
      unresolved,
      rate,
      seen: history.length,
      weight: 1 + (unresolved ? 7 : 0) + (1 - rate) * 4 + Math.min(assisted, 3),
    };
  });
}
export function chooseQuestion(
  events,
  {
    mode = "mixed",
    type = "both",
    noun = "all",
    previous = null,
    turn = 0,
  } = {},
  random = Math.random,
) {
  let pool = weaknesses(events).filter(
    (x) => noun === "all" || x.q.noun === noun,
  );
  if (mode === "review") pool = pool.filter((x) => x.unresolved);
  if (type !== "both") pool = pool.filter((x) => x.q.type === type);
  if (mode === "weak") {
    const weak = pool.filter((x) => x.seen && (x.unresolved || x.rate < 0.8));
    if (weak.length) pool = weak;
  }
  if (type === "both" && pool.length) {
    const desired = turn % 4 === 3 ? "recognize" : "produce";
    const subset = pool.filter((x) => x.q.type === desired);
    if (subset.length) pool = subset;
  }
  if (!pool.length) return null;
  if (pool.length > 1) pool = pool.filter((x) => x.q.id !== previous);
  if (mode === "mixed") {
    const min = Math.min(...pool.map((x) => x.seen));
    pool = pool.filter((x) => x.seen === min);
    return pool[Math.floor(random() * pool.length)].q;
  }
  const weights = pool.map((x) => (mode === "review" ? 1 : x.weight)),
    total = weights.reduce((a, b) => a + b, 0);
  let target = random() * total;
  for (let i = 0; i < pool.length; i++) {
    target -= weights[i];
    if (target < 0) return pool[i].q;
  }
  return pool.at(-1).q;
}
export function validateBackup(data) {
  if (
    !data ||
    data.app !== "forma-latina" ||
    data.version !== 1 ||
    !Array.isArray(data.events) ||
    data.events.length > 100000
  )
    throw new Error("这不是可识别的 Forma 进度文件。");
  const ids = new Set();
  return data.events.map((e) => {
    if (
      !e ||
      typeof e.id !== "string" ||
      !e.id ||
      e.id.length > 100 ||
      ids.has(e.id) ||
      typeof e.at !== "string" ||
      !Number.isFinite(Date.parse(e.at)) ||
      typeof e.assisted !== "boolean"
    )
      throw new Error("进度文件包含无效记录。");
    const q = QUESTION_MAP.get(e.qid);
    if (
      !q ||
      (q.type === "produce" &&
        (typeof e.answer !== "string" || e.answer.length > 100)) ||
      (q.type === "recognize" &&
        (!Array.isArray(e.answer) ||
          e.answer.length > 10 ||
          e.answer.some((a) => !FORMS.some((f) => f.pair === a))))
    )
      throw new Error("进度文件包含无效题目。");
    const r = grade(q, e.answer);
    if (!r.valid) throw new Error("进度文件包含空答案。");
    ids.add(e.id);
    return {
      id: e.id,
      qid: e.qid,
      answer: e.answer,
      correct: r.correct,
      assisted: e.assisted,
      at: new Date(e.at).toISOString(),
    };
  });
}
