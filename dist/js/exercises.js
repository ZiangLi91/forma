// The question bank, grading, statistics and review logic. No page code here.
import {
  NOUNS, CASES, NUMBERS, DECLENSIONS, VERBS, TENSES, MOODS, VOICES, PERSONS,
  CONJUGATIONS, PRONOUNS, PRONOUN_GENDERS,
} from "./morph.js";
import { VOICE_ITEMS, PRONOUN_ITEMS, CLAUSE_ITEMS } from "./items.js";

export function normalize(value) {
  return String(value).normalize("NFKC").normalize("NFD").replace(/\u0304/g, "")
    .normalize("NFC").trim().toLowerCase().replace(/\s+/g, " ").replace(/j/g, "i");
}
const byId = (list, id) => list.find((x) => x.id === id);
const both = (parts, key) => parts.map((p) => p[key]);

/** A steady shuffle: the same id always gives the same order. */
function shuffled(list, seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9;
    const j = (h >>> 0) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const pairName = (pair) => {
  const [c, n] = pair.split("-").map((id, i) => byId(i ? NUMBERS : CASES, id));
  return [`${c.zh}${n.zh}`, `${c.en} ${n.en}`];
};
const tenseName = (key) => {
  const [t, m, v] = key.split(".");
  const p = [byId(TENSES, t), byId(MOODS, m), byId(VOICES, v)];
  return [both(p, "zh").join(" "), both(p, "en").join(" ")];
};

// ---- nouns: ids match Forma 1.0 so that old records still count
export const FORMS = NOUNS.flatMap((n) => NUMBERS.flatMap((num) => CASES.map((c, i) => ({
  noun: n.id, decl: n.decl, case: c.id, number: num.id, form: n.forms[num.id][i], pair: `${c.id}-${num.id}`,
}))));
// Forms that are right but less common. i-stems: cīvīs beside cīvēs.
const lessCommon = (f) => {
  const n = byId(NOUNS, f.noun);
  if (f.noun === "manus" && f.pair === "dat-sg") return ["manū"];
  return n.type === "3i" && f.pair === "acc-pl" ? [f.form.replace(/ēs$/, "īs")] : [];
};
const nounQuestions = [
  ...FORMS.map((f) => ({
    id: `p:${f.noun}:${f.pair}`, topic: "noun", scope: `d${f.decl}`, kind: "write", noun: f.noun,
    form: f.form, targets: [f.pair], case: f.case, number: f.number,
    accept: lessCommon(f),
  })),
  ...NOUNS.flatMap((n) => {
    const own = FORMS.filter((f) => f.noun === n.id);
    return [...new Set(own.map((f) => normalize(f.form)))].map((form) => ({
      id: `r:${n.id}:${form}`, topic: "noun", scope: `d${n.decl}`, kind: "pairs", noun: n.id, form,
      targets: own.filter((f) => normalize(f.form) === form).map((f) => f.pair),
      // Also right, but not asked for.
      optional: own.filter((f) => normalize(f.form) !== form && lessCommon(f).some((x) => normalize(x) === form)).map((f) => f.pair),
    }));
  }),
];

// ---- verbs
const scopeOf = (key) => (key.includes(".subj.") ? "subj" : /^(perf|plup|futp)/.test(key) ? "perfect" : "present");
function verbVariants(form, key, i) {
  const out = [];
  if (key === "perf.ind.act" && i === 5) out.push(form.replace(/ērunt$/, "ēre"));
  if (/pass$/.test(key) && i === 1 && !form.includes(" ")) out.push(form.replace(/ris$/, "re"));
  if (/^(perf|plup|futp).*act$/.test(key)) {
    // amāvistī → amāstī, amāverat → amārat; audīvit → audiit, audīvistī → audīstī.
    out.push(form.replace(/āvis/, "ās").replace(/āv[eē]r/, "ār"), form.replace(/īvis/, "īs"), form.replace(/īv(?=[^aeiouāēīōū]*[iīeē])/, "i"));
  }
  if (form.includes(" ")) {
    // The participle may agree with a feminine or neuter subject, and may follow sum.
    const all = [form, ...(i < 3 ? ["a ", "um "] : ["ae ", "a "]).map((e) => form.replace(i < 3 ? "us " : "ī ", e))];
    out.push(...all, ...all.map((x) => x.split(" ").reverse().join(" ")));
  }
  return [...new Set(out)].filter((x) => x !== form);
}
const verbQuestions = VERBS.flatMap((v) => Object.entries(v.forms).flatMap(([key, forms]) => forms.map((form, i) => ({
  id: `v:${v.id}:${key}:${PERSONS[i].id}`, topic: "verb", scope: scopeOf(key), kind: "write",
  verb: v.id, key, person: PERSONS[i].id, form,
  accept: verbVariants(form, key, i),
}))));
/** Every tense, mood and voice that a written form could be. */
const readings = new Map();
for (const v of VERBS) for (const [key, forms] of Object.entries(v.forms)) for (const f of forms) {
  const k = `${v.id}|${normalize(f)}`;
  if (!readings.has(k)) readings.set(k, new Set());
  readings.get(k).add(key);
}
const tenseQuestions = VERBS.flatMap((v) => Object.entries(v.forms).flatMap(([key, forms]) => [0, 2, 3, 5].flatMap((i) => {
  const form = forms[i], fits = readings.get(`${v.id}|${normalize(form)}`);
  if (fits.size > 1 && [...fits][0] !== key) return [];
  const id = `t:${v.id}:${key}:${PERSONS[i].id}`;
  const [t, m, voice] = key.split(".");
  const close = (k) => k.split(".").filter((x, n) => x === [t, m, voice][n]).length;
  const wrong = shuffled(Object.keys(v.forms).filter((k) => !fits.has(k)), id).sort((a, b) => close(b) - close(a)).slice(0, 3);
  return [{
    id, topic: "verb", scope: scopeOf(key), kind: "choice", verb: v.id, key, person: PERSONS[i].id, form,
    options: shuffled([key, ...wrong], id).map((k) => ({ value: k, label: tenseName(k) })), targets: [key], also: [...fits],
  }];
})));

// ---- voice: change a form, or read a sentence
const voiceQuestions = VERBS.filter((v) => v.id !== "sum").flatMap((v) => ["pres", "impf", "fut", "perf", "plup"].flatMap((t) => [2, 5].flatMap((i) =>
  VOICES.map((to) => {
    const from = to.id === "act" ? "pass" : "act";
    const target = verbQuestions.find((q) => q.id === `v:${v.id}:${t}.ind.${to.id}:${PERSONS[i].id}`);
    return {
      id: `a:${v.id}:${t}:${PERSONS[i].id}:${to.id}`, topic: "voice", scope: "forms", kind: "write", verb: v.id,
      key: `${t}.ind.${to.id}`, person: PERSONS[i].id, given: v.forms[`${t}.ind.${from}`][i], form: target.form, accept: target.accept, to: to.id,
    };
  }))));
const sentence = (topic, scope, prefix) => (row, n) => {
  const [given, right, a, b, c, zh, en, whyZh, whyEn] = row;
  const id = `${prefix}:${n + 1}`;
  const label = (s) => (/[\u3400-\u9fff]/.test(s) ? s.split("|") : s);
  return {
    id, topic, scope, kind: "choice", sentence: given, meaning: zh ? [zh, en] : null, why: [whyZh, whyEn], targets: [right],
    options: shuffled([right, a, b, c], id).map((s) => ({ value: s, label: label(s) })),
  };
};
const voiceSentences = VOICE_ITEMS.map(sentence("voice", "sentences", "vs"));

// ---- pronouns
const pronounQuestions = PRONOUNS.flatMap((p) => Object.entries(p.forms).flatMap(([g, table]) => NUMBERS.flatMap((num) =>
  CASES.flatMap((c, i) => {
    const form = table[num.id]?.[i];
    if (!form || form === "-") return [];
    return [{
      id: `n:${p.id}:${c.id}.${num.id}.${g}`, topic: "pronoun", scope: ["ego", "tu", "se"].includes(p.id) ? "personal" : p.id === "qui" ? "relative" : "demonstrative",
      kind: "write", pronoun: p.id, case: c.id, number: num.id, gender: g, form,
      accept: [...(p.variants[`${c.id}.${num.id}.${g}`] ?? []), ...(p.variants[`${c.id}.${num.id}`] ?? [])],
    }];
  }))));
const pronounSentences = PRONOUN_ITEMS.map(sentence("pronoun", "sentences", "ps"));

// ---- words that open clauses: choose the word, then the mood
const MOOD_OPTIONS = [
  { value: "ind", label: ["直陈式", "Indicative"] },
  { value: "subj", label: ["虚拟式", "Subjunctive"] },
];
export function clauseQuestions(items, prefix = "cs") {
  return items.flatMap((row, n) => {
    const [given, right, a, b, c, mood, zh, en, whyZh, whyEn] = row;
    const q = sentence("clause", "words", prefix)([given, right, a, b, c, zh, en, whyZh, whyEn], n);
    return [q, {
      ...q, id: `${prefix}m:${n + 1}`, scope: "moods", sentence: given.replace("___", right), mood: true,
      targets: [mood], options: MOOD_OPTIONS,
    }];
  });
}

export const TOPICS = [
  { id: "noun", zh: "名词变格", en: "Noun cases", scopes: [1, 2, 3, 4, 5].map((n) => ({ id: `d${n}`, ...DECLENSIONS[n] })) },
  { id: "verb", zh: "动词时态", en: "Verb tenses", scopes: [
    { id: "present", zh: "现在、未完成、将来", en: "Present, imperfect, future" },
    { id: "perfect", zh: "完成时系统", en: "Perfect tenses" },
    { id: "subj", zh: "虚拟式", en: "Subjunctive" }] },
  { id: "voice", zh: "主动与被动", en: "Active and passive", scopes: [
    { id: "forms", zh: "转换词形", en: "Change the form" },
    { id: "sentences", zh: "转换句子、异态动词", en: "Sentences and deponents" }] },
  { id: "pronoun", zh: "代词", en: "Pronouns", scopes: [
    { id: "personal", zh: "人称与反身", en: "Personal and reflexive" },
    { id: "demonstrative", zh: "指示与强调", en: "Demonstrative and emphatic" },
    { id: "relative", zh: "关系代词 quī", en: "Relative quī" },
    { id: "sentences", zh: "句中选择", en: "In sentences" }] },
  { id: "clause", zh: "从句引导词", en: "Clause words", scopes: [
    { id: "words", zh: "选引导词", en: "Choose the word" },
    { id: "moods", zh: "判断语气", en: "Tell the mood" }] },
];

export const QUESTIONS = [
  ...nounQuestions, ...verbQuestions, ...tenseQuestions, ...voiceQuestions, ...voiceSentences,
  ...pronounQuestions, ...pronounSentences, ...clauseQuestions(CLAUSE_ITEMS),
];
export const QUESTION_MAP = new Map(QUESTIONS.map((q) => [q.id, q]));

// ------------------------------------------------------------- wording
/** What the page shows for a question. Pairs of strings are [Chinese, English]. */
export function present(q) {
  if (q.topic === "noun") {
    const n = byId(NOUNS, q.noun), d = DECLENSIONS[n.decl];
    const meta = [`${d.zh} · ${n.gender.zh}`, `${d.en} · ${n.gender.en}`];
    return q.kind === "write"
      ? { meta, big: n.lemma, note: [n.zh, n.en], ask: ["请写出这个词的", "Write its"], chips: [pairName(q.targets[0])] }
      : { meta, big: q.form, note: [`${n.zh} · 原形 ${n.lemma}`, `${n.en} · from ${n.lemma}`], ask: ["选出所有可能的格与数（长音符号已省略）", "Choose every case and number it could be (vowel lengths left out)"] };
  }
  if (q.verb) {
    const v = byId(VERBS, q.verb), c = CONJUGATIONS[v.conj], p = byId(PERSONS, q.person);
    const meta = [c.zh, c.en];
    if (q.topic === "voice")
      return { meta, big: q.given, note: [`${v.zh} · ${v.parts}`, `${v.en} · ${v.parts}`], ask: ["保持时态和人称，改成", "Keep tense and person, and make it"], chips: [[`${byId(VOICES, q.to).zh}语态`, byId(VOICES, q.to).en]] };
    return q.kind === "write"
      ? { meta, big: v.lemma, note: [`${v.zh} · ${v.parts}`, `${v.en} · ${v.parts}`], ask: ["请写出", "Write the"], chips: [tenseName(q.key), [p.zh, p.en]] }
      : { meta, big: q.form, note: [`${v.zh} · 来自 ${v.lemma}`, `${v.en} · from ${v.lemma}`], ask: ["这是什么时态、语气和语态？", "Which tense, mood and voice is this?"] };
  }
  if (q.pronoun) {
    const p = byId(PRONOUNS, q.pronoun), g = PRONOUN_GENDERS[q.gender];
    return {
      meta: ["代词", "Pronoun"], big: p.lemma, note: [p.zh, p.en], ask: ["请写出", "Write the"],
      chips: [pairName(`${q.case}-${q.number}`), ...(g.zh ? [[g.zh, g.en]] : [])],
    };
  }
  const ask = q.mood
    ? ["从句的动词是什么语气？", "Which mood is the verb of the clause in?"]
    : q.sentence.includes("___") ? ["选出适合空格的词", "Choose the word for the gap"]
      : q.meaning ? ["选出意思相同、语态相反的句子", "Choose the sentence that says the same in the other voice"]
        : ["选出正确的意思", "Choose the right meaning"];
  const topic = byId(TOPICS, q.topic);
  return { meta: [topic.zh, topic.en], sentence: q.sentence, note: q.meaning, ask };
}

export function explain(q) {
  if (q.why) return q.why;
  if (q.topic === "noun") {
    if (q.kind === "pairs") {
      const names = q.targets.map(pairName);
      return [
        `${q.form} 可以是${names.map((n) => n[0]).join("、")}。${q.optional.length ? `较少见时也可以是${q.optional.map((x) => pairName(x)[0]).join("、")}。` : ""}${names.length > 1 ? "单看词形不能确定，阅读时要结合句意。" : ""}`,
        `${q.form} can be ${names.map((n) => n[1]).join(", ")}.${q.optional.length ? ` Less often also ${q.optional.map((x) => pairName(x)[1]).join(", ")}.` : ""}${names.length > 1 ? " The form alone does not decide; the sentence does." : ""}`,
      ];
    }
    const n = byId(NOUNS, q.noun), i = CASES.findIndex((c) => c.id === q.case), c = CASES[i];
    const end = n.endings[q.number === "sg" ? 0 : 1][i];
    const how = end === "*" ? n.lemma : `-${end} → ${q.form}`;
    const [zh, en] = pairName(q.targets[0]);
    const neuter = n.gender.en === "neuter" && ["nom", "acc"].includes(c.id);
    return [
      `${zh}：${how}。${neuter ? "中性词的主格与宾格总是同形。" : c.hintZh}`,
      `${en}: ${how}. ${neuter ? "A neuter noun has the same nominative and accusative." : c.hintEn}`,
    ];
  }
  if (q.verb) {
    const v = byId(VERBS, q.verb), [zh, en] = tenseName(q.key), p = byId(PERSONS, q.person);
    const tip = {
      "pres.ind": ["现在词干加人称词尾。", "Present stem and personal endings."],
      "impf.ind": v.id === "sum" ? ["记住 eram、erās、erat。", "Learn eram, erās, erat."] : ["标志是 -ba-。", "The sign is -ba-."],
      "fut.ind": v.id === "sum" ? ["记住 erō、eris、erit。", "Learn erō, eris, erit."] : ["1", "2"].includes(String(v.conj)) ? ["第一、二变位的标志是 -bi-。", "First and second conjugation: the sign is -bi-."] : ["第三、四变位：第一人称单数用 -am，其余用 -e-。", "Third and fourth conjugation: -am in the first person singular, -e- elsewhere."],
      "perf.ind": ["完成词干，或完成分词 + sum。", "Perfect stem, or perfect participle + sum."],
      "plup.ind": ["完成词干 + eram，或完成分词 + eram。", "Perfect stem + eram, or perfect participle + eram."],
      "futp.ind": ["完成词干 + erō（复数第三人称 -erint），或分词 + erō。", "Perfect stem + erō (3rd plural -erint), or participle + erō."],
      "pres.subj": v.conj === 1 ? ["第一变位把 a 换成 e。", "First conjugation changes a to e."] : v.id === "sum" ? ["记住 sim、sīs、sit。", "Learn sim, sīs, sit."] : ["标志是 -a-。", "The sign is -a-."],
      "impf.subj": ["现在时不定式 + 人称词尾。", "Present infinitive + personal endings."],
      "perf.subj": ["完成词干 + -eri-，或分词 + sim。", "Perfect stem + -eri-, or participle + sim."],
      "plup.subj": ["完成时不定式 -isse- + 人称词尾，或分词 + essem。", "Perfect infinitive -isse- + personal endings, or participle + essem."],
    }[q.key.split(".").slice(0, 2).join(".")];
    const other = q.also?.length > 1 ? q.also.filter((k) => k !== q.key).map(tenseName) : [];
    return [
      `${q.form}：${zh}，${p.zh}。${tip[0]}${other.length ? `不标长音时也可能是${other.map((o) => o[0]).join("、")}。` : ""}`,
      `${q.form}: ${en}, ${p.en}. ${tip[1]}${other.length ? ` Without vowel lengths it could also be ${other.map((o) => o[1]).join(", ")}.` : ""}`,
    ];
  }
  const p = byId(PRONOUNS, q.pronoun), [zh, en] = pairName(`${q.case}-${q.number}`), g = PRONOUN_GENDERS[q.gender];
  const extra = q.accept.length ? [`也可写作 ${q.accept.join("、")}。`, `Also written ${q.accept.join(", ")}.`] : ["", ""];
  return [`${p.lemma} 的${g.zh}${zh}是 ${q.form}。${extra[0]}`, `The ${[g.en, en.toLowerCase()].filter(Boolean).join(" ")} of ${p.lemma} is ${q.form}. ${extra[1]}`];
}
/** The right answer, for display. */
export function solution(q) {
  if (q.kind === "write") return q.form;
  if (q.kind === "pairs") return q.targets.map(pairName);
  return q.options.find((o) => o.value === q.targets[0]).label;
}

// ------------------------------------------------------------- grading
export function grade(q, answer) {
  const no = { valid: false, correct: false };
  if (!q) return no;
  if (q.kind === "write") {
    if (typeof answer !== "string" || !answer.trim()) return no;
    const a = normalize(answer), main = a === normalize(q.form);
    const variant = !main && (q.accept ?? []).some((f) => normalize(f) === a);
    return { valid: true, correct: main || variant, variant };
  }
  if (!Array.isArray(answer) || !answer.length) return no;
  const chosen = [...new Set(answer)];
  return { valid: true, correct: q.targets.every((x) => chosen.includes(x)) && chosen.every((x) => q.targets.includes(x) || q.optional?.includes(x)) };
}

export function addAttempt(events, attempt) {
  if (events.some((e) => e.id === attempt.id)) return events;
  const q = QUESTION_MAP.get(attempt.qid), result = grade(q, attempt.answer);
  if (!result.valid) return events;
  return [...events, {
    id: attempt.id, qid: q.id, answer: attempt.answer, correct: result.correct,
    assisted: !!attempt.assisted, at: attempt.at || new Date().toISOString(),
  }];
}

export function statistics(events) {
  const bucket = () => ({ total: 0, correct: 0, assisted: 0 });
  const group = (ids) => Object.fromEntries(ids.map((id) => [id, bucket()]));
  const result = {
    ...bucket(), streak: 0, bestStreak: 0, byTopic: group(TOPICS.map((t) => t.id)),
    byCase: group(CASES.map((c) => c.id)), byNumber: group(NUMBERS.map((n) => n.id)), byDecl: group([1, 2, 3, 4, 5]),
  };
  for (const e of events) {
    const q = QUESTION_MAP.get(e.qid);
    if (!q) continue;
    const apply = (b) => {
      if (e.assisted) b.assisted++;
      else { b.total++; if (e.correct) b.correct++; }
    };
    apply(result);
    apply(result.byTopic[q.topic]);
    if (q.topic === "noun") {
      apply(result.byDecl[q.scope.slice(1)]);
      for (const c of new Set(q.targets.map((p) => p.split("-")[0]))) apply(result.byCase[c]);
      for (const n of new Set(q.targets.map((p) => p.split("-")[1]))) apply(result.byNumber[n]);
    }
    result.streak = e.correct && !e.assisted ? result.streak + 1 : 0;
    result.bestStreak = Math.max(result.bestStreak, result.streak);
  }
  return result;
}

/** One record per question: how it went and how much it needs practice. */
export function reviewState(events) {
  const histories = new Map();
  for (const e of events) {
    if (!histories.has(e.qid)) histories.set(e.qid, []);
    histories.get(e.qid).push(e);
  }
  return QUESTIONS.map((q) => {
    const history = histories.get(q.id) ?? [];
    const own = history.filter((e) => !e.assisted);
    const lastWrong = history.findLastIndex((e) => !e.correct);
    let recovery = 0;
    for (const e of history.slice(lastWrong + 1)) recovery = e.correct && !e.assisted ? recovery + 1 : 0;
    const unresolved = lastWrong >= 0 && recovery < 2;
    const rate = own.length ? own.filter((e) => e.correct).length / own.length : 0;
    return {
      q, history, recovery, unresolved, rate, seen: history.length, wrong: history.filter((e) => !e.correct).length,
      weight: 1 + (unresolved ? 7 : 0) + (1 - rate) * 4 + Math.min(history.length - own.length, 3),
    };
  });
}

export function chooseQuestion(events, { mode = "mixed", topic = "noun", scope = "all", kind = "all", previous = null, turn = 0 } = {}, random = Math.random) {
  const pick = (list) => list[Math.floor(random() * list.length)]?.q ?? null;
  let pool = reviewState(events);
  if (mode === "review") pool = pool.filter((x) => x.unresolved);
  if (topic !== "all") pool = pool.filter((x) => x.q.topic === topic);
  if (scope !== "all") pool = pool.filter((x) => x.q.scope === scope);
  if (kind !== "all") pool = pool.filter((x) => (x.q.kind === "write") === (kind === "write"));
  if (!pool.length) return null;
  if (pool.length > 1) pool = pool.filter((x) => x.q.id !== previous);
  if (mode === "review") return pick(pool);
  if (mode === "weak") {
    const weak = pool.filter((x) => x.seen && (x.unresolved || x.rate < 0.8));
    if (weak.length) pool = weak;
    let target = random() * pool.reduce((n, x) => n + x.weight, 0);
    for (const x of pool) if ((target -= x.weight) < 0) return x.q;
    return pool.at(-1).q;
  }
  // Mixed: take the topics in turn, and every fourth question is recognition.
  const topics = [...new Set(pool.map((x) => x.q.topic))];
  if (topics.length > 1) pool = pool.filter((x) => x.q.topic === topics[turn % topics.length]);
  if (kind === "all") {
    const part = pool.filter((x) => (x.q.kind === "write") === (turn % 4 !== 3));
    if (part.length) pool = part;
  }
  const least = Math.min(...pool.map((x) => x.seen));
  return pick(pool.filter((x) => x.seen === least));
}

// ------------------------------------------------------------- backups
/**
 * Read saved records. One bad or unknown record must never cost the others:
 * whatever this version cannot use is handed back in `kept` and saved again.
 */
export function readRecords(data) {
  if (!data || data.app !== "forma-latina" || data.version !== 1 || !Array.isArray(data.events) || data.events.length > 100000)
    throw new Error("not a Forma file");
  const events = [], kept = [], ids = new Set();
  for (const e of [...data.events, ...(Array.isArray(data.kept) ? data.kept : [])]) {
    const id = e && typeof e.id === "string" && e.id && e.id.length <= 100 ? e.id : null;
    if (id && ids.has(id)) continue;
    if (id) ids.add(id);
    const r = id && typeof e.at === "string" && Number.isFinite(Date.parse(e.at)) && answerFits(e) ? grade(QUESTION_MAP.get(e.qid), e.answer) : null;
    if (r?.valid)
      events.push({ id, qid: e.qid, answer: e.answer, correct: r.correct, assisted: !!e.assisted, at: new Date(e.at).toISOString() });
    else if (e && typeof e === "object" && JSON.stringify(e).length < 2000) kept.push(e);
  }
  return { events, kept };
}
function answerFits(e) {
  return typeof e.answer === "string" ? e.answer.length <= 100
    : Array.isArray(e.answer) && e.answer.length <= 10 && e.answer.every((a) => typeof a === "string" && a.length <= 200);
}
