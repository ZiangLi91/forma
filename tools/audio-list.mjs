// Lists what to record: every sentence of the guided passages and exercises,
// their words, the core vocabulary, then the commonest words of the library.
// Usage: node tools/audio-list.mjs <forms.tsv> <number of common words> > list.jsonl
import { readFileSync } from "node:fs";
import { READINGS } from "../dist/js/readings.js";
import { QUESTION_MAP } from "../dist/js/exercises.js";
import { createAnalyzer, unpackDictionary, tokenize } from "../dist/js/analyze.js";
import { setLengths, textWithLengths } from "../dist/js/lengths.js";
import { phonemes, soundKey } from "../dist/js/pronounce.js";

const read = (p) => readFileSync(new URL(`../dist/data/${p}`, import.meta.url), "utf8");
setLengths(read("lengths.txt"));
const { entries } = createAnalyzer(unpackDictionary(read("dictionary.txt"), JSON.parse(read("grammar.json"))));
const spoken = [...QUESTION_MAP.values()].map((q) => q.sentence ?? q.form).filter(Boolean);
const lines = [...READINGS.flatMap((r) => r.s.map((s) => s[0])), ...spoken];
const seen = new Set(), found = { classical: [], church: [] };
function add(text, kind) {
  for (const style of ["classical", "church"]) {
    const sound = phonemes(textWithLengths(text), style), id = `${style} ${soundKey(sound)}`;
    if (!sound || seen.has(id)) continue;
    seen.add(id);
    found[style].push(JSON.stringify({ style, key: soundKey(sound), sound, kind, text }));
  }
}
for (const x of lines) add(x, /\s/.test(x) ? "sentence" : "word");
for (const x of lines) for (const t of tokenize(x)) if (t.word) add(t.text, "word");
const core = new Set(read("zh.tsv").split("\n").slice(1).map((l) => l.split("\t").slice(0, 2).join("|")));
const numeral = (f) => !["mi", "di", "ui"].includes(f) && /^m*(cm|cd|d?c{0,4})(xc|xl|l?x{0,4})(ix|iu|u?i{0,4})$/.test(f);
const forms = readFileSync(process.argv[2], "utf8").split("\n").map((l) => l.split("\t")[0]).filter((f) => /[aeiouy]/.test(f) && !numeral(f));
const heads = entries.filter((e) => core.has(`${e.lemma}|${e.pos}`)).map((e) => (e.orth || e.lemma).replace(/[^\p{L}\p{M} ]/gu, ""));
const common = forms.slice(0, Number(process.argv[3]));
for (const x of common.slice(0, 1500)) add(x, "word");
for (const x of heads) add(x, "word");
for (const x of common) add(x, "word");
// Classical pronunciation is the site's default, so it is recorded first.
console.log([...found.classical, ...found.church].join("\n"));
