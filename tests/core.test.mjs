import test from "node:test";
import assert from "node:assert/strict";
import {
  FORMS,
  QUESTIONS,
  QUESTION_MAP,
  normalize,
  grade,
  addAttempt,
  statistics,
  reviewState,
  chooseQuestion,
  readRecords,
} from "../dist/js/exercises.js";
const question = (id) => QUESTION_MAP.get(id);
const event = (id, qid, answer, assisted = false) => ({
  id,
  qid,
  answer,
  assisted,
  at: "2026-11-15T08:00:00.000Z",
});
const record = (events, id, qid, answer, assisted = false) =>
  addAttempt(events, event(id, qid, answer, assisted));
const paradigms = {
  puella: [
    "puella",
    "puellam",
    "puellae",
    "puellae",
    "puella",
    "puellae",
    "puellas",
    "puellarum",
    "puellis",
    "puellis",
  ],
  servus: [
    "servus",
    "servum",
    "servi",
    "servo",
    "servo",
    "servi",
    "servos",
    "servorum",
    "servis",
    "servis",
  ],
  rex: [
    "rex",
    "regem",
    "regis",
    "regi",
    "rege",
    "reges",
    "reges",
    "regum",
    "regibus",
    "regibus",
  ],
  manus: [
    "manus",
    "manum",
    "manus",
    "manui",
    "manu",
    "manus",
    "manus",
    "manuum",
    "manibus",
    "manibus",
  ],
  dies: [
    "dies",
    "diem",
    "diei",
    "diei",
    "die",
    "dies",
    "dies",
    "dierum",
    "diebus",
    "diebus",
  ],
};
test("the standard noun forms match independent textbook fixtures and grade correctly", () => {
  for (const [noun, forms] of Object.entries(paradigms)) {
    const actual = FORMS.filter((f) => f.noun === noun);
    assert.deepEqual(
      actual.map((f) => normalize(f.form)),
      forms,
    );
    actual.forEach((f, i) => {
      const q = question(`p:${noun}:${f.pair}`);
      assert.equal(grade(q, forms[i]).correct, true);
      assert.equal(grade(q, f.form).correct, true);
    });
  }
});
test("grading tolerates case, outer spaces and composed/decomposed macrons, but rejects real typos", () => {
  const q = question("p:puella:gen-pl");
  for (const value of [" PUELLARUM ", "puellārum", "puella\u0304rum"])
    assert.equal(grade(q, value).correct, true);
  for (const value of ["puellorum", "puellarum.", "puella rum", "puellárum"])
    assert.equal(grade(q, value).correct, false);
  assert.equal(grade(q, "   ").valid, false);
  assert.equal(grade(question("p:dies:gen-pl"), "dieorum").correct, false);
  assert.equal(grade(question("p:manus:gen-pl"), "manum").correct, false);
  assert.equal(grade(question("p:manus:dat-sg"), "manū").correct, true);
});
test("ambiguous forms require every valid pair and reject extras", () => {
  const puellae = question("r:puella:puellae");
  assert.deepEqual(
    new Set(puellae.targets),
    new Set(["gen-sg", "dat-sg", "nom-pl"]),
  );
  assert.equal(grade(puellae, ["gen-sg", "dat-sg", "nom-pl"]).correct, true);
  assert.equal(grade(puellae, ["dat-sg"]).correct, false);
  assert.equal(grade(puellae, [...puellae.targets, "abl-sg"]).correct, false);
  assert.equal(grade(puellae, []).valid, false);
  assert.deepEqual(
    new Set(question("r:manus:manus").targets),
    new Set(["nom-sg", "gen-sg", "nom-pl", "acc-pl"]),
  );
  assert.deepEqual(
    new Set(question("r:puella:puella").targets),
    new Set(["nom-sg", "abl-sg"]),
  );
  assert.deepEqual(
    new Set(question("r:dies:dies").targets),
    new Set(["nom-sg", "nom-pl", "acc-pl"]),
  );
  for (const q of QUESTIONS.filter((q) => q.kind === "pairs"))
    assert.equal(grade(q, [...q.targets].reverse()).correct, true);
});
test("blank and duplicate submissions do not create attempts", () => {
  let events = record([], "a", "p:puella:acc-sg", " ");
  assert.equal(events.length, 0);
  events = record(events, "a", "p:puella:acc-sg", "puellam");
  assert.equal(events.length, 1);
  events = record(events, "a", "p:puella:acc-sg", "wrong");
  assert.equal(events.length, 1);
  assert.equal(events[0].correct, true);
});
test("independent scoring, assisted answers and case/number/declension buckets are exact", () => {
  let events = [];
  events = record(events, "1", "p:puella:acc-sg", "puellam");
  events = record(events, "2", "p:dies:gen-pl", "dieorum");
  events = record(events, "3", "p:manus:gen-pl", "manuum", true);
  events = record(events, "4", "r:servus:servis", ["dat-pl", "abl-pl"]);
  const s = statistics(events);
  assert.equal(s.total, 3);
  assert.equal(s.correct, 2);
  assert.equal(s.assisted, 1);
  assert.equal(s.streak, 1);
  assert.equal(s.bestStreak, 1);
  assert.deepEqual(s.byCase.acc, { total: 1, correct: 1, assisted: 0 });
  assert.deepEqual(s.byCase.gen, { total: 1, correct: 0, assisted: 1 });
  assert.deepEqual(s.byCase.dat, { total: 1, correct: 1, assisted: 0 });
  assert.deepEqual(s.byCase.abl, { total: 1, correct: 1, assisted: 0 });
  assert.deepEqual(s.byNumber.pl, { total: 2, correct: 1, assisted: 1 });
  assert.deepEqual(s.byDecl[4], { total: 0, correct: 0, assisted: 1 });
});
test("recognition counts once per category even when several pairs share a case", () => {
  const q = question("r:manus:manus"),
    events = record([], "a", q.id, q.targets),
    s = statistics(events);
  assert.equal(s.total, 1);
  assert.equal(s.byCase.nom.total, 1);
  assert.equal(s.byNumber.sg.total, 1);
  assert.equal(s.byNumber.pl.total, 1);
  assert.equal(s.byDecl[4].total, 1);
});
test("review requires two consecutive independent correct answers and can reopen", () => {
  const id = "p:dies:gen-pl";
  let events = record([], "a", id, "dieorum");
  assert.equal(reviewState(events).find((x) => x.q.id === id).unresolved, true);
  events = record(events, "b", id, "dierum");
  events = record(events, "c", id, "dierum", true);
  assert.equal(reviewState(events).find((x) => x.q.id === id).recovery, 0);
  events = record(events, "d", id, "dierum");
  assert.equal(reviewState(events).find((x) => x.q.id === id).unresolved, true);
  events = record(events, "e", id, "dierum");
  assert.equal(reviewState(events).find((x) => x.q.id === id).unresolved, false);
  events = record(events, "f", id, "dieorum");
  assert.equal(reviewState(events).find((x) => x.q.id === id).unresolved, true);
});
test("mixed practice covers every written form of a declension before repeats", () => {
  let events = [], previous = null;
  const ids = new Set();
  for (let i = 0; i < 20; i++) {
    const q = chooseQuestion(events, { topic: "noun", scope: "d1", kind: "write", previous }, () => 0.29);
    assert.ok(q && !ids.has(q.id));
    ids.add(q.id);
    events = record(events, String(i), q.id, q.form);
    previous = q.id;
  }
  assert.equal(ids.size, 20);
});
test("mixed practice over everything visits every topic", () => {
  const seen = new Set();
  for (let turn = 0; turn < 10; turn++) seen.add(chooseQuestion([], { topic: "all", turn }).topic);
  assert.deepEqual([...seen].sort(), ["clause", "noun", "pronoun", "verb", "voice"]);
});
test("weak focus targets known weaknesses; review respects filters and empty state", () => {
  const id = "p:dies:gen-pl", events = record([], "x", id, "dieorum");
  for (let i = 0; i < 10; i++) assert.equal(chooseQuestion(events, { mode: "weak" }, () => i / 10).id, id);
  assert.equal(chooseQuestion([], { mode: "review", topic: "all" }), null);
  assert.equal(chooseQuestion(events, { mode: "review", scope: "d1" }), null);
  assert.equal(chooseQuestion(events, { mode: "review", kind: "choice" }), null);
  assert.equal(chooseQuestion(events, { mode: "review", topic: "all" }, () => 0).id, id);
});
const backup = (events) => JSON.parse(JSON.stringify({ app: "forma-latina", version: 1, events }));
test("backup round-trip preserves history and recalculates claimed correctness", () => {
  let events = record([], "a", "p:puella:acc-sg", "puellam");
  events = record(events, "b", "p:dies:gen-pl", "dieorum");
  const data = backup(events);
  assert.deepEqual(readRecords(data), { events, kept: [] });
  data.events[1].correct = true;
  assert.equal(readRecords(data).events[1].correct, false);
  assert.throws(() => readRecords({ ...data, app: "wrong" }));
  assert.throws(() => readRecords(null));
});
test("one bad record never costs the others, and is kept", () => {
  const [good] = record([], "a", "p:puella:acc-sg", "puellam");
  const bad = [{ ...good, id: "b", qid: "unknown" }, { ...good, id: "c", at: "invalid" }, { ...good, id: "d", answer: "" }, { ...good, id: "e", answer: [1] }];
  const read = readRecords(backup([...bad, good, good, null, 7]));
  assert.deepEqual(read.events, [good]);
  assert.deepEqual(read.kept, bad);
  // Kept records come back when a later version knows the question.
  assert.deepEqual(readRecords({ ...backup([]), kept: [good] }).events, [good]);
});
