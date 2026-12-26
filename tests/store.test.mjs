import test from "node:test";
import assert from "node:assert/strict";
import { QUESTION_MAP, grade } from "../dist/js/exercises.js";

const KEY = "forma-latina-progress-v1", WORDS = "forma-latina-words-v1";
const box = new Map();
const mode = { read: true, write: true };
globalThis.localStorage = {
  getItem: (k) => { if (!mode.read) throw new Error("refused"); return box.get(k) ?? null; },
  setItem: (k, v) => { if (!mode.write || (mode.only && !k.startsWith(mode.only))) throw new Error("full"); box.set(k, String(v)); },
};
const event = (id, at = "2026-01-01T00:00:00.000Z") => ({ id, qid: "p:puella:nom-sg", answer: "puella", correct: true, assisted: false, at });
const file = (...ids) => JSON.stringify({ app: "forma-latina", version: 1, events: ids.map((i) => event(i)) });
const stored = () => JSON.parse(box.get(KEY)).events.map((e) => e.id);
let n = 0;
/** A fresh visit of the site. */
async function visit(text) {
  box.clear();
  Object.assign(mode, { read: true, write: true, only: null });
  if (text) box.set(KEY, text);
  return import(`../dist/js/store.js?${n++}`);
}
test("records that could not be read at first are not written over", async () => {
  const s = await visit(file("old"));
  mode.read = false;
  s.recordAttempt(event("a"));
  assert.equal(s.persistent, false);
  mode.read = true;
  s.recordAttempt(event("b"));
  assert.deepEqual(stored().sort(), ["a", "b", "old"]);
  assert.equal(s.persistent, true);
});
test("a full disk costs nothing once there is room again", async () => {
  const s = await visit(file("old"));
  mode.only = "forma-latina-settings";
  s.recordAttempt(event("a"));
  s.setting("rate", 1);
  assert.equal(s.persistent, false);
  assert.deepEqual(s.records().events.map((e) => e.id).sort(), ["a", "old"]);
  mode.only = null;
  s.recordAttempt(event("b"));
  assert.deepEqual(stored().sort(), ["a", "b", "old"]);
});
test("damaged records stay until a copy is safe", async () => {
  const s = await visit("{damaged");
  mode.only = KEY + "\u0000";
  s.recordAttempt(event("a"));
  assert.equal(box.get(KEY), "{damaged");
  mode.only = null;
  s.recordAttempt(event("b"));
  assert.deepEqual(stored().sort(), ["a", "b"]);
  assert.ok([...box].some(([k, v]) => k.includes("unreadable") && v === "{damaged"));
});
test("a damaged word list is kept aside, and erasing really erases", async () => {
  const s = await visit(file("old"));
  box.set(WORDS, "[oops");
  s.toggleWord({ lemma: "rex", pos: "N" });
  assert.equal(s.words().length, 1);
  assert.ok([...box].some(([k, v]) => k.startsWith(WORDS) && v === "[oops"));
  s.recordAttempt(event("a"));
  s.clearRecords();
  assert.deepEqual(s.records().events, []);
});
test("less common but correct forms are accepted", () => {
  const right = (id, a) => assert.ok(grade(QUESTION_MAP.get(id), a).correct, `${id} ${a}`);
  right("p:civis:acc-pl", "civis");
  right("r:civis:civis", ["nom-sg", "gen-sg"]);
  right("r:civis:civis", ["nom-sg", "gen-sg", "acc-pl"]);
  right("r:manus:manu", ["abl-sg"]);
  right("r:manus:manu", ["abl-sg", "dat-sg"]);
  const verb = [...QUESTION_MAP.values()].filter((q) => q.kind === "write" && q.topic === "verb");
  const of = (form) => verb.find((q) => q.form === form).id;
  right(of("amāvistī"), "amasti");
  right(of("amāvērunt"), "amarunt");
  right(of("amāverat"), "amarat");
  right(of("audīvistī"), "audisti");
  right(of("audīvit"), "audiit");
  right(of("amāris"), "amare");
  right(of("amātus est"), "est amatus");
  right(of("amātus est"), "amata est");
  assert.ok(!grade(QUESTION_MAP.get(of("amāvit")), "amat").correct);
});
