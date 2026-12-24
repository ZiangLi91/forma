// Adds the complete first edition of Newton's Principia (1687) to the library
// from Project Gutenberg's transcription. Run after build-texts.mjs.
// Usage: node tools/build-principia.mjs <pg28233-images.html>
import { readFileSync, writeFileSync } from "node:fs";

const page = readFileSync(process.argv[2], "utf8");
let body = page.slice(page.indexOf("<h2>PRÆFATIO"), page.indexOf("*** END OF THE PROJECT GUTENBERG"));
body = body.replace(/<!--[\s\S]*?-->/g, "").replace(/<span class="pagenum">[\s\S]*?<\/span>/g, "")
  .replace(/<table[\s\S]*?<\/table>/g, "<p>[Tabula]</p>").replace(/<div class="contents"[\s\S]*?<\/div>/g, "")
  .replace(/<sup[^>]*>([\s\S]*?)<\/sup>/g, (_, x) => `^${x}`).replace(/<sub[^>]*>([\s\S]*?)<\/sub>/g, "$1");
const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " " };
const plain = (x) => x.replace(/<br[^>]*>/g, " ").replace(/<[^>]+>/g, "")
  .replace(/&(?:#(\d+)|(\w+));/g, (m, n, name) => (n ? String.fromCodePoint(+n) : NAMED[name] ?? m))
  .replace(/\b(\p{L}+)q;/gu, "$1que").replace(/\s+/g, " ").replace(/ ([,.:;?])/g, "$1").trim();
const PARTS = [
  ["Praefatio", "<h2>PRÆFATIO"], ["Definitiones", "<h3>Definitiones."], ["Axiomata sive leges motus", "<h2>AXIOMATA"],
  ["Liber I: De motu corporum", "<h3>Liber PRIMUS"], ["Liber II: De motu corporum", "<h3>Liber SECUNDUS"], ["Liber III: De mundi systemate", "<h3>LIBER TERTIUS"],
];
const at = PARTS.map(([name, mark]) => {
  const i = body.indexOf(mark);
  if (i < 0) throw new Error(`Not found: ${name}`);
  return i;
});
const data = new URL("../dist/data/", import.meta.url);
const library = JSON.parse(readFileSync(new URL("library.json", data), "utf8")).filter((w) => w.id !== "principia");
const work = {
  id: "principia", author: ["Isaacus Newtonus", "牛顿", "Isaac Newton"],
  title: ["Philosophiae naturalis principia mathematica", "自然哲学的数学原理（1687 年第一版，全本）", "Principia (first edition, complete)"],
  year: "1687", era: "modern", level: 3, verse: false, parts: [],
};
PARTS.forEach(([name], i) => {
  const paras = [];
  for (const [, tag, text] of body.slice(at[i], at[i + 1]).matchAll(/<(h[1-4]|p)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
    const t = plain(text);
    if (!/\p{L}{2}/u.test(t)) continue;
    if (tag === "p") paras.push(t);
    else if (paras.length && paras.at(-1).startsWith("# ")) paras[paras.length - 1] += ` ${t}`;
    else paras.push(`# ${t}`);
  }
  // The title of the next book stands before its number.
  while (paras.at(-1).startsWith("# ")) paras.pop();
  if (paras[0].startsWith("# ") && !/ (Lex|SECT|Prop|Lemma|Def)/i.test(paras[0])) paras.shift();
  const file = `principia-${i + 1}`;
  writeFileSync(new URL(`texts/${file}.json`, data), JSON.stringify(paras));
  work.parts.push({ file, name, words: paras.join(" ").match(/\p{L}+/gu).length });
});
const next = library.findIndex((w) => w.id === "newton") + 1;
library.splice(next, 0, work);
writeFileSync(new URL("library.json", data), JSON.stringify(library));
console.log(work.parts.map((p) => `${p.name}: ${p.words}`).join("\n"));
