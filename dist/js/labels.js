// Names of grammatical categories, as [Chinese, English].
export const POS = {
  N: ["名词", "noun"], V: ["动词", "verb"], VPAR: ["分词", "participle"], SUPINE: ["动名词（supīnum）", "supine"], ADJ: ["形容词", "adjective"],
  ADV: ["副词", "adverb"], PRON: ["代词", "pronoun"], PACK: ["代词", "pronoun"], PREP: ["介词", "preposition"], CONJ: ["连词", "conjunction"],
  INTERJ: ["感叹词", "interjection"], NUM: ["数词", "numeral"], X: ["", ""],
};
const TAG = {
  NOM: ["主格", "nominative"], ACC: ["宾格", "accusative"], GEN: ["属格", "genitive"], DAT: ["与格", "dative"], ABL: ["夺格", "ablative"], VOC: ["呼格", "vocative"], LOC: ["方位格", "locative"],
  S: ["单数", "singular"], P: ["复数", "plural"], M: ["阳性", "masculine"], F: ["阴性", "feminine"], N: ["中性", "neuter"], C: ["阳性或阴性", "masc. or fem."],
  PRES: ["现在时", "present"], IMPF: ["未完成时", "imperfect"], FUT: ["将来时", "future"], PERF: ["完成时", "perfect"], PLUP: ["过去完成时", "pluperfect"], FUTP: ["将来完成时", "future perfect"],
  ACTIVE: ["主动", "active"], PASSIVE: ["被动", "passive"], IND: ["直陈式", "indicative"], SUB: ["虚拟式", "subjunctive"], IMP: ["命令式", "imperative"], INF: ["不定式", "infinitive"], PPL: ["", ""],
  COMP: ["比较级", "comparative"], SUPER: ["最高级", "superlative"], POS: ["", ""], X: ["", ""], 0: ["", ""], CARD: ["基数", "cardinal"], ORD: ["序数", "ordinal"], DIST: ["分配数", "distributive"], ADVERB: ["次数", "adverbial"],
  1: ["第一人称", "1st person"], 2: ["第二人称", "2nd person"], 3: ["第三人称", "3rd person"],
};
export const GENDER = { M: ["阳性", "m."], F: ["阴性", "f."], N: ["中性", "n."], C: ["阳或阴性", "m./f."] };
const CASE_ORDER = ["NOM", "ACC", "GEN", "DAT", "ABL", "VOC", "LOC"];
/** One line per distinct reading of a word form. */
export function parseLabels(parses, entry) {
  const seen = new Set(), out = [];
  const place = (p) => { const i = CASE_ORDER.indexOf(p.tags[0]); return i < 0 ? 0 : i; };
  for (const p of [...parses].sort((a, b) => a.rare - b.rare || place(a) - place(b))) {
    let tags = p.tags;
    if (p.pos === "N") tags = tags.slice(0, 2); // the gender stands with the headword
    if (p.pos === "PREP") { out.push([`支配${TAG[tags[0]]?.[0] ?? ""}`, `takes the ${TAG[tags[0]]?.[1] ?? ""}`]); continue; }
    if (p.pos === "ADJ" && entry.kind === "SUPER") tags = [...tags.slice(0, 3), "SUPER"];
    const names = tags.map((t) => TAG[t] ?? ["", ""]);
    const zh = names.map((n) => n[0]).filter(Boolean).join(" "), en = names.map((n) => n[1]).filter(Boolean).join(" ");
    const kind = p.pos === "VPAR" || p.pos === "SUPINE" ? POS[p.pos] : ["", ""];
    const row = [`${zh} ${kind[0]}`.trim(), `${en} ${kind[1]}`.trim()];
    if (row[0] && !seen.has(row[0])) { seen.add(row[0]); out.push(row); }
  }
  return out;
}
