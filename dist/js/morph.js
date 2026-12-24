// Paradigms with vowel lengths, generated from stems and endings.
export const CASES = [
  { id: "nom", zh: "主格", en: "Nominative", hintZh: "常用来标记句子的主语。", hintEn: "It usually marks the subject." },
  { id: "acc", zh: "宾格", en: "Accusative", hintZh: "常用来标记直接宾语；也用于 ad 等介词之后。", hintEn: "It usually marks the direct object, and follows prepositions such as ad." },
  { id: "gen", zh: "属格", en: "Genitive", hintZh: "常表示所属关系，可以先联想“……的”。", hintEn: "It often shows possession: think “of”." },
  { id: "dat", zh: "与格", en: "Dative", hintZh: "常表示接受者或受益者，可以联想“给、为”。", hintEn: "It often shows the receiver: think “to” or “for”." },
  { id: "abl", zh: "夺格", en: "Ablative", hintZh: "可表示工具、来源等；也用于 cum 等介词之后。", hintEn: "It can show means or source, and follows prepositions such as cum." },
];
export const NUMBERS = [
  { id: "sg", zh: "单数", en: "singular" },
  { id: "pl", zh: "复数", en: "plural" },
];
export const DECLENSIONS = [
  null,
  { zh: "第一变格", en: "First declension" },
  { zh: "第二变格", en: "Second declension" },
  { zh: "第三变格", en: "Third declension" },
  { zh: "第四变格", en: "Fourth declension" },
  { zh: "第五变格", en: "Fifth declension" },
];

// Endings in the order nominative, accusative, genitive, dative, ablative.
// "*" stands for the nominative singular itself.
const NOUN_ENDINGS = {
  "1": ["* am ae ae ā", "ae ās ārum īs īs"],
  "2": ["* um ī ō ō", "ī ōs ōrum īs īs"],
  "2n": ["* * ī ō ō", "a a ōrum īs īs"],
  "3": ["* em is ī e", "ēs ēs um ibus ibus"],
  "3i": ["* em is ī e", "ēs ēs ium ibus ibus"],
  "3n": ["* * is ī e", "a a um ibus ibus"],
  "3ni": ["* * is ī ī", "ia ia ium ibus ibus"],
  "4": ["* um ūs uī ū", "ūs ūs uum ibus ibus"],
  "4n": ["* * ūs ū ū", "ua ua uum ibus ibus"],
  "5": ["* em ēī ēī ē", "ēs ēs ērum ēbus ēbus"],
};
const GENDERS = {
  m: { zh: "阳性", en: "masculine" },
  f: { zh: "阴性", en: "feminine" },
  n: { zh: "中性", en: "neuter" },
  c: { zh: "通常阳性", en: "usually masculine" },
};
const noun = (id, lemma, stem, type, g, zh, en) => {
  const [sg, pl] = NOUN_ENDINGS[type].map((row) =>
    row.split(" ").map((e) => (e === "*" ? lemma : stem + e)));
  return {
    id, lemma, genitive: sg[2], type, decl: +type[0], gender: GENDERS[g], zh, en,
    forms: { sg, pl }, endings: NOUN_ENDINGS[type].map((r) => r.split(" ")),
  };
};
// The first five ids are the ones of Forma 1.0: old records refer to them.
export const NOUNS = [
  noun("puella", "puella", "puell", "1", "f", "女孩", "girl"),
  noun("servus", "servus", "serv", "2", "m", "奴隶", "slave"),
  noun("rex", "rēx", "rēg", "3", "m", "国王", "king"),
  noun("manus", "manus", "man", "4", "f", "手", "hand"),
  noun("dies", "diēs", "di", "5", "c", "日子", "day"),
  noun("poeta", "poēta", "poēt", "1", "m", "诗人", "poet"),
  noun("puer", "puer", "puer", "2", "m", "男孩", "boy"),
  noun("ager", "ager", "agr", "2", "m", "田地", "field"),
  noun("bellum", "bellum", "bell", "2n", "n", "战争", "war"),
  noun("civis", "cīvis", "cīv", "3i", "m", "公民", "citizen"),
  noun("urbs", "urbs", "urb", "3i", "f", "城市", "city"),
  noun("nomen", "nōmen", "nōmin", "3n", "n", "名字", "name"),
  noun("corpus", "corpus", "corpor", "3n", "n", "身体", "body"),
  noun("mare", "mare", "mar", "3ni", "n", "海", "sea"),
  noun("cornu", "cornū", "corn", "4n", "n", "角", "horn"),
];
// rēs has a short e after a consonant: reī.
NOUNS.push({
  ...noun("res", "rēs", "r", "5", "f", "事物", "thing"),
  genitive: "reī",
  endings: NOUN_ENDINGS["5"].map((r) => r.replaceAll("ēī", "eī").split(" ")),
  forms: { sg: ["rēs", "rem", "reī", "reī", "rē"], pl: ["rēs", "rēs", "rērum", "rēbus", "rēbus"] },
});

