// Pronunciation: IPA from spelling with vowel lengths, and speech through the
// browser's own voices.
const MACRON = "\u0304";
const plain = (s) => s.normalize("NFD").replace(/\u0304/g, "").normalize("NFC");
const isVowel = (c) => /^[aeiouy]/.test(c);

/** Break a word into sounds: { s: letters, long, vowel }. */
function sounds(word) {
  const raw = word.toLowerCase().replace(/æ/g, "ae").replace(/œ/g, "oe")
    .normalize("NFD").replace(/[^a-z\u0304\u0308]/g, "");
  const out = [];
  // After a prefix, i before a vowel is a consonant: coniungō, abiectus.
  const joint = raw.match(/^(ab|ad|con|in|ob|sub|dis|trans|tra\u0304ns)(?=i\u0304?[aeou])(?!i\u0304)/)?.[0].length ?? -1;
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (c === MACRON || c === "\u0308") continue;
    const long = raw[i + 1] === MACRON;
    const split = raw[i + 2] === "\u0308";
    const next = raw[i + 1], after = raw[i + 2];
    if (!long && !split && after !== MACRON && /^(ae|oe|au)$/.test(c + next)) {
      out.push({ s: c + next, vowel: true, long: true });
      i++;
    } else if (!long && c === "e" && next === "u" && after !== MACRON && /^(eu|heu|seu|ceu|neu|euro|eur)/.test(raw.slice(Math.max(0, i - 1)))) {
      out.push({ s: "eu", vowel: true, long: true });
      i++;
    } else if (c === "u" && next === "i" && /^(hu|cu)ic?$/.test(raw)) {
      out.push({ s: "ui", vowel: true, long: true });
      i++;
    } else if (c === "i" && i === joint) {
      out.push({ s: "j" });
    } else if (c === "q" && next === "u") {
      out.push({ s: "qu" });
      i++;
    } else if (c === "g" && raw[i - 1] === "n" && next === "u" && isVowel(after ?? "")) {
      out.push({ s: "gu" });
      i++;
    } else if (/^(ch|ph|th|rh)$/.test(c + next)) {
      out.push({ s: c + next });
      i++;
    } else if (c === "i" && isVowel(next ?? "") && !long && (out.length === 0 || (out.at(-1).vowel && !["ae", "au"].includes(out.at(-1).s)))) {
      // i between vowels or at the start is a consonant: iam, eius.
      out.push({ s: "j", double: out.length > 0 });
    } else if (c === "j") out.push({ s: "j", double: out.at(-1)?.vowel });
    else if (isVowel(c)) out.push({ s: c, vowel: true, long });
    else out.push({ s: c });
  }
  return out;
}

const STOPS = /^(p|b|t|d|c|g|ph|th|ch|f)$/;
/** Group sounds into syllables. */
export function syllabify(word) {
  const list = sounds(word), syl = [];
  let onset = [];
  for (let i = 0; i < list.length; i++) {
    const x = list[i];
    if (!x.vowel) { onset.push(x); continue; }
    if (syl.length) {
      // One consonant goes with the next vowel; stop + liquid stays together.
      const n = onset.length;
      const keep = n >= 2 && STOPS.test(onset[n - 2].s) && /^[lr]$/.test(onset[n - 1].s) ? 2 : Math.min(n, 1);
      syl.at(-1).push(...onset.slice(0, n - keep));
      onset = onset.slice(n - keep);
    }
    syl.push([...onset, x]);
    onset = [];
  }
  if (syl.length) syl.at(-1).push(...onset);
  else if (onset.length) syl.push(onset);
  return syl;
}
function heavy(syl, next) {
  const v = syl.findIndex((x) => x.vowel);
  return syl[v]?.long || v < syl.length - 1 || syl.at(-1).s === "x" || ["x", "z"].includes(next?.[0].s) || !!next?.[0].double;
}
export function stressIndex(syl) {
  if (syl.length < 3) return 0;
  const p = syl.length - 2;
  return heavy(syl[p], syl[p + 1]) ? p : p - 1;
}

const CLASSICAL = { a: "a", e: "ɛ", i: "ɪ", o: "ɔ", u: "ʊ", y: "ʏ", ae: "ae̯", oe: "oe̯", au: "au̯", eu: "eu̯", ui: "ui̯", c: "k", k: "k", g: "ɡ", qu: "kʷ", gu: "ɡʷ", x: "ks", z: "z", j: "j", v: "w", r: "r", ch: "kʰ", ph: "pʰ", th: "tʰ", rh: "r", h: "h" };
const CLASSICAL_LONG = { a: "aː", e: "eː", i: "iː", o: "oː", u: "uː", y: "yː" };
const CHURCH = { a: "a", e: "ɛ", i: "i", o: "ɔ", u: "u", y: "i", ae: "ɛ", oe: "ɛ", au: "au̯", eu: "eu̯", ui: "ui̯", c: "k", k: "k", g: "ɡ", qu: "kw", gu: "ɡw", x: "ks", z: "dz", j: "j", v: "v", r: "r", ch: "k", ph: "f", th: "t", rh: "r", h: "" };

