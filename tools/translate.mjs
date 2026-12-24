// Work list for translating the library sentence by sentence.
//   node tools/translate.mjs status
//   node tools/translate.mjs next [count] [skip]   prints { file, items: [{ id, la }] }
//   node tools/translate.mjs apply <result.json>   checks results and stores them
//   node tools/translate.mjs reviewed <text file> <ids.txt>   marks stored sentences as reviewed
// "reviewed": true in a result, or on an item, marks it as checked sentence by sentence.
// Result: { file, by, items: [{ id, zh, en, parts: [[latin words, role, zh, en]], noteZh, noteEn }] }
// Parts cut the whole sentence, in its own word order, into groups of words.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { pages, bodySentences, sentenceId } from "../dist/js/text.js";
import { tokenize, fold } from "../dist/js/analyze.js";
import { ROLES } from "../dist/js/roles.js";

const data = new URL("../dist/data/", import.meta.url);
const json = (path) => JSON.parse(readFileSync(new URL(path, data), "utf8"));
// The Bible has published translations of its own.
const works = json("library.json").filter((w) => w.id !== "vulgata");
// What a learner is likely to open first.
const FIRST = ["caesar-bg-1", "principia-3", "descartes-4", "descartes-5", "cicero-cat-1", "phaedrus-1", "nepos-6", "eutropius-1", "newton-1", "newton-2", "newton-3",
  "principia-1", "principia-2", "seneca-ep-1", "augustine-conf-1", "vergil-aen-1", "catullus-1", "seneca-brev-1", "cicero-rep6-1", "spinoza-1", "bacon-2", "einhard-1", "magna-carta-1", "cicero-amic-1", "livy-1"];
const rest = works.flatMap((w) => w.parts.map((p) => ({ file: p.file, level: w.level }))).filter((p) => !FIRST.includes(p.file)).sort((a, b) => a.level - b.level).map((p) => p.file);
const files = [...FIRST, ...rest];
const list = (file) => {
  const seen = new Set();
  return pages(json(`texts/${file}.json`)).flat().flatMap(bodySentences).map((la) => ({ id: sentenceId(la), la })).filter((x) => !seen.has(x.id) && seen.add(x.id));
};
const done = (file) => (existsSync(new URL(`tr/${file}.json`, data)) ? json(`tr/${file}.json`) : {});
const save = (file, d) => {
  mkdirSync(new URL("tr/", data), { recursive: true });
  writeFileSync(new URL(`tr/${file}.json`, data), JSON.stringify(d).replace(/\],"/g, '],\n"'));
};
const [command, a, b] = process.argv.slice(2);
if (command === "status") {
  let all = 0, ready = 0;
  for (const f of files) {
    const l = list(f), d = done(f), n = l.filter((x) => d[x.id]).length;
    all += l.length;
    ready += n;
    if (n) console.log(`${f}: ${n}/${l.length}`);
  }
  console.log(`${ready}/${all} sentences`);
} else if (command === "next") {
  let skip = Number(b) || 0;
  const count = Number(a) || 25;
  for (const file of files) {
    const d = done(file), open = list(file).filter((x) => !d[x.id]);
    if (skip >= open.length) { skip -= open.length; continue; }
    console.log(JSON.stringify({ file, items: open.slice(skip, skip + count) }, null, 1));
    break;
  }
} else if (command === "apply") {
  const result = JSON.parse(readFileSync(a, "utf8")), d = done(result.file), source = new Map(list(result.file).map((x) => [x.id, x.la]));
  const wordsOf = (s) => tokenize(s).filter((t) => t.word).map((t) => fold(t.text));
  let ok = 0;
  const refused = [];
  for (const x of result.items) {
    const la = source.get(x.id);
    const good = (s) => typeof s === "string" && s.trim() && s.length < 4000;
    if (!la || !good(x.zh) || !good(x.en) || !/[\u3400-\u9fff]/.test(x.zh)) { refused.push(`${x.id}: no translation`); continue; }
    const words = wordsOf(la);
    let at = 0;
    const parts = (Array.isArray(x.parts) ? x.parts : []).map(([text, role, zh, en]) => {
      const w = wordsOf(String(text)), fits = w.length && w.every((y, i) => y === words[at + i]) && ROLES[role] && good(zh) && good(en);
      at += w.length;
      return fits ? [w.length, role, zh.trim(), en.trim()] : null;
    });
    const whole = parts.length && !parts.includes(null) && at === words.length;
    if (!whole) refused.push(`${x.id}: parts do not match the sentence (translation kept)`);
    d[x.id] = [x.zh.trim(), x.en.trim(), whole ? parts : [], good(x.noteZh) && good(x.noteEn) ? [x.noteZh.trim(), x.noteEn.trim()] : [], ...(x.reviewed || result.reviewed ? [1] : [])];
    ok++;
  }
  save(result.file, d);
  console.log(`${result.file}: stored ${ok} of ${result.items.length}`);
  if (refused.length) console.log(refused.join("\n"));
} else if (command === "reviewed") {
  const d = done(a), ids = readFileSync(b, "utf8").split(/\s+/).filter((id) => d[id]);
  for (const id of ids) d[id] = [...d[id].slice(0, 4), 1];
  save(a, d);
  console.log(`${ids.length} marked`);
} else console.log("reviewed | status | next [count] [skip] | apply <result.json>");