// ---------------------------------------------------------------- verbs
export const TENSES = [
  { id: "pres", zh: "现在时", en: "present" },
  { id: "impf", zh: "未完成时", en: "imperfect" },
  { id: "fut", zh: "将来时", en: "future" },
  { id: "perf", zh: "完成时", en: "perfect" },
  { id: "plup", zh: "过去完成时", en: "pluperfect" },
  { id: "futp", zh: "将来完成时", en: "future perfect" },
];
export const MOODS = [
  { id: "ind", zh: "直陈式", en: "indicative" },
  { id: "subj", zh: "虚拟式", en: "subjunctive" },
];
export const VOICES = [
  { id: "act", zh: "主动", en: "active" },
  { id: "pass", zh: "被动", en: "passive" },
];
export const PERSONS = [
  { id: "1sg", zh: "我（第一人称单数）", en: "I (1st person singular)" },
  { id: "2sg", zh: "你（第二人称单数）", en: "you (2nd person singular)" },
  { id: "3sg", zh: "他、她、它（第三人称单数）", en: "he, she, it (3rd person singular)" },
  { id: "1pl", zh: "我们（第一人称复数）", en: "we (1st person plural)" },
  { id: "2pl", zh: "你们（第二人称复数）", en: "you (2nd person plural)" },
  { id: "3pl", zh: "他们（第三人称复数）", en: "they (3rd person plural)" },
];

const w = (s) => s.split(" ");
// Present-system endings by conjugation, added to the bare stem (am-, mon-,
// reg-, cap-, aud-).
const LONG = (v) => ({ a: "ā", e: "ē", i: "ī" })[v];
function vowelSet(v, first) {
  // ā-type sets: long before s, mus, tis, ris, tur, mur, minī; short elsewhere.
  const L = LONG(v);
  return {
    act: [first, `${L}s`, `${v}t`, `${L}mus`, `${L}tis`, `${v}nt`],
    pass: [first.replace(/m$/, "r").replace(/ō$/, "or"), `${L}ris`, `${L}tur`, `${L}mur`, `${L}minī`, `${v}ntur`],
  };
}
const prefixed = (set, p) => ({ act: set.act.map((x) => p + x), pass: set.pass.map((x) => p + x) });
const THIRD_FUTURE = vowelSet("e", "am");
const FIRST_FUTURE = {
  act: w("bō bis bit bimus bitis bunt"),
  pass: w("bor beris bitur bimur biminī buntur"),
};
const PRESENT = {
  1: { pres: vowelSet("a", "ō"), impf: prefixed(vowelSet("a", "am"), "āb"), fut: prefixed(FIRST_FUTURE, "ā"), subj: vowelSet("e", "em"), inf: "ār" },
  2: { pres: vowelSet("e", "eō"), impf: prefixed(vowelSet("a", "am"), "ēb"), fut: prefixed(FIRST_FUTURE, "ē"), subj: prefixed(vowelSet("a", "am"), "e"), inf: "ēr" },
  3: { pres: { act: w("ō is it imus itis unt"), pass: w("or eris itur imur iminī untur") }, impf: prefixed(vowelSet("a", "am"), "ēb"), fut: THIRD_FUTURE, subj: vowelSet("a", "am"), inf: "er" },
  "3io": { pres: { act: w("iō is it imus itis iunt"), pass: w("ior eris itur imur iminī iuntur") }, impf: prefixed(vowelSet("a", "am"), "iēb"), fut: prefixed(THIRD_FUTURE, "i"), subj: prefixed(vowelSet("a", "am"), "i"), inf: "er" },
  4: { pres: { act: w("iō īs it īmus ītis iunt"), pass: w("ior īris ītur īmur īminī iuntur") }, impf: prefixed(vowelSet("a", "am"), "iēb"), fut: prefixed(THIRD_FUTURE, "i"), subj: prefixed(vowelSet("a", "am"), "i"), inf: "īr" },
};
const PERFECT = {
  "perf.ind": w("ī istī it imus istis ērunt"),
  "plup.ind": w("eram erās erat erāmus erātis erant"),
  "futp.ind": w("erō eris erit erimus eritis erint"),
  "perf.subj": w("erim erīs erit erīmus erītis erint"),
  "plup.subj": w("issem issēs isset issēmus issētis issent"),
};
const SUM = {
  "pres.ind": w("sum es est sumus estis sunt"),
  "impf.ind": w("eram erās erat erāmus erātis erant"),
  "fut.ind": w("erō eris erit erimus eritis erunt"),
  "pres.subj": w("sim sīs sit sīmus sītis sint"),
  "impf.subj": w("essem essēs esset essēmus essētis essent"),
};
// Which form of sum builds each compound tense of the passive.
const COMPOUND = { "perf.ind": "pres.ind", "plup.ind": "impf.ind", "futp.ind": "fut.ind", "perf.subj": "pres.subj", "plup.subj": "impf.subj" };

