// Everything the site remembers, in this browser only.
import { readRecords, addAttempt } from "./exercises.js";
import { restorePracticeSession, emptyPracticeSession } from "./session.js";

const KEYS = { progress: "forma-latina-progress-v1", session: "forma-latina-session-v1", words: "forma-latina-words-v1", settings: "forma-latina-settings-v1" };
const memory = new Map();
/** False when the browser refuses storage: records then last for this visit. */
export let persistent = true;
function get(key) {
  try { return localStorage.getItem(key); } catch { persistent = false; return memory.get(key) ?? null; }
}
function set(key, value) {
  memory.set(key, value);
  try { localStorage.setItem(key, value); persistent = true; } catch { persistent = false; }
  return persistent;
}
const parse = (text) => { try { return JSON.parse(text); } catch { return null; } };

// ---- practice records. Storage is always read again before a change, so two
// open tabs cannot overwrite each other.
let cache = { text: null, value: { events: [], kept: [] } };
export function records() {
  const text = persistent ? get(KEYS.progress) : memory.get(KEYS.progress) ?? null;
  if (text === cache.text) return cache.value;
  let value = { events: [], kept: [] };
  if (text) {
    try { value = readRecords(parse(text)); } catch {
      // Unreadable as a whole: put the original aside instead of overwriting it.
      set(`${KEYS.progress}-unreadable-${Date.now()}`, text);
    }
  }
  cache = { text, value };
  return value;
}
function saveRecords({ events, kept }) {
  const text = JSON.stringify({ app: "forma-latina", version: 1, events, ...(kept.length ? { kept } : {}) });
  set(KEYS.progress, text);
  cache = { text, value: { events, kept } };
}
export function recordAttempt(attempt) {
  const now = records();
  const events = addAttempt(now.events, attempt);
  if (events !== now.events) saveRecords({ events, kept: now.kept });
  return events;
}
export const clearRecords = () => saveRecords({ events: [], kept: [] });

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
export function words() {
  const list = parse(get(KEYS.words));
  return Array.isArray(list) ? list.filter(goodWord).map(cleanWord) : [];
}
const saveWords = (list) => set(KEYS.words, JSON.stringify(list));
export function toggleWord(w) {
  const list = words(), key = wordKey(w), has = list.some((x) => wordKey(x) === key);
  saveWords(has ? list.filter((x) => wordKey(x) !== key) : [...list, cleanWord({ ...w, step: 0, due: 0 })]);
  return !has;
}
export function rateWord(key, known, now = Date.now()) {
  saveWords(words().map((w) => {
    if (wordKey(w) !== key) return w;
    const step = known ? Math.min(w.step + 1, STEPS.length - 1) : 0;
    return { ...w, step, due: known ? now + STEPS[step] * 864e5 : now + 6e5 };
  }));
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
  const data = parse(text), read = readRecords(data), now = records();
  const join = (a, b) => [...a, ...b.filter((e) => !a.some((x) => x.id && x.id === e.id))];
  const ids = new Set(now.events.map((e) => e.id));
  const added = read.events.filter((e) => !ids.has(e.id));
  saveRecords({ events: [...now.events, ...added].sort((a, b) => a.at.localeCompare(b.at)), kept: join(now.kept, read.kept) });
  const mine = words(), have = new Set(mine.map(wordKey));
  const extra = (Array.isArray(data.words) ? data.words : []).filter(goodWord).map(cleanWord).filter((w) => !have.has(wordKey(w)));
  saveWords([...mine, ...extra]);
  return { events: added.length, words: extra.length };
}
