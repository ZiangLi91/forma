// Builds dist/data/lengths.txt: which vowels are long in each word form, so
// that texts printed without macrons can be read aloud with the right stress.
// Usage: node tools/build-lengths.mjs <macrons.json> <forms.tsv>
//   macrons.json: { folded form: { "spelling with macrons|part of speech": count } },
//     from the inflection tables of English Wiktionary (CC BY-SA)
//   forms.tsv: folded form, count in the library
//   lengths-extra.txt, beside this script, holds words set by hand
// Output line: folded form, then the positions of long vowels (0-9, a-z);
// a second reading follows after a slash.
import { readFileSync, writeFileSync } from "node:fs";
import { createAnalyzer, unpackDictionary, fold } from "../dist/js/analyze.js";

const data = new URL("../dist/data/", import.meta.url), read = (p) => readFileSync(new URL(p, data), "utf8");
const { analyze } = createAnalyzer(unpackDictionary(read("dictionary.txt"), JSON.parse(read("grammar.json"))));
const known = JSON.parse(readFileSync(process.argv[2], "utf8"));
const POS = { noun: "N", name: "N", verb: "V", adj: "ADJ", adv: "ADV", pron: "PRON", det: "PRON", prep: "PREP", conj: "CONJ", num: "NUM", participle: "V" };
const digit = (i) => i.toString(36);
/** "cōgitāre" → "15" */
function marks(word) {
  let i = 0, out = "";
  for (const c of word.toLowerCase().replace(/æ/g, "ae").replace(/œ/g, "oe").normalize("NFD")) {
    if (c === "\u0304") out += digit(i - 1);
    else if (/[a-z]/.test(c)) i++;
  }
  return out;
}
const headMarks = (e) => (e.orth && fold(e.orth) === fold(e.lemma) ? marks(e.orth) : null);
const starts = (m, head, n) => [...head].filter((c) => parseInt(c, 36) < n).join("") === [...m].filter((c) => parseInt(c, 36) < n).join("");

const result = new Map(), endings = new Map();
for (const [form, options] of Object.entries(known)) {
  const e = analyze(form).groups[0]?.entry, head = e && headMarks(e), n = e ? Math.max(1, Math.min(form.length, fold(e.lemma).length) - 2) : 0;
  const score = new Map();
  for (const [key, count] of Object.entries(options)) {
    const [word, pos] = key.split("|"), m = marks(word);
    // The dictionary's first reading decides between vēnit and venit.
    const s = Math.min(count, 3) / 10 + (e && POS[pos] === e.pos ? 2 : 0) + (head !== null && head !== undefined && starts(m, head, n) ? 3 : 0);
    score.set(m, Math.max(score.get(m) ?? 0, s));
  }
  const list = [...score].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length).map((x) => x[0]);
  result.set(form, list);
  if (list.length === 1) for (let k = 2; k <= 5 && k < form.length; k++) {
    const suffix = form.slice(-k), m = [...list[0]].map((c) => parseInt(c, 36) - (form.length - k)).filter((i) => i >= 0).join(",");
    const x = endings.get(suffix) ?? endings.set(suffix, new Map()).get(suffix);
    x.set(m, (x.get(m) ?? 0) + 1);
  }
}
// Forms without a table: the beginning from the headword, the end from the
// commonest pattern of words that end alike.
let guessed = 0;
const byHand = new Set();
for (const line of readFileSync(process.argv[3], "utf8").split("\n")) {
  const form = line.split("\t")[0];
  if (result.has(form) || form.length < 3) continue;
  const e = analyze(form).groups[0]?.entry, head = e && headMarks(e);
  if (!e || head === null || head === undefined) continue;
  const lemma = fold(e.lemma);
  let same = 0;
  while (same < form.length && form[same] === lemma[same]) same++;
  const set = new Set([...head].map((c) => parseInt(c, 36)).filter((i) => i < same));
  if (same < form.length) {
    set.forEach((i) => { if (i >= same - 1 && same > 1) set.delete(i); });
    for (let k = Math.min(5, form.length - 1); k >= 2; k--) {
      const x = endings.get(form.slice(-k));
      if (!x) continue;
      const [m, n] = [...x].sort((a, b) => b[1] - a[1])[0];
      if (n < 5) continue;
      for (const i of m ? m.split(",") : []) if (+i + form.length - k >= same - 1) set.add(+i + form.length - k);
      break;
    }
  }
  result.set(form, [[...set].sort((a, b) => a - b).map(digit).join("")]);
  guessed++;
}
// Words set by hand come first; other readings stay behind them.
for (const word of readFileSync(new URL("lengths-extra.txt", import.meta.url), "utf8").split(/\s+/).filter(Boolean)) {
  const form = fold(word), m = marks(word), old = byHand.has(form) ? result.get(form) : (result.get(form) ?? []).filter((x) => x !== m);
  result.set(form, byHand.has(form) ? [...new Set([old[0], m, ...old])] : [m, ...old]);
  byHand.add(form);
}
const lines = [...result].filter(([, l]) => l.some((m) => m)).map(([f, l]) => `${f} ${l.slice(0, 2).join("/")}`).sort();
writeFileSync(new URL("lengths.txt", data), lines.join("\n") + "\n");
console.log(`${result.size} forms, ${guessed} by pattern, ${lines.length} with a long vowel`);