function conjugate(stem, conj, perfect, participle) {
  const p = PRESENT[conj], t = {};
  for (const voice of ["act", "pass"]) {
    t[`pres.ind.${voice}`] = p.pres[voice].map((e) => stem + e);
    t[`impf.ind.${voice}`] = p.impf[voice].map((e) => stem + e);
    t[`fut.ind.${voice}`] = p.fut[voice].map((e) => stem + e);
    t[`pres.subj.${voice}`] = p.subj[voice].map((e) => stem + e);
    t[`impf.subj.${voice}`] = vowelSet("e", "em")[voice].map((e) => stem + p.inf + e);
  }
  for (const [k, ends] of Object.entries(PERFECT)) {
    t[`${k}.act`] = ends.map((e) => perfect + e);
    t[`${k}.pass`] = SUM[COMPOUND[k]].map((s, i) => `${participle}${i < 3 ? "us" : "ī"} ${s}`);
  }
  return t;
}
const verb = (id, stem, conj, perfect, participle, parts, zh, en) => ({
  id, lemma: parts.split(",")[0], parts, conj, zh, en, forms: conjugate(stem, conj, perfect, participle),
});
export const CONJUGATIONS = {
  1: { zh: "第一变位", en: "First conjugation" },
  2: { zh: "第二变位", en: "Second conjugation" },
  3: { zh: "第三变位", en: "Third conjugation" },
  "3io": { zh: "第三变位 -iō", en: "Third conjugation -iō" },
  4: { zh: "第四变位", en: "Fourth conjugation" },
  irr: { zh: "不规则", en: "Irregular" },
};
export const VERBS = [
  verb("amo", "am", 1, "amāv", "amāt", "amō, amāre, amāvī, amātum", "爱", "love"),
  verb("moneo", "mon", 2, "monu", "monit", "moneō, monēre, monuī, monitum", "提醒", "warn"),
  verb("rego", "reg", 3, "rēx", "rēct", "regō, regere, rēxī, rēctum", "统治", "rule"),
  verb("capio", "cap", "3io", "cēp", "capt", "capiō, capere, cēpī, captum", "拿、捕获", "take"),
  verb("audio", "aud", 4, "audīv", "audīt", "audiō, audīre, audīvī, audītum", "听", "hear"),
  {
    id: "sum", lemma: "sum", parts: "sum, esse, fuī, futūrus", conj: "irr", zh: "是、存在", en: "be",
    forms: Object.fromEntries([
      ...Object.entries(SUM).map(([k, v]) => [`${k}.act`, v]),
      ...Object.entries(PERFECT).map(([k, v]) => [`${k}.act`, v.map((e) => "fu" + e)]),
    ]),
  },
];

