// Loads the dictionaries on demand and looks words up.
import { openLengths } from "./speech.js";
import { createAnalyzer, unpackDictionary, fold, etyChunk } from "./analyze.js";

const url = (path) => new URL(`../data/${path}`, import.meta.url);
async function load(path, type = "json") {
  const r = await fetch(url(path));
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r[type]();
}
const once = (make) => {
  let p;
  return () => (p ??= make().catch((e) => { p = null; throw e; }));
};

export const openDictionary = once(async () => {
  const [text, grammar, zhText] = await Promise.all([
    load("dictionary.txt", "text"), load("grammar.json"), load("zh.tsv", "text").catch(() => ""), openLengths().catch(() => {}),
  ]);
  const zh = new Map(zhText.split("\n").slice(1).filter(Boolean).map((l) => {
    const [lemma, pos, gloss] = l.split("\t");
    return [`${lemma}|${pos}`, gloss];
  }));
  const analyzer = createAnalyzer(unpackDictionary(text, grammar));
  const zhOf = (e) => zh.get(`${e.lemma}|${e.pos}`) ?? "";
  const keys = analyzer.entries.map((e) => fold(e.lemma));
  const rank = (e) => "ABCDEFINX".indexOf(e.freq);
  const best = (list, n) => list.sort((a, b) => rank(a) - rank(b) || a.lemma.length - b.lemma.length).slice(0, n);
  return {
    analyze: analyzer.analyze, zhOf,
    find: (lemma, pos) => analyzer.entries.find((e) => e.lemma === lemma && e.pos === pos),
    /** Search by Latin form, beginning of a Latin word, Chinese or English. */
    search(query) {
      const q = query.trim();
      if (!q) return { forms: null, starts: [], meanings: [] };
      if (/[\u3400-\u9fff]/.test(q)) {
        // First the words that mean just this, then those that only mention it.
        const near = (e) => { const at = zhOf(e).split(/[；，]/).indexOf(q); return at === 0 ? 0 : at > 0 ? 1 : 2; };
        const found = analyzer.entries.filter((e) => zhOf(e).includes(q)), groups = [0, 1, 2].map((n) => found.filter((e) => near(e) === n));
        return { forms: null, starts: [], meanings: groups.flatMap((g) => best(g, 40)).slice(0, 40) };
      }
      const forms = /^[\p{L}\p{M}]+$/u.test(q) ? analyzer.analyze(q) : null;
      const shown = new Set(forms?.groups.map((g) => g.entry));
      const k = fold(q);
      const starts = best(analyzer.entries.filter((e, i) => keys[i].startsWith(k) && !shown.has(e)), 20);
      const word = new RegExp(`(^|[^a-z])${q.toLowerCase().replace(/[^a-z ]/g, "")}([^a-z]|$)`);
      const meanings = /^[a-z ]{2,}$/i.test(q)
        ? best(analyzer.entries.filter((e) => !shown.has(e) && !starts.includes(e) && word.test(e.gloss.toLowerCase())), 30) : [];
      return { forms, starts, meanings };
    },
  };
});

const lsIndex = once(() => load("ls/index.json"));
const chunks = new Map();
/** Full Lewis & Short articles for a headword. */
export async function lewisShort(lemma) {
  const key = fold(lemma).replace(/[^a-z]/g, "");
  const index = await lsIndex();
  let lo = 0, hi = index.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (index[mid] <= key) lo = mid; else hi = mid - 1;
  }
  if (!chunks.has(lo)) chunks.set(lo, load(`ls/${lo}.json`).catch((e) => { chunks.delete(lo); throw e; }));
  return (await chunks.get(lo)).filter((row) => fold(row[0]).replace(/[^a-z]/g, "") === key);
}

const origins = new Map();
/** Origins from Wiktionary: [spelling, text, [[language, words], …], derived]. */
export async function etymology(lemma, pos) {
  const n = etyChunk(lemma);
  if (!origins.has(n)) origins.set(n, load(`ety/${n}.json`).catch((e) => { origins.delete(n); throw e; }));
  return (await origins.get(n))[`${lemma}|${pos}`] ?? [];
}

export const openLibrary = once(() => load("library.json"));
export const openText = (file) => load(`texts/${file}.json`);
/** Translations of a text: { sentence id: [zh, en, groups, note] }. Not every text has them yet. */
export const openTranslations = (file) => load(`tr/${file}.json`).catch(() => ({}));
