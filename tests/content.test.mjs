import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { QUESTIONS, QUESTION_MAP, present, explain, solution, grade } from "../dist/js/exercises.js";
import { READINGS } from "../dist/js/readings.js";
import { createAnalyzer, unpackDictionary, tokenize, etyChunk } from "../dist/js/analyze.js";
import { sentences, pages } from "../dist/js/text.js";
import { ipa, syllables } from "../dist/js/pronounce.js";
import { NOTES } from "../dist/js/notes.js";

const data = (f) => readFileSync(new URL(`../dist/data/${f}`, import.meta.url), "utf8");
const { analyze } = createAnalyzer(unpackDictionary(data("dictionary.txt"), JSON.parse(data("grammar.json"))));
const lemmas = (w) => analyze(w).groups.map((g) => g.entry.lemma);
const pair = (x) => Array.isArray(x) && x.length === 2 && x.every((s) => typeof s === "string" && s && !s.includes("undefined"));

test("every question can be shown, solved and explained in both languages", () => {
  assert.equal(QUESTION_MAP.size, QUESTIONS.length);
  for (const q of QUESTIONS) {
    const p = present(q);
    assert.ok(pair(p.meta) && pair(p.ask), q.id);
    assert.ok(pair(explain(q)), q.id);
    assert.ok(p.big || p.sentence, q.id);
    assert.ok(solution(q), q.id);
    assert.equal(grade(q, q.kind === "write" ? q.form : q.targets).correct, true, q.id);
    if (q.kind === "choice") {
      const values = q.options.map((o) => o.value);
      assert.equal(new Set(values).size, values.length, q.id);
      assert.ok(values.includes(q.targets[0]), q.id);
    }
  }
  for (const list of Object.values(NOTES)) assert.ok(list.every(pair));
});
test("verb and pronoun answers follow the textbook", () => {
  const right = (id, ...answers) => answers.forEach((a) => assert.equal(grade(QUESTION_MAP.get(id), a).correct, true, `${id} ${a}`));
  const wrong = (id, a) => assert.equal(grade(QUESTION_MAP.get(id), a).correct, false, `${id} ${a}`);
  right("v:amo:impf.ind.act:3pl", "amabant", "amābant");
  right("v:rego:fut.ind.act:1sg", "regam");
  wrong("v:rego:fut.ind.act:3sg", "regit");
  right("v:capio:pres.ind.act:3pl", "capiunt");
  right("v:amo:perf.ind.pass:3sg", "amatus est", "amata est", "amatum est");
  right("v:amo:perf.ind.act:3pl", "amaverunt", "amavere");
  right("v:sum:pres.subj.act:3sg", "sit");
  right("a:moneo:impf:3sg:pass", "monebatur");
  right("n:hic:gen.sg.f", "huius");
  right("n:qui:abl.pl.m", "quibus");
  right("n:is:nom.pl.m", "ei", "ii");
});
test("the analyser finds the headword of inflected forms", () => {
  for (const [form, lemma] of [["laudābuntur", "laudo"], ["virumque", "vir"], ["rēgibus", "rex"], ["tulerat", "fero"], ["mihi", "ego"], ["necesse", "necesse"], ["cælum", "caelum"], ["est", "sum"]])
    assert.equal(lemmas(form)[0], lemma, form);
  assert.deepEqual(lemmas("zzzz"), []);
});
test("nearly every word of the guided passages is in the dictionary", () => {
  const missing = new Set();
  let n = 0;
  for (const r of READINGS) for (const row of r.s) {
    assert.equal(row.length, 5, r.id);
    assert.ok(row.every((x) => typeof x === "string" && x), r.id);
    for (const t of tokenize(row[0])) if (t.word) { n++; if (!analyze(t.text).groups.length) missing.add(t.text); }
  }
  assert.ok(missing.size / n < 0.03, [...missing].join(" "));
});
test("the library lists exactly the text files that exist", () => {
  const library = JSON.parse(data("library.json"));
  const listed = library.flatMap((w) => w.parts.map((p) => `${p.file}.json`)).sort();
  assert.deepEqual(listed, readdirSync(new URL("../dist/data/texts/", import.meta.url)).sort());
  const ids = new Set(library.map((w) => w.id));
  for (const r of READINGS) if (r.work) assert.ok(ids.has(r.work), r.work);
});
test("sentences and pages keep every word", () => {
  assert.deepEqual(sentences("M. Tullius dixit. Quid ais? Nihil."), ["M. Tullius dixit.", "Quid ais?", "Nihil."]);
  const words = (list) => list.join(" ").split(/\s+/).filter(Boolean).join(" ");
  for (const f of ["vulgata-1", "caesar-bg-1", "vergil-aen-1", "spinoza-1"]) {
    const text = JSON.parse(data(`texts/${f}.json`)), cut = pages(text);
    assert.equal(words(cut.flat()), words(text), f);
    assert.ok(cut.every((p) => p.join(" ").split(/\s+/).length < 800), f);
  }
});
test("pronunciation", () => {
  assert.deepEqual(syllables("puella"), ["pu", "el", "la"]);
  assert.match(ipa("Caesar", "classical"), /^\[ˈkae/);
  assert.match(ipa("caelum", "church"), /tʃ/);
});
test("Chinese glosses and word origins belong to dictionary words", () => {
  const known = new Set(data("dictionary.txt").split("\n").map((l) => l.split("\t")).map((r) => `${r[0]}|${r[2]}`));
  const rows = data("zh.tsv").trim().split("\n").slice(1).map((l) => l.split("\t")).filter((r) => r[0]);
  assert.ok(rows.length > 2000);
  assert.deepEqual(rows.filter((r) => r.length !== 3 || !known.has(`${r[0]}|${r[1]}`) || !/[\u3400-\u9fff]/.test(r[2])), []);
  for (const f of readdirSync(new URL("../dist/data/ety/", import.meta.url)))
    for (const key of Object.keys(JSON.parse(data(`ety/${f}`)))) {
      assert.equal(`${etyChunk(key.split("|")[0])}.json`, f);
      assert.ok(known.has(key), key);
    }
});