// ------------------------------------------------------------- pronouns
const pron = (id, lemma, zh, en, m, f, n, variants = {}) => ({
  id, lemma, zh, en, variants,
  forms: Object.fromEntries([["m", m], ["f", f], ["n", n]].filter(([, x]) => x).map(([g, [sg, pl]]) => [g, { sg: sg ? w(sg) : null, pl: pl ? w(pl) : null }])),
});
export const PRONOUN_GENDERS = {
  m: { zh: "阳性", en: "masculine" }, f: { zh: "阴性", en: "feminine" },
  n: { zh: "中性", en: "neuter" }, x: { zh: "", en: "" },
};
const personal = (id, lemma, zh, en, sg, pl, variants) => ({
  id, lemma, zh, en, variants: variants ?? {}, forms: { x: { sg: sg ? w(sg) : null, pl: pl ? w(pl) : null } },
});
export const PRONOUNS = [
  personal("ego", "ego", "我、我们", "I, we", "ego mē meī mihi mē", "nōs nōs nostrī nōbīs nōbīs", { "gen.pl.x": ["nostrum"], "dat.sg.x": ["mī"] }),
  personal("tu", "tū", "你、你们", "you", "tū tē tuī tibi tē", "vōs vōs vestrī vōbīs vōbīs", { "gen.pl.x": ["vestrum"] }),
  personal("se", "sē", "他自己、他们自己（反身）", "himself, themselves (reflexive)", "- sē suī sibi sē", "- sē suī sibi sē", { "acc.sg.x": ["sēsē"], "abl.sg.x": ["sēsē"], "acc.pl.x": ["sēsē"], "abl.pl.x": ["sēsē"] }),
  pron("is", "is, ea, id", "他、她、它；那个", "he, she, it; that", ["is eum eius eī eō", "eī eōs eōrum eīs eīs"], ["ea eam eius eī eā", "eae eās eārum eīs eīs"], ["id id eius eī eō", "ea ea eōrum eīs eīs"], { "nom.pl.m": ["iī", "ī"], "dat.pl": ["iīs", "īs"], "abl.pl": ["iīs", "īs"] }),
  pron("hic", "hic, haec, hoc", "这个", "this", ["hic hunc huius huic hōc", "hī hōs hōrum hīs hīs"], ["haec hanc huius huic hāc", "hae hās hārum hīs hīs"], ["hoc hoc huius huic hōc", "haec haec hōrum hīs hīs"]),
  pron("ille", "ille, illa, illud", "那个", "that", ["ille illum illīus illī illō", "illī illōs illōrum illīs illīs"], ["illa illam illīus illī illā", "illae illās illārum illīs illīs"], ["illud illud illīus illī illō", "illa illa illōrum illīs illīs"]),
  pron("ipse", "ipse, ipsa, ipsum", "自己、本人（强调）", "himself, the very (emphatic)", ["ipse ipsum ipsīus ipsī ipsō", "ipsī ipsōs ipsōrum ipsīs ipsīs"], ["ipsa ipsam ipsīus ipsī ipsā", "ipsae ipsās ipsārum ipsīs ipsīs"], ["ipsum ipsum ipsīus ipsī ipsō", "ipsa ipsa ipsōrum ipsīs ipsīs"]),
  pron("idem", "īdem, eadem, idem", "同一个", "the same", ["īdem eundem eiusdem eīdem eōdem", "eīdem eōsdem eōrundem eīsdem eīsdem"], ["eadem eandem eiusdem eīdem eādem", "eaedem eāsdem eārundem eīsdem eīsdem"], ["idem idem eiusdem eīdem eōdem", "eadem eadem eōrundem eīsdem eīsdem"], { "nom.pl.m": ["īdem", "iīdem"], "dat.pl": ["īsdem", "iīsdem"], "abl.pl": ["īsdem", "iīsdem"] }),
  pron("qui", "quī, quae, quod", "……的（关系代词）", "who, which (relative)", ["quī quem cuius cui quō", "quī quōs quōrum quibus quibus"], ["quae quam cuius cui quā", "quae quās quārum quibus quibus"], ["quod quod cuius cui quō", "quae quae quōrum quibus quibus"]),
];
