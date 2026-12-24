// Puts long marks on words that are printed without them.
import { fold } from "./analyze.js";

const table = new Map();
export const lengthsReady = () => table.size > 0;
export function setLengths(text) {
  for (const line of text.split("\n")) {
    const at = line.indexOf(" ");
    if (at > 0) table.set(line.slice(0, at), line.slice(at + 1).split("/")[0]);
  }
}
const ENCLITIC = /^(.{2,}?)(que|ne|ue)$/;
function marksFor(form) {
  if (table.has(form)) return table.get(form);
  const m = form.match(ENCLITIC);
  return m ? table.get(m[1]) ?? "" : "";
}
/** "cogitare" → "cōgitāre". A word that has marks already stays as it is. */
export function withLengths(word) {
  if (/\u0304/.test(word.normalize("NFD"))) return word;
  const marks = marksFor(fold(word).replace(/[^a-z]/g, ""));
  if (!marks) return word;
  let at = 0, out = "";
  for (const c of word.normalize("NFD")) {
    if (/[a-zA-Z]/.test(c)) out += c + (marks.includes((at++).toString(36)) ? "\u0304" : "");
    else {
      if (/[æœÆŒ]/.test(c)) at += 2;
      out += c;
    }
  }
  return out.normalize("NFC");
}
/** The same for running text; a text with any marks is taken as fully marked. */
export const textWithLengths = (text) =>
  /\u0304/.test(text.normalize("NFD")) ? text : text.replace(/[\p{L}\p{M}]+/gu, withLengths);