/** IPA for one word. style: "classical" or "church". */
export function ipa(word, style = "classical") {
  const syl = syllabify(word);
  if (!syl.length) return "";
  const stress = stressIndex(syl);
  const flat = syl.flat();
  const soft = (x) => x && /^(e|i|y|ae|oe)$/.test(x.s);
  let k = 0;
  return "[" + syl.map((s, i) => {
    let t = "";
    for (const x of s) {
      const next = flat[k + 1], prev = flat[k - 1];
      k++;
      if (style === "classical") {
        if (x.vowel && x.long && CLASSICAL_LONG[x.s]) t += CLASSICAL_LONG[x.s];
        else if (x.s === "n" && next && /^(c|g|k|qu|gu|x|ch)$/.test(next.s)) t += "ŋ";
        else if (x.s === "g" && next?.s === "n") t += "ŋ";
        else if (x.s === "b" && next && /^[st]$/.test(next.s)) t += "p";
        else t += CLASSICAL[x.s] ?? x.s;
      } else {
        if (x.s === "s" && next?.s === "c" && soft(flat[k + 1])) t += "";
        else if (x.s === "c" && prev?.s === "s" && soft(next)) t += "ʃ";
        else if (x.s === "c" && soft(next)) t += "tʃ";
        else if (x.s === "g" && soft(next)) t += "dʒ";
        else if (x.s === "g" && next?.s === "n") t += "ɲ";
        else if (x.s === "n" && prev?.s === "g") t += "";
        else if (x.s === "t" && next?.s === "i" && flat[k + 1]?.vowel && !/^[stx]$/.test(prev?.s ?? "")) t += "ts";
        else t += CHURCH[x.s] ?? x.s;
      }
    }
    return (i === stress && syl.length > 1 ? "ˈ" : i ? "." : "") + t;
  }).join("") + "]";
}
/** Syllables for display: pu·el·la. The spelling is kept as it is given. */
export function syllables(word) {
  const chars = [...word.normalize("NFC")];
  let at = 0;
  return syllabify(word).map((s) => {
    const n = s.reduce((sum, x) => sum + (x.s.length || 1), 0);
    const part = chars.slice(at, at + n).join("");
    at += n;
    return part;
  });
}

/** Respell for an Italian voice so that it produces the chosen sounds. */
export function respell(text, style) {
  // Diphthongs are marked before the lengths go: poēta has none.
  let t = text.normalize("NFC").toLowerCase().replace(/ae|æ/g, "æ").replace(/oe|œ/g, "œ");
  t = plain(t).replace(/j/g, "i");
  if (style === "church")
    return t.replace(/[æœ]/g, "e").replace(/y/g, "i").replace(/ph/g, "f").replace(/th/g, "t")
      .replace(/ch(?=[aou])/g, "c").replace(/(?<![stx])ti(?=[aeou])/g, "zi").replace(/x/g, "cs").replace(/\bh/g, "");
  return t.replace(/æ/g, "ai").replace(/œ/g, "oi").replace(/y/g, "i").replace(/ph/g, "p").replace(/th/g, "t")
    .replace(/ch/g, "c").replace(/v(?=[aeiou])/g, "u").replace(/gn/g, "ngn").replace(/sc(?=[ei])/g, "sch")
    .replace(/c(?=[ei])/g, "ch").replace(/g(?=[ei])/g, "gh").replace(/x/g, "cs").replace(/\bh/g, "");
}

let voices = [];
const synth = globalThis.speechSynthesis;
const load = () => { voices = synth?.getVoices?.() ?? []; };
load();
synth?.addEventListener?.("voiceschanged", load);
/** The best voice on this device: Latin, then Italian, then Spanish. */
export function pickVoice() {
  if (!voices.length) load();
  const by = (re) => voices.find((v) => re.test(v.lang) && v.localService) ?? voices.find((v) => re.test(v.lang));
  return by(/^la\b/i) ?? by(/^it\b/i) ?? by(/^es\b/i) ?? null;
}
/** Speak Latin. Returns "ok", "novoice" (no close voice) or "unsupported". */
export function speak(text, { style = "classical", rate = 0.8 } = {}) {
  if (!synth || !globalThis.SpeechSynthesisUtterance) return "unsupported";
  const voice = pickVoice();
  synth.cancel();
  const u = new SpeechSynthesisUtterance(respell(text, style));
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? "it-IT";
  u.rate = rate;
  synth.speak(u);
  return voice ? "ok" : "novoice";
}
