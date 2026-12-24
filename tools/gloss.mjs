// Work list for Chinese glosses and for words the dictionary lacks.
//   node tools/gloss.mjs status
//   node tools/gloss.mjs next [count] [skip]       rows: lemma, pos, parts, English
//   node tools/gloss.mjs apply <file.tsv>          rows: lemma, pos, Chinese
//   node tools/gloss.mjs unknown [count] [skip]    forms without an entry, with a sentence each
//   node tools/gloss.mjs learn <file.tsv>          rows: lemma, parts, pos, English, Chinese, forms (space between)
//   node tools/gloss.mjs merge                     after build-dictionary.mjs: adds the Chinese of new words
// `learn` collects rows in tools/extra-words.tsv, which build-dictionary.mjs reads.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createAnalyzer, unpackDictionary, tokenize, fold } from "../dist/js/analyze.js";
import { pages, bodySentences } from "../dist/js/text.js";

const data = new URL("../dist/data/", import.meta.url), extraFile = new URL("extra-words.tsv", import.meta.url);
const read = (p) => readFileSync(new URL(p, data), "utf8");
const { analyze, entries } = createAnalyzer(unpackDictionary(read("dictionary.txt"), JSON.parse(read("grammar.json"))));
const rows = (text) => text.split("\n").slice(1).filter(Boolean).map((l) => l.split("\t"));
const zh = new Map(rows(read("zh.tsv")).map(([l, p, g]) => [`${l}|${p}`, g]));
const extra = existsSync(extraFile) ? rows(readFileSync(extraFile, "utf8")) : [];
// Chinese of the extra words that are entries of their own.
for (const [l, , p, , g] of extra) if (g && !zh.has(`${l}|${p}`) && entries.some((e) => e.lemma === l && e.pos === p)) zh.set(`${l}|${p}`, g);
const store = () => { const known = new Set(entries.map((e) => `${e.lemma}|${e.pos}`)); writeFileSync(new URL("zh.tsv", data), `lemma\tpos\tzh\n${[...zh].filter(([k]) => known.has(k)).map(([k, g]) => `${k.replace("|", "\t")}\t${g}`).join("\n")}\n`); };
const [command, a, b] = process.argv.slice(2);
const cut = (list, count) => list.slice(Number(b) || 0, (Number(b) || 0) + (Number(a) || count));
function count() {
  const forms = new Map();
  for (const w of JSON.parse(read("library.json"))) for (const p of w.parts)
    for (const s of pages(JSON.parse(read(`texts/${p.file}.json`))).flat().flatMap(bodySentences))
      for (const t of tokenize(s)) if (t.word) {
        const k = fold(t.text), x = forms.get(k) ?? forms.set(k, { n: 0, form: t.text, s }).get(k);
        x.n++;
      }
  return forms;
}
function missing(forms) {
  const use = new Map();
  for (const [f, { n }] of forms) for (const g of analyze(f).groups.slice(0, 3)) use.set(g.entry, (use.get(g.entry) ?? 0) + n);
  const seen = new Set();
  // Two words can share lemma and part of speech: show the English of both.
  const same = new Map();
  for (const e of entries) same.set(`${e.lemma}|${e.pos}`, [...(same.get(`${e.lemma}|${e.pos}`) ?? []), e.gloss]);
  return entries.filter((e) => e.lemma && !zh.has(`${e.lemma}|${e.pos}`)).sort((x, y) => (use.get(y) ?? 0) - (use.get(x) ?? 0))
    .filter((e) => { const k = `${e.lemma}|${e.pos}`; return !seen.has(k) && seen.add(k); })
    .map((e) => ({ ...e, gloss: [...new Set(same.get(`${e.lemma}|${e.pos}`))].join(" // ") }));
}
const unknown = (forms) => {
  const learned = new Set(extra.flatMap((r) => (r[5] ?? "").split(" ").map(fold)));
  return [...forms].filter(([f, x]) => x.n > 1 && f.length > 2 && !learned.has(f) && !analyze(f).groups.length).sort((x, y) => y[1].n - x[1].n);
};
if (command === "status") {
  const forms = count();
  console.log(`${zh.size} glosses; ${missing(forms).length} entries without Chinese; ${unknown(forms).length} unknown forms used at least twice`);
} else if (command === "next") {
  console.log("lemma\tpos\tparts\tenglish");
  for (const e of cut(missing(count()), 100)) console.log([e.lemma, e.pos, e.parts, e.gloss].join("\t"));
} else if (command === "unknown") {
  for (const [, x] of cut(unknown(count()), 60)) console.log(`${x.form}\t${x.n}\t${x.s.slice(0, 200).replace(/\s+/g, " ")}`);
} else if (command === "apply") {
  const known = new Set(entries.map((e) => `${e.lemma}|${e.pos}`));
  let n = 0;
  for (const r of readFileSync(a, "utf8").split("\n").map((l) => l.trim().split("\t"))) {
    if ((r[0] === "lemma" && r[1] === "pos") || (r[0] === "lemma" && r[1] === "parts") || !r[0]) continue;
    if (r.length !== 3 || !known.has(`${r[0]}|${r[1]}`) || !/[\u3400-\u9fff]/.test(r[2])) { console.log("refused:", r.join(" | ")); continue; }
    zh.set(`${r[0]}|${r[1]}`, r[2]);
    n++;
  }
  store();
  console.log(`${n} stored`);
} else if (command === "learn") {
  const have = new Set(extra.map((r) => `${r[0]}|${r[2]}`));
  for (const r of readFileSync(a, "utf8").split("\n").map((l) => l.trim().split("\t"))) {
    if ((r[0] === "lemma" && r[1] === "pos") || (r[0] === "lemma" && r[1] === "parts") || !r[0]) continue;
    if (r.length !== 6 || !/^(N|V|ADJ|ADV|PRON|PREP|CONJ|INTERJ|NUM)$/.test(r[2]) || !/[\u3400-\u9fff]/.test(r[4])) { console.log("refused:", r.join(" | ")); continue; }
    const same = extra.find((x) => x[0] === r[0] && x[2] === r[2]);
    if (same) same[5] = [...new Set([...same[5].split(" "), ...r[5].split(" ")])].join(" ");
    else if (!have.has(`${r[0]}|${r[2]}`)) extra.push(r);
  }
  writeFileSync(extraFile, `lemma\tparts\tpos\ten\tzh\tforms\n${extra.map((r) => r.join("\t")).join("\n")}\n`);
  console.log(`${extra.length} extra words`);
} else if (command === "merge") {
  store();
  console.log(`${zh.size} glosses`);
} else console.log("status | next | apply | unknown | learn | merge");
