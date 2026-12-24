// Builds dist/data/dictionary.txt and grammar.json from Whitaker's Words.
// Usage: node tools/build-dictionary.mjs <path to a whitakers-words checkout>
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fold, createAnalyzer, unpackDictionary } from "../dist/js/analyze.js";

const src = process.argv[2];
if (!src) throw new Error("Pass the path to a whitakers-words checkout.");
const read = (f) => readFileSync(join(src, f), "latin1").split(/\r?\n/);

const TAGS = { N: 3, PRON: 3, ADJ: 4, NUM: 4, V: 5, VPAR: 6, SUPINE: 3, ADV: 1, PREP: 1 };
const CLASSLESS = ["ADV", "PREP", "CONJ", "INTERJ"];

// Each line: part of speech, class, tags, stem key, ending length, ending, age, frequency.
const inflections = [];
for (const raw of read("INFLECTS.LAT")) {
  const t = raw.replace(/--.*/, "").trim().split(/\s+/);
  if (t.length < 4) continue;
  const pos = t.shift();
  const freq = t.pop(), age = t.pop();
  const which = CLASSLESS.includes(pos) ? 0 : +t.shift();
  const vari = CLASSLESS.includes(pos) ? 0 : +t.shift();
  const n = TAGS[pos] ?? 0;
  // NUM ... ADVERB has the same tag count; X fills the case slots.
  const tags = t.slice(0, n);
  const [key, len, end] = t.slice(n);
  inflections.push([pos, which, vari, tags, +key, +len ? end : "", age, freq]);
}

const genderFits = (g, e) =>
  g === "X" || g === e.gender || (g === "C" && e.gender !== "N") ||
  (["C", "X"].includes(e.gender) && g !== "N");

/** The most usual form of entry e whose ending passes the test. */
function form(pos, e, test) {
  const rank = (i) =>
    i[7].charCodeAt(0) * 10 - (i[1] === e.which) * 2 - (i[2] === e.vari);
  const best = inflections
    .filter(
      (i) =>
        i[0] === pos && (i[1] === e.which || i[1] === 0) &&
        (i[2] === e.vari || i[2] === 0) && test(i[3], i) &&
        e.st[i[4] - 1] != null,
    )
    .sort((a, b) => rank(a) - rank(b))[0];
  return best ? e.st[best[4] - 1] + best[5] : "";
}

