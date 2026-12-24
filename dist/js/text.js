// Cutting texts into sentences and pages.
const ABBREVIATION = /(^|[\s(\[])([A-Z]|[A-Z][a-z]|Sex|Ser|Kal|Non|Id|cap|lib|prop|def|fig|coroll|schol|cf|vid|viz|etc|p|v|c|a|d|r)\.$/;
/** Split prose or verse into sentences, keeping line breaks inside them. */
export function sentences(paragraph) {
  const out = [];
  let start = 0;
  for (const m of paragraph.matchAll(/[.!?]+[”’"»)\]]*(?=\s)/gu)) {
    const end = m.index + m[0].length;
    // "M. Messala", also inside brackets: "[et P.] M. Pisone".
    if (/^\.[)\]]*$/.test(m[0]) && ABBREVIATION.test(paragraph.slice(Math.max(start, m.index - 12), m.index + 1))) continue;
    out.push(paragraph.slice(start, end).trim());
    start = end;
  }
  const rest = paragraph.slice(start).trim();
  if (rest) out.push(rest);
  return out.filter((s) => /\p{L}/u.test(s));
}
const count = (s) => s.split(/\s+/).length;
/** Pages of about `size` words. A page is a list of paragraphs. */
export function pages(paragraphs, size = 350) {
  const out = [[]];
  let n = 0;
  const add = (p) => {
    const w = count(p);
    if (n && n + w > size * 1.15) { out.push([]); n = 0; }
    out.at(-1).push(p);
    n += w;
  };
  for (const p of paragraphs) {
    if (count(p) <= size) { add(p); continue; }
    let part = "";
    for (const unit of p.includes("\n") ? p.split("\n") : sentences(p)) {
      if (part && count(part) + count(unit) > size) { add(part); part = ""; }
      part += (part ? (p.includes("\n") ? "\n" : " ") : "") + unit;
    }
    if (part) add(part);
  }
  // A heading never stays alone at the foot of a page.
  for (let i = 0; i < out.length - 1; i++)
    if (out[i].length > 1 && out[i].at(-1).startsWith("# ")) out[i + 1].unshift(out[i].pop());
  return out.filter((p) => p.length);
}
/** The sentences of a page's paragraph, without its verse number. */
export const numbered = /^\[(\d+[a-z]?)\]\s*/;
export const bodySentences = (paragraph) => (paragraph.startsWith("# ") ? [] : sentences(paragraph.replace(numbered, "")));
/** A short name for a sentence, by its letters alone. */
export function sentenceId(text) {
  let a = 2166136261, b = 5381;
  for (const c of text.toLowerCase().normalize("NFD")) {
    if (!/\p{L}/u.test(c)) continue;
    const n = c.codePointAt(0);
    a = Math.imul(a ^ n, 16777619);
    b = (Math.imul(b, 33) + n) | 0;
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
