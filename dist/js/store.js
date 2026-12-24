// Everything the site remembers, in this browser only.
import { readRecords, addAttempt } from "./exercises.js";
import { restorePracticeSession, emptyPracticeSession } from "./session.js";

const KEYS = { progress: "forma-latina-progress-v1", session: "forma-latina-session-v1", words: "forma-latina-words-v1", settings: "forma-latina-settings-v1" };
const memory = new Map(), failed = new Set();
/** False while something could not be saved: it then lasts for this visit only. */
export let persistent = true;
const note = (key, ok) => { if (ok) failed.delete(key); else failed.add(key); persistent = !failed.size; return ok; };
/** The stored text, or undefined when the browser refuses to read. */
function read(key) {
  try { return localStorage.getItem(key); } catch { return undefined; }
}
function get(key) {
  const text = read(key);
  if (text === undefined) note(key, false);
  return failed.has(key) ? memory.get(key) ?? text ?? null : text;
}
function set(key, value) {
  memory.set(key, value);
  try { localStorage.setItem(key, value); return note(key, true); } catch { return note(key, false); }
}
const parse = (text) => { try { return JSON.parse(text); } catch { return null; } };
/** Put unreadable text aside before anything is written over it. */
const aside = new Set();
function setAside(key, text) {
  if (aside.has(text)) return true;
  try { localStorage.setItem(`${key}-unreadable-${Date.now()}`, text); } catch { return false; }
  aside.add(text);
  return true;
}

// ---- practice records. Storage is read again before every change, and what
// was answered during this visit is kept until it is seen there: a full disk,
// a refused read or a second tab must not cost a record.
const mine = new Map();
let cache = { text: undefined, size: -1, value: { events: [], kept: [] }, safe: true };
export function records() {
  const text = read(KEYS.progress);
  if (cache.safe && text === cache.text && mine.size === cache.size) return cache.value;
  let value = { events: [], kept: [] }, safe = text !== undefined;
  if (text) try { value = readRecords(parse(text)); } catch { safe = setAside(KEYS.progress, text); }
  if (!safe) note(KEYS.progress, false);
  const have = new Set(value.events.map((e) => e.id)), extra = [...mine.values()].filter((e) => !have.has(e.id));
  if (extra.length) value = { ...value, events: [...value.events, ...extra].sort((a, b) => a.at.localeCompare(b.at)) };
  cache = { text, size: mine.size, value, safe };
  return value;
}
function saveRecords({ events, kept }, erased) {
  if (!cache.safe && !erased) return false;
  const text = JSON.stringify({ app: "forma-latina", version: 1, events, ...(kept.length ? { kept } : {}), ...(erased ? { erased } : {}) });
  return set(KEYS.progress, text);
}
export function recordAttempt(attempt) {
  const now = records(), events = addAttempt(now.events, attempt);
  if (events === now.events) return events;
  mine.set(events.at(-1).id, events.at(-1));
  saveRecords({ events, kept: now.kept });
  return records().events;
}
export function clearRecords() {
  mine.clear();
  return saveRecords({ events: [], kept: [] }, Date.now());
}
// Another tab wrote at the same moment: add what it did not know about.
globalThis.addEventListener?.("storage", (e) => {
  if (e.key !== KEYS.progress || !mine.size) return;
  const data = parse(e.newValue ?? "null");
  if (!data || data.erased) { mine.clear(); return; }
  const ids = new Set((data.events ?? []).map((x) => x?.id));
  if ([...mine.keys()].some((id) => !ids.has(id))) saveRecords(records());
});

export const loadSession = () => restorePracticeSession(parse(get(KEYS.session)));
export const saveSession = (s) => set(KEYS.session, JSON.stringify(s));
export const clearSession = () => saveSession(emptyPracticeSession());

// ---- saved words, reviewed after 1, 3, 7, 16 and 35 days
const STEPS = [0, 1, 3, 7, 16, 35];
const goodWord = (w) => w && typeof w.lemma === "string" && w.lemma && w.lemma.length < 80 && typeof w.pos === "string" && w.pos.length < 10;
const cleanWord = (w) => ({
  lemma: w.lemma, pos: w.pos, orth: String(w.orth ?? w.lemma).slice(0, 80), gloss: String(w.gloss ?? "").slice(0, 300), zh: String(w.zh ?? "").slice(0, 100),
  step: Math.min(Math.max(Math.trunc(w.step) || 0, 0), STEPS.length - 1), due: Number.isFinite(w.due) ? w.due : 0,
});
export const wordKey = (w) => `${w.lemma}|${w.pos}`;
/** Changes that are not in storage yet: key → word, or null when removed. */
const pending = new Map();
let wordsSafe = true;
export function words() {
  const text = read(KEYS.words);
  let list = text ? parse(text) : [];
  wordsSafe = text !== undefined;
  if (!Array.isArray(list)) { wordsSafe = setAside(KEYS.words, text); list = []; }
  const all = new Map(list.filter(goodWord).map(cleanWord).map((w) => [wordKey(w), w]));
  for (const [key, w] of pending) if (w) all.set(key, w); else all.delete(key);
  return [...all.values()];
}
function changeWords(changes) {
  for (const [key, w] of changes) pending.set(key, w);
  const list = words();
  if (wordsSafe ? set(KEYS.words, JSON.stringify(list)) : note(KEYS.words, false)) { pending.clear(); return true; }
  return false;
}
export function toggleWord(w) {
  const key = wordKey(w), has = words().some((x) => wordKey(x) === key);
  changeWords([[key, has ? null : cleanWord({ ...w, step: 0, due: 0 })]]);
  return !has;
}
export function rateWord(key, known, now = Date.now()) {
  const w = words().find((x) => wordKey(x) === key);
  if (!w) return;
  const step = known ? Math.min(w.step + 1, STEPS.length - 1) : 0;
  changeWords([[key, { ...w, step, due: known ? now + STEPS[step] * 864e5 : now + 6e5 }]]);
}

// ---- settings
const DEFAULTS = { lang: "zh", pron: "classical", rate: 0.8, view: "word", last: "" };
export const settings = { ...DEFAULTS, ...parse(get(KEYS.settings)) };
if (!["zh", "en", "both"].includes(settings.lang)) settings.lang = "zh";
if (typeof settings.last !== "string" || !/^#read\/[\w/.-]+$/.test(settings.last)) settings.last = "";
export function setting(key, value) {
  settings[key] = value;
  set(KEYS.settings, JSON.stringify(settings));
}

// ---- backup
export function exportAll() {
  const { events, kept } = records();
  return JSON.stringify({ app: "forma-latina", version: 1, exportedAt: new Date().toISOString(), events, ...(kept.length ? { kept } : {}), words: words() }, null, 1);
}
/** Add a backup to what is here. Throws if the file is not a Forma backup. */
export function importAll(text) {
  const data = parse(text), incoming = readRecords(data), now = records();
  const join = (a, b) => [...a, ...b.filter((e) => !a.some((x) => x.id && x.id === e.id))];
  const ids = new Set(now.events.map((e) => e.id));
  const added = incoming.events.filter((e) => !ids.has(e.id));
  for (const e of added) mine.set(e.id, e);
  const saved = saveRecords({ events: records().events, kept: join(now.kept, incoming.kept) });
  const have = new Set(words().map(wordKey));
  const extra = (Array.isArray(data.words) ? data.words : []).filter(goodWord).map(cleanWord).filter((w) => !have.has(wordKey(w)));
  const savedWords = !extra.length || changeWords(extra.map((w) => [wordKey(w), w]));
  return { events: added.length, words: extra.length, saved: saved && savedWords };
}
