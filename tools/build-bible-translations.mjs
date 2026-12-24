// Lines up two published translations with the verses of the Vulgate:
// Douay-Rheims (English, made from the Vulgate, same numbering) and the
// Chinese Union Version (made from Hebrew and Greek, numbered differently in
// places). Both are in the public domain.
// Usage: node tools/build-bible-translations.mjs <eng-dra.usfx.xml> <chi-cuv-simp.usfx.xml>
// Run after build-texts.mjs. Writes dist/data/tr/vulgata-*.json: { id: [zh, en] }.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { numbered, sentenceId } from "../dist/js/text.js";

const data = new URL("../dist/data/", import.meta.url);
mkdirSync(new URL("tr/", data), { recursive: true });
function load(path) {
  const books = {};
  for (const [, id, body] of readFileSync(path, "utf8").matchAll(/<book id="([^"]*)"[^>]*>([\s\S]*?)<\/book>/g)) {
    const chapters = (books[id] = {});
    for (const [, c, text] of body.matchAll(/<c id="(\d+)"\s*\/>([\s\S]*?)(?=<c id=|$)/g)) {
      const verses = (chapters[c] = new Map());
      for (const [, v, s] of text.matchAll(/<v id="([^"]+)"[^>]*\/>([\s\S]*?)(?=<v id=|<ve\s*\/>|$)/g))
        verses.set(v, s.replace(/<(f|x)\b[\s\S]*?<\/\1>/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim());
    }
  }
  return books;
}
const english = load(process.argv[2]), chinese = load(process.argv[3]);
const ORDER = "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH TOB JDT EST JOB PSA PRO ECC SNG WIS SIR ISA JER LAM BAR EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL 1MA 2MA MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV".split(" ");

/** Pair two runs of verses by length: 1-1, 1-2, 2-1, or one left alone. */
function align(latin, other) {
  const sum = (l) => l.reduce((n, x) => n + x.text.length, 0), ratio = sum(other) / sum(latin);
  const cost = (a, b) => Math.abs(sum(a) * ratio - sum(b)) / Math.sqrt(sum(a) * ratio + sum(b) + 1);
  const n = latin.length, m = other.length, best = Array.from({ length: n + 1 }, () => Array(m + 1).fill(null));
  best[0][0] = { c: 0 };
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    if (!best[i][j]) continue;
    for (const [a, b, extra] of [[1, 1, 0], [1, 2, 2], [2, 1, 2], [1, 0, 6], [0, 1, 6]]) {
      if (i + a > n || j + b > m) continue;
      const c = best[i][j].c + extra + (a && b ? cost(latin.slice(i, i + a), other.slice(j, j + b)) : 0);
      if (!best[i + a][j + b] || c < best[i + a][j + b].c) best[i + a][j + b] = { c, a, b };
    }
  }
  for (let i = n, j = m; i || j;) {
    const { a, b } = best[i][j];
    if (a && b) for (const v of latin.slice(i - a, i)) v.zh = other.slice(j - b, j).map((x) => x.text).join("");
    i -= a;
    j -= b;
  }
}
/** The chapters of the Chinese Psalter that make up a psalm of the Vulgate. */
const psalm = (n) => (n < 9 || n > 147 ? [[n]] : n === 9 ? [[9], [10]] : n < 113 ? [[n + 1]] : n === 113 ? [[114], [115]] : n === 114 ? [[116, 1, 9]] : n === 115 ? [[116, 10, 19]] : n < 146 ? [[n + 1]] : n === 146 ? [[147, 1, 11]] : [[147, 12, 20]]);
const verses = (book, c, from = 1, to = 999) => [...(chinese[book]?.[c] ?? [])].filter(([v]) => parseInt(v) >= from && parseInt(v) <= to).map(([v, text]) => ({ v, text }));

let total = 0, zhCount = 0, enCount = 0, guessed = 0;
ORDER.forEach((book, b) => {
  const chapters = [];
  for (const p of JSON.parse(readFileSync(new URL(`texts/vulgata-${b + 1}.json`, data), "utf8"))) {
    const head = p.match(/^# Caput (\d+)/), number = p.match(numbered);
    if (p.startsWith("# ")) chapters.push({ c: head ? Number(head[1]) : chapters.length + 1, list: [] });
    else if (number) (chapters.length ? chapters : (chapters.push({ c: 1, list: [] }), chapters)).at(-1).list.push({ v: number[1], text: p.slice(number[0].length) });
  }
  const pairs = [];
  let open = null;
  for (const { c, list } of chapters) {
    for (const x of list) x.en = english[book]?.[c]?.get(x.v);
    if (!chinese[book]) continue;
    if (book === "PSA") {
      const other = psalm(c).flatMap(([n, from, to]) => verses(book, n, from, to));
      const shift = list.length - other.length, title = other[0]?.text.match(/^（[^）]*）/)?.[0];
      if (shift >= 0 && shift <= 2 && (shift === 0 || title)) {
        if (shift) { list[0].zh = title; other[0].text = other[0].text.slice(title.length); }
        other.forEach((x, i) => { list[i + shift].zh = x.text; });
      } else pairs.push([list, other]);
      continue;
    }
    if (book === "EST" && c > 9) { if (c === 10) list.slice(0, 3).forEach((x, i) => { x.zh = verses(book, 10)[i]?.text; }); continue; }
    if (book === "DAN" && c > 2) {
      if (c === 3) {
        list.slice(0, 23).forEach((x, i) => { x.zh = verses(book, 3)[i]?.text; });
        pairs.push([list.slice(90), [...verses(book, 3, 24), ...verses(book, 4, 1, 3)]]);
      } else if (c === 4) pairs.push([list, verses(book, 4, 4)]);
      else if (c < 13) pairs.push([list, verses(book, c)]);
      continue;
    }
    // Chapters that are cut at another place are paired together.
    const other = verses(book, c);
    if (other.length === list.length && !open) list.forEach((x, i) => { x.zh = other[i].text; });
    else if (other.length === list.length) { list.forEach((x, i) => { x.zh = other[i].text; }); open = null; }
    else if (open) { open[0].push(...list); open[1].push(...other); }
    else pairs.push(open = [[...list], [...other]]);
  }
  for (const [a, o] of pairs) if (a.length && o.length) { a.length === o.length ? a.forEach((x, i) => { x.zh = o[i].text; }) : align(a, o); guessed += a.length; }
  const out = {};
  for (const x of chapters.flatMap((ch) => ch.list)) {
    total++;
    if (x.zh) zhCount++;
    if (x.en) enCount++;
    if (x.zh || x.en) out[sentenceId(x.text)] = [x.zh ?? "", x.en ?? ""];
  }
  writeFileSync(new URL(`tr/vulgata-${b + 1}.json`, data), JSON.stringify(out));
  if (process.argv[4] === book) for (const x of chapters.flatMap((ch) => ch.list.map((y) => ({ ...y, c: ch.c })))) if (Number(process.argv[5]) === x.c) console.log(`${x.c}:${x.v} ${x.text.slice(0, 50)} | ${(x.en ?? "").slice(0, 45)} | ${(x.zh ?? "—").slice(0, 26)}`);
});
console.log(`${total} verses; English ${enCount}, Chinese ${zhCount} (${guessed} paired by length)`);