function headword(e) {
  const { pos, which } = e;
  if (pos === "N") {
    if (which === 9) return [e.st[0], "indecl."];
    const c = (name) =>
      form("N", e, (t) => t[0] === name && t[1] === "S" && genderFits(t[2], e));
    return [c("NOM") || e.st[0], c("GEN")];
  }
  if (pos === "ADJ") {
    if (which === 9) return [e.st[0], "indecl."];
    if (e.kind === "COMP") return [`${e.st[0]}or`, `${e.st[0]}us`];
    if (e.kind === "SUPER") return [`${e.st[0]}mus`, `${e.st[0]}ma, ${e.st[0]}mum`];
    const nom = (g) =>
      form("ADJ", e, (t) =>
        t[0] === "NOM" && t[1] === "S" && t[3] === "POS" &&
        (t[2] === g || t[2] === "X" || (t[2] === "C" && g !== "N")));
    const [m, f, n] = [nom("M"), nom("F"), nom("N")];
    if (m === n)
      return [m, `gen. ${form("ADJ", e, (t) => t[0] === "GEN" && t[1] === "S" && t[3] === "POS")}`];
    return [m || e.st[0], m === f ? n : `${f}, ${n}`];
  }
  if (pos === "V") {
    const voice = e.kind === "DEP" ? "PASSIVE" : "ACTIVE";
    const impers = e.kind === "IMPERS";
    const first = e.kind === "PERFDEF" ? "" : form("V", e, (t) =>
      t[0] === "PRES" && t[1] === voice && t[2] === "IND" &&
      t[3] === (impers ? "3" : "1") && t[4] === "S");
    const inf = e.kind === "PERFDEF" ? "" : form("V", e, (t) =>
      t[0] === "PRES" && t[1] === voice && t[2] === "INF");
    const deponent = e.kind === "DEP" || e.kind === "SEMIDEP";
    const perf = deponent
      ? e.st[3] ? `${e.st[3]}us sum` : ""
      : e.st[2] ? e.st[2] + (impers ? "it" : "i") : "";
    const supine = !deponent && !impers && e.st[3] ? `${e.st[3]}us` : "";
    if (!first) return [perf || e.st[0], supine];
    return [first, [inf, perf, supine].filter(Boolean).join(", ")];
  }
  if (pos === "PRON" || pos === "PACK") {
    if (which === 5) {
      const lemma = { ego: "ego", tu: "tu", n: "nos", v: "vos" }[e.st[0]] ?? "sui";
      return [lemma, ""];
    }
    if (which === 1) {
      const suffix = e.gloss.match(/\(w\/-(\w+)/)?.[1] ?? "";
      if (pos === "PACK")
        return ["que", "quam", "piam"].includes(suffix)
          ? [`quis${suffix}`, `quid${suffix}`]
          : [`qui${suffix}`, `quae${suffix}, quod${suffix}`];
      if (e.st[0].startsWith("aliqu")) return ["aliquis", "aliquid"];
      return ["INTERR", "INDEF"].includes(e.kind) ? ["quis", "quid"] : ["qui", "quae, quod"];
    }
    if (which === 3) return e.st[0] === "h" ? ["hic", "haec, hoc"] : [`${e.st[0]}ic`, ""];
    if (which === 4) return e.vari === 2 ? ["idem", "eadem, idem"] : ["is", "ea, id"];
    if (which === 6)
      return [`${e.st[0]}e`, `${e.st[0]}a, ${e.st[0]}${e.vari === 2 ? "um" : "ud"}`];
    return [e.st[0], ""];
  }
  if (pos === "NUM" && which !== 2) {
    const m = form("NUM", { ...e, st: [e.st[0]] }, (t, i) =>
      t[0] === "NOM" && ["M", "C", "X"].includes(t[2]) &&
      (e.kind === "X" ? i[4] === 1 : t[3] === e.kind));
    return [m || e.st[0], ""];
  }
  return [e.st[0], ""];
}

const entries = [];
for (const raw of read("DICTLINE.GEN")) {
  if (!raw.trim()) continue;
  const line = raw.padEnd(112);
  const part = line.slice(76, 100).trim().split(/\s+/);
  const flags = line.slice(100, 110).trim().split(/\s+/);
  const gloss = line.slice(110).trim().replace(/;$/, "");
  const pos = part[0];
  const e = { pos, which: 0, vari: 0, gender: "", kind: "", freq: flags[3], gloss };
  if (["N", "ADJ", "V", "PRON", "PACK", "NUM"].includes(pos)) {
    e.which = +part[1];
    e.vari = +part[2];
    if (pos === "N") [e.gender, e.kind] = [part[3], part[4]];
    else e.kind = part[3] ?? "X";
  } else e.kind = part[1] ?? "";
  e.st = [0, 1, 2, 3]
    .map((i) => line.slice(i * 19, i * 19 + 19).trim())
    .map((s) => (!s || s === "zzz" ? null : s));
  while (e.st.length > 1 && e.st.at(-1) == null) e.st.pop();
  // Continuation lines start with "|" and belong to the entry before them.
  if (gloss.startsWith("|")) {
    const same = (x) => x.pos === pos && x.st.join() === e.st.join();
    const host = entries.findLast((x) => same(x) && x.gender === e.gender) ?? entries.findLast(same);
    if (host) {
      host.gloss += "; " + gloss.replace(/^\|+/, "");
      continue;
    }
    e.gloss = gloss.replace(/^\|+/, "");
  }
  entries.push(e);
}
// "sum" is built into the original program instead of listed in its data.
entries.push({
  pos: "V", which: 5, vari: 1, gender: "", kind: "TO_BEING", freq: "A",
  st: ["s", "", "fu", "fut"], gloss: "be; exist; (also used to form verb perfect passive tenses)",
});
for (const e of entries) [e.lemma, e.parts] = headword(e);

// Irregular whole forms come in groups of three lines.
const uniques = [];
const lines = read("UNIQUES.LAT").filter((l) => l.trim());
for (let i = 0; i + 2 < lines.length; i += 3) {
  const lemma = lines[i].trim();
  let id = entries.findIndex((e) => e.kind === "UNIQUE" && e.lemma === lemma);
  if (id < 0) {
    id = entries.length;
    entries.push({
      lemma, parts: "", pos: lines[i + 1].trim().split(/\s+/)[0], which: 0,
      vari: 0, gender: "", kind: "UNIQUE", freq: "C", st: [null],
      gloss: lines[i + 2].trim().replace(/;$/, ""),
    });
  }
  uniques.push([fold(lemma), id]);
}

// The source gives no first stem for these: Greek adjectives, and words that
// exist only as comparatives or in the plural.
for (const e of entries) {
  if (e.lemma && e.lemma !== "null") continue;
  const stem = e.st.find((x) => x);
  if (!stem) continue;
  if (e.pos === "ADJ" && e.which === 2) e.lemma = stem + ({ 2: "a", 3: "es", 6: "os", 8: "on" }[e.vari] ?? "e");
  else if (e.pos === "ADJ") e.lemma = `${stem}or`;
  else if (e.pos === "N") e.lemma = stem === "Ad" ? "Adam" : e.parts;
  else e.lemma = stem;
  e.parts = "";
}
// Common words that the source leaves to other code or spells differently.
const EXTRA = [
  ["necesse", "indecl.", "ADJ", "necessary; inevitable (necesse est: it is necessary)", "necesse"],
  ["quot", "indecl.", "ADJ", "how many; as many as", "quot"],
  ["totidem", "indecl.", "ADJ", "just as many", "totidem"],
  ["huiusmodi", "", "ADV", "of this kind (huius + modi)", "huiusmodi huiuscemodi huiusce"],
  ["eiusmodi", "", "ADV", "of that kind (eius + modi)", "eiusmodi eiuscemodi"],
  ["res publica", "rei publicae", "N", "state, republic, commonwealth", "respublica reipublicae rempublicam republica"],
  ["unusquisque", "unumquidque", "PRON", "each one, every single one", "unusquisque unaquaeque unumquodque unumquidque uniuscuiusque unicuique unumquemque unamquamque unoquoque unaquaque"],
  ["semetipse", "", "PRON", "himself, herself, itself (emphatic)", "semet semetipsum semetipso semetipsos semetipsis semetipsam"],
  ["quinetiam", "", "ADV", "moreover, indeed", "quinetiam"],
  ["proculdubio", "", "ADV", "without doubt", "proculdubio"],
  ["videlicet", "", "ADV", "namely, that is to say", "uiz"],
  ["Troia", "Troiae", "N", "Troy", "troia troiae troiam"],
  ["Iordanis", "Iordanis", "N", "the river Jordan", "iordanis iordanem iordane iordani"],
];
for (const [lemma, parts, pos, gloss, forms] of EXTRA) {
  entries.push({ lemma, parts, pos, which: 0, vari: 0, gender: "", kind: "UNIQUE", freq: "A", st: [null], gloss });
  for (const f of forms.split(" ")) uniques.push([fold(f), entries.length - 1]);
}

const pack = () => entries
  .map((e) =>
    [e.lemma, e.parts, e.pos, e.which, e.vari, e.gender, e.kind, e.freq,
      e.st.map((s) => s ?? "-").join(","), e.gloss]
      .map((x) => String(x).replace(/[\t\n]/g, " ")).join("\t"))
  .join("\n");
/** Declension class of a noun from its genitive, or null when it is irregular. */
function declension(lemma, genitive) {
  const l = lemma.replace(/ .*/, ""), g = fold(genitive).replace(/[^a-z]/g, ""), f = fold(l);
  if (/us$/.test(f) && /i$/.test(g)) return { which: 2, vari: /ius$/.test(f) ? 5 : 1, gender: "M", st: [l.slice(0, -2), l.slice(0, -2)] };
  if (/um$/.test(f) && /i$/.test(g)) return { which: 2, vari: 2, gender: "N", st: [l.slice(0, -2), l.slice(0, -2)] };
  if (/(a|as|es)$/.test(f) && /ae$/.test(g)) { const st = l.replace(/(a|as|es)$/, ""); return { which: 1, vari: 1, gender: "C", st: [st, st] }; }
  if (/is$/.test(g) && g.length > 4) return { which: 3, vari: 1, gender: "C", st: [l, genitive.trim().slice(0, -2)] };
  return null;
}
const extraFile = new URL("extra-words.tsv", import.meta.url);
if (existsSync(extraFile)) {
  const known = new Map(), added = [];
  entries.forEach((e, i) => { const k = `${fold(e.lemma)}|${e.pos}`; if (!known.has(k)) known.set(k, i); });
  for (const line of readFileSync(extraFile, "utf8").split("\n").slice(1)) {
    const [lemma, parts, pos, gloss, , forms] = line.split("\t");
    if (!forms) continue;
    const key = `${fold(lemma)}|${pos}`;
    // A form of a word that is here already belongs to that word.
    if (!known.has(key)) {
      known.set(key, entries.length);
      const d = pos === "N" ? declension(lemma, parts) : null;
      entries.push({ lemma, parts, pos, which: 0, vari: 0, gender: "", kind: d ? "N" : "UNIQUE", freq: "C", st: [null], ...d, gloss });
    }
    for (const f of new Set([lemma.includes(" ") ? "" : fold(lemma), ...forms.split(" ").map(fold)])) if (f) added.push([f, known.get(key)]);
  }
  // Only what the endings do not explain needs to be listed by itself.
  const plain = createAnalyzer(unpackDictionary(pack(), { inflections, uniques }));
  for (const [f, id] of added) if (!plain.analyze(f).groups.some((g) => plain.entries.indexOf(g.entry) === id)) uniques.push([f, id]);
}

const out = new URL("../dist/data/", import.meta.url);
mkdirSync(out, { recursive: true });
writeFileSync(new URL("dictionary.txt", out), pack() + "\n");
writeFileSync(new URL("grammar.json", out), JSON.stringify({ inflections, uniques }));
console.log(`${entries.length} entries, ${inflections.length} endings, ${uniques.length} unique forms`);
