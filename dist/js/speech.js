// Reads Latin aloud without the device's own voices. Common words and the
// guided sentences are recordings; anything else is spoken by an engine that
// runs in the browser and is downloaded once.
import { phonemes, breaths, soundKey } from "./pronounce.js";
import { setLengths, lengthsReady, textWithLengths } from "./lengths.js";

const data = new URL("../data/", import.meta.url), voice = new URL("../voice/", import.meta.url);
const STORE = "voice-1", PARTS = ["kokoro-0.bin", "kokoro-1.bin", "kokoro-2.bin"];
export const ENGINE_MB = 105;
const get = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r;
};
let lengths = null;
export const openLengths = () => (lengths ??= get(new URL("lengths.txt", data)).then((r) => r.text()).then(setLengths).catch((e) => { lengths = null; throw e; }));

// Recordings: audio/<style>.txt lists key, pack and size in order.
const indexes = {}, packs = new Map();
function openIndex(style) {
  return (indexes[style] ??= get(new URL(`audio/${style}.txt`, data)).then((r) => r.text()).then((text) => {
    const map = new Map(), at = {};
    for (const line of text.split("\n")) {
      const [key, pack, size] = line.split(" ");
      if (!size) continue;
      const from = at[pack] ?? 0;
      at[pack] = from + Number(size);
      map.set(key, [pack, from, at[pack]]);
    }
    return map;
  }).catch((e) => { delete indexes[style]; throw e; }));
}
async function recording(sound, style) {
  const hit = (await openIndex(style)).get(soundKey(sound));
  if (!hit) return null;
  const [pack, from, to] = hit;
  if (!packs.has(pack)) packs.set(pack, get(new URL(`audio/${pack}.mp3`, data)).then((r) => r.arrayBuffer()).catch((e) => { packs.delete(pack); throw e; }));
  return new Blob([(await packs.get(pack)).slice(from, to)], { type: "audio/mpeg" });
}

// The engine.
let worker = null, starting = null, next = 0;
const waiting = new Map();
const ask = (message) => new Promise((ok, no) => {
  waiting.set(++next, [ok, no]);
  worker.postMessage({ ...message, id: next });
});
const cacheOf = async () => { try { return await caches.open(STORE); } catch { return null; } };
export async function engineSaved() {
  if (worker && starting) return true;
  const cache = await cacheOf();
  if (!cache) return false;
  for (const name of PARTS) if (!(await cache.match(new URL(name, voice)))) return false;
  return true;
}
async function part(name, cache, count) {
  const url = new URL(name, voice), hit = await cache?.match(url);
  if (hit) {
    const blob = await hit.blob();
    count(blob.size);
    return blob;
  }
  const r = await get(url), chunks = [], reader = r.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    count(value.length);
  }
  const blob = new Blob(chunks);
  try { await cache?.put(url, new Response(blob)); } catch { /* no room: it stays for this visit */ }
  return blob;
}
/** Download (once) and start the engine. progress gets a share from 0 to 1. */
export function startEngine(progress = () => {}) {
  return (starting ??= (async () => {
    const cache = await cacheOf();
    let got = 0;
    const count = (n) => progress(Math.min((got += n) / 92361271, 1));
    const parts = [];
    for (const name of PARTS) parts.push(await part(name, cache, count));
    worker = new Worker(new URL("voice-worker.js", import.meta.url), { type: "module" });
    worker.onmessage = ({ data: m }) => {
      const [ok, no] = waiting.get(m.id) ?? [];
      waiting.delete(m.id);
      if (m.error) no?.(new Error(m.error)); else ok?.(m.audio);
    };
    worker.onerror = (e) => {
      for (const [, no] of waiting.values()) no(new Error(e.message || "worker"));
      waiting.clear();
    };
    await ask({ parts });
  })().catch((e) => { worker?.terminate(); worker = starting = null; throw e; }));
}
/** Samples to a WAV file, without the silence at both ends. */
function wav(a) {
  const loud = (x) => Math.abs(x) > 0.012;
  const from = Math.max(0, a.findIndex(loud) - 1200), to = Math.min(a.length, a.findLastIndex(loud) + 2900);
  a = a.subarray(from, to);
  let peak = 0.001;
  for (const x of a) peak = Math.max(peak, Math.abs(x));
  const v = new DataView(new ArrayBuffer(44 + a.length * 2));
  const word = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  word(0, "RIFF"); v.setUint32(4, 36 + a.length * 2, true); word(8, "WAVEfmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 24000, true);
  v.setUint32(28, 48000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); word(36, "data"); v.setUint32(40, a.length * 2, true);
  a.forEach((x, i) => v.setInt16(44 + i * 2, (x / peak) * 27800 * Math.min(1, i / 240, (a.length - i) / 240), true));
  return new Blob([v], { type: "audio/wav" });
}
const made = new Map();
async function synthesize(sound) {
  if (!made.has(sound)) {
    made.set(sound, ask({ sound }).then(wav).catch((e) => { made.delete(sound); throw e; }));
    if (made.size > 60) made.delete(made.keys().next().value);
  }
  return made.get(sound);
}

// One player for the whole site: phones let it speak after the first tap.
const player = globalThis.Audio ? new Audio() : null;
const SILENCE = "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAwF0AAIC7AAACABAAZGF0YQIAAAAAAA==";
let turn = 0, unlocked = false, address = "", finish = null;
export function stop() {
  turn++;
  player?.pause();
  finish?.();
}
function play(blob, rate) {
  return new Promise((ok, no) => {
    if (address) URL.revokeObjectURL(address);
    finish = ok;
    player.onended = ok;
    player.onerror = () => no(new Error("playback"));
    player.src = address = URL.createObjectURL(blob);
    player.preservesPitch = true;
    player.playbackRate = player.defaultPlaybackRate = rate;
    player.play().catch((e) => (e.name === "AbortError" ? ok() : no(e)));
  });
}
/**
 * Speak a word or a sentence. Call it from a tap.
 * consent() is asked before the engine is downloaded for the first time.
 * Returns "ok", "stopped", "declined".
 */
export async function speak(text, { style = "classical", rate = 1, consent = async () => true, progress, onready = () => {} } = {}) {
  stop();
  const mine = turn;
  if (!unlocked) {
    player.src = SILENCE;
    player.play().then(() => { unlocked = true; }).catch(() => {});
  }
  if (!lengthsReady()) await openLengths();
  const sound = phonemes(textWithLengths(text), style);
  if (!sound) return "ok";
  const ready = await recording(sound, style).catch(() => null);
  if (mine !== turn) return "stopped";
  if (ready) { onready(); await play(ready, rate); return "ok"; }
  if (!(await engineSaved()) && !(await consent())) return "declined";
  await startEngine(progress);
  onready();
  let coming = null;
  const pieces = breaths(sound);
  for (let i = 0; i < pieces.length; i++) {
    if (mine !== turn) return "stopped";
    const now = coming ?? synthesize(pieces[i]);
    // Prepare the next piece while this one is heard.
    coming = pieces[i + 1] ? now.then(() => synthesize(pieces[i + 1])) : null;
    coming?.catch(() => {});
    const blob = await now;
    if (mine !== turn) return "stopped";
    await play(blob, rate);
  }
  return "ok";
}
