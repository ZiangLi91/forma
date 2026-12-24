// Builds dist/data/ety/*.json: word origins, relatives in modern languages and
// Latin derivatives from English Wiktionary (CC BY-SA), for dictionary words.
// Usage: node tools/build-etymology.mjs <ety.jsonl>
// Each input line is one entry of kaikki.org's Latin extract, cut down to
// { w: word, pos, c: [spelling with vowel lengths], e: etymology text,
//   n: etymology number, d: [[language code, word], …], x: [derived words] }.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { fold, etyChunk, ETY_CHUNKS } from "../dist/js/analyze.js";

const POS = { noun: "N", name: "N", verb: "V", adj: "ADJ", adv: "ADV", pron: "PRON", det: "PRON", prep: "PREP", conj: "CONJ", num: "NUM", intj: "INTERJ" };
const LANGS = ["en", "fr", "it", "es", "de"];
const TREE = /^(▲ |Proto-|Pre-|Late |Old |Archaic |Ancient |Medieval |New |Vulgar |Latin |Etruscan |Classical |Koine |Epic |Attic |Ionic |Doric |\?|\*|-)/;
export function origin(text, word) {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  if (/^Etymology tree/i.test(lines[0] ?? "")) {
    lines.shift();
    // The tree ends with the word itself; the prose follows.
    lines.splice(0, lines.findLastIndex((l) => l.replace(/\W+$/u, "") === `Latin ${word}` || l === `Latin ${word}`) + 1);
    while (lines.length && TREE.test(lines[0]) && lines[0].length < 90 && !/\.$/.test(lines[0].replace(/(der|influ|bor|nom|calq|lbor|abbrev|univ|sl)\.\??$/, ""))) lines.shift();
  }
  let out = "";
  for (const s of lines.join(" ").replace(/: \* /g, ": ").match(/.*?[.!?](?=\s+[A-Z(]|$)|.+$/g) ?? []) {
    if (out && out.length + s.length > 330) break;
    out += s;
  }
  out = out.trim();
  // What still looks like a piece of the tree is worse than nothing.
  return out.length > 600 || /Proto-\S+ \*\S+ Proto|(bor|nom|der|influ)\. [A-Z]/.test(out) ? "" : out;
}
const dictionary = readFileSync(new URL("../dist/data/dictionary.txt", import.meta.url), "utf8").split("\n").map((l) => l.split("\t"));
const wanted = new Map();
for (const [lemma, , pos, , , , , , , , orth] of dictionary) {
  const k = `${fold(lemma)}|${pos}`;
  if (!wanted.has(k)) wanted.set(k, []);
  wanted.get(k).push({ lemma, orth: orth ?? "" });
}
const rows = new Map();
for (const line of readFileSync(process.argv[2], "utf8").split("\n")) {
  if (!line) continue;
  const r = JSON.parse(line), pos = POS[r.pos], text = origin(r.e, r.c[0] ?? r.w);
  const relatives = LANGS.map((code) => [code, [...new Set(r.d.filter((x) => x[0] === code && x[1] && !x[1].startsWith("*")).map((x) => x[1]))].slice(0, 6)]).filter((x) => x[1].length);
  const derived = r.x.filter((x) => x && !x.startsWith("*")).slice(0, 8);
  if (!pos || (!text && !relatives.length)) continue;
  for (const t of wanted.get(`${fold(r.w)}|${pos}`) ?? []) {
    const key = `${t.lemma}|${pos}`;
    const list = rows.get(key) ?? rows.set(key, []).get(key);
    const row = [r.c[0] ?? r.w, text, relatives, derived];
    if (list.length < 3 && !list.some((x) => x[1] === text)) list.push(row);
  }
}
const chunks = Array.from({ length: ETY_CHUNKS }, () => ({}));
for (const [key, list] of rows) chunks[etyChunk(key.split("|")[0])][key] = list;
const out = new URL("../dist/data/ety/", import.meta.url);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
chunks.forEach((c, i) => writeFileSync(new URL(`${i}.json`, out), JSON.stringify(c)));
console.log(`${rows.size} dictionary words with an origin`);
