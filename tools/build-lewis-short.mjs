// Splits Lewis & Short into small files that the site loads on demand, and
// adds vowel lengths from its headwords to dist/data/dictionary.txt.
// Run after build-dictionary.mjs.
// Usage: node tools/build-lewis-short.mjs <path to a lewis-short-json checkout>
import { readFileSync, readdirSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fold } from "../dist/js/analyze.js";

const src = process.argv[2];
if (!src) throw new Error("Pass the path to a lewis-short-json checkout.");
const out = new URL("../dist/data/", import.meta.url);
const SENSES = 14, LENGTH = 420, CHUNK = 260_000;

const flat = (s) => (Array.isArray(s) ? s.flatMap(flat) : [s]);
const tidy = (s) => String(s ?? "").replace(/\s+/g, " ").replace(/ ([,;:.)])/g, "$1").trim();
function shorten(s) {
  if (s.length <= LENGTH) return s;
  const cut = s.slice(0, LENGTH);
  const stop = Math.max(cut.lastIndexOf("; "), cut.lastIndexOf(": "), cut.lastIndexOf(", "));
  return (stop > LENGTH / 2 ? cut.slice(0, stop) : cut) + " …";
}

const rows = [], orth = new Map();
for (const f of readdirSync(src).filter((f) => /^ls_\w\.json$/.test(f)).sort())
  for (const e of JSON.parse(readFileSync(join(src, f), "utf8"))) {
    if (["greek", "spur", "foreign"].includes(e.entry_type)) continue;
    const key = e.key.replace(/\d+$/, "");
    const id = fold(key).replace(/[^a-z]/g, "");
    if (!id) continue;
    const notes = tidy(e.main_notes);
    const first = notes.split(/[ ,;(]/)[0];
    const head = tidy(e.title_orthography) || (fold(first).replace(/[^a-z]/g, "") === id ? first : key);
    const clean = head.normalize("NFD").replace(/[\u0306\u0308-]/g, "").normalize("NFC");
    if (/[\u0304]/.test(clean.normalize("NFD")) && fold(clean) === id && !orth.has(id)) orth.set(id, clean);
    const all = flat(e.senses ?? []).map(tidy).filter((s) => s.length > 2);
    rows.push([id, head.replace(/-/g, ""), tidy(e.title_genitive), e.gender ? tidy(e.gender)[0].toLowerCase() : "",
      shorten(notes), all.slice(0, SENSES).map(shorten), Math.max(0, all.length - SENSES)]);
  }
rows.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));

rmSync(new URL("ls/", out), { recursive: true, force: true });
mkdirSync(new URL("ls/", out), { recursive: true });
const index = [];
let chunk = [], size = 0;
const flush = () => {
  if (!chunk.length) return;
  writeFileSync(new URL(`ls/${index.length}.json`, out), JSON.stringify(chunk));
  index.push(chunk[0][0]);
  chunk = []; size = 0;
};
for (const [i, r] of rows.entries()) {
  // Homographs stay in one file.
  if (size > CHUNK && rows[i - 1][0] !== r[0]) flush();
  chunk.push(r);
  size += JSON.stringify(r).length;
}
flush();
writeFileSync(new URL("ls/index.json", out), JSON.stringify(index));

// Vowel lengths that Lewis & Short leaves to the reader.
const HIDDEN = { rex: "rēx", lex: "lēx", pax: "pāx", vox: "vōx", lux: "lūx", nox: "nox", mos: "mōs", os: "ōs", flos: "flōs", ius: "iūs", rus: "rūs", crus: "crūs", res: "rēs", spes: "spēs", dies: "diēs", fides: "fidēs", vis: "vīs", sol: "sōl", ver: "vēr", pes: "pēs", non: "nōn", nos: "nōs", vos: "vōs", tu: "tū", qui: "quī", quis: "quis", hic: "hic", mens: "mēns", pons: "pōns", mons: "mōns", fons: "fōns", gens: "gēns", ars: "ars", pars: "pars", urbs: "urbs", consul: "cōnsul" };
const file = new URL("dictionary.txt", out);
let marked = 0;
const lines = readFileSync(file, "utf8").trimEnd().split("\n").map((line) => {
  const c = line.split("\t").slice(0, 10);
  const [lemma, parts, pos, which, vari] = c;
  let o = HIDDEN[lemma] ?? orth.get(fold(lemma)) ?? lemma;
  if (fold(o) !== fold(lemma)) o = lemma;
  if (pos === "V" && which !== "5" && /o$/.test(o)) o = o.replace(/o$/, "ō");
  if (pos === "V" && which === "2" && /or$/.test(lemma)) o = o.replace(/[eē]or$/, "eor");
  if (pos === "N" && which === "3") {
    if (/o$/.test(o)) o = o.replace(/o$/, "ō");
    if (/as$/.test(o) && /atis$/.test(parts)) o = o.replace(/as$/, "ās");
    if (/us$/.test(o) && /utis$/.test(parts)) o = o.replace(/us$/, "ūs");
    if (/es$/.test(o) && /is$/.test(parts)) o = o.replace(/es$/, "ēs");
  }
  if (pos === "N" && which === "5") o = o.replace(/es$/, "ēs");
  o = o.replace(/n([sf])/g, (m) => m).replace(/([aeiou])(n[sf])/g, (m, v, c2) => ({ a: "ā", e: "ē", i: "ī", o: "ō", u: "ū" })[v] + c2);
  if (o !== lemma) marked++;
  return [...c, o === lemma ? "" : o].join("\t");
});
writeFileSync(file, lines.join("\n") + "\n");
console.log(`${rows.length} entries in ${index.length} files; ${marked} headwords with vowel lengths`);
