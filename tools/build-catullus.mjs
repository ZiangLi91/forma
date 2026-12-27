// Adds the poems of Catullus to the library, in the edition of Elmer Truesdell
// Merrill (Boston: Ginn, 1893), from the Perseus Digital Library's transcription.
// Run after build-texts.mjs.
// Usage: node tools/build-catullus.mjs <phi0472.phi001.perseus-lat2.xml>
import { readFileSync, writeFileSync } from "node:fs";

// Slips of the transcription, put right from the printed book
// (https://archive.org/details/catulluseditedby00catuuoft):
// poem and line as Perseus numbers them, wrong, right.
const SLIPS = [
  ["45.17", "Arnor", "Amor"], ["55.10", "camerium", "Camerium"], ["55.21", "vi vis", "si vis"], ["61.16", "Manilo", "Manlio"],
  ["61.117", "quac", "quae"], ["62.27", "flammma", "flamma"], ["64.28", "pulcherrirma", "pulcherrima"], ["64.135", "immernor", "immemor"],
  ["64.163", "constemens", "consternens"], ["64.253", "arnore", "amore"], ["66.45", "inventus", "iuventus"], ["66.63", "temple", "templa"],
  ["84.1", "commode", "commoda"], ["98.1", "pose", "pote"], ["103.3", "deIectant", "delectant"], ["110.4", "facts", "facis"],
  ["3.16", "o miselle", "io miselle"], ["12.5", "invenusta est", "invenusta est."], ["17.20", "usquam", "usquam,"], ["63.11", "comitibus", "comitibus."],
  ["64.287", "naiasin", "Naiasin"], ["64.155", "undis.", "undis,"], ["64.211", "portum", "portum."], ["64.247", "luctu", "luctum"], ["64.362", "praeda", "praeda,"],
  ["68a.19", "prone", "prona"], ["84.6", "avia", "avia."], ["85.1", "requiris", "requiris."], ["87.2", "mea es", "mea es:"], ["99.13", "fores", "foret"],
  // An elided "es", written out so that both words can be looked up.
  ["23.27", "beatu's", "beatus es"],
];
// The headings that the poems carry in the manuscripts. Merrill prints numbers alone.
const TITLES = `1 ad Cornelium|2 fletus passeris Lesbiae|3 fletus passeris Lesbiae|4 de phasello|5 ad Lesbiam|6 ad Flavium|7 ad Lesbiam|8 ad se ipsum|9 ad Veranium|10 ad Varum|11 ad Furium et Aurelium|12 ad Matrucinum Asinium|13 ad Fabullum|14 ad Calvum poetam|15 ad Aurelium|16 ad Aurelium et Furium|21 ad Aurelium|22 ad Varum|23 ad Furium|24 ad Iuventium|25 ad Thallum|26 ad Furium|27 ad pincernam suum|28 ad Verannium et Fabullum|29 in Romulum cathamitum|30 ad Alphenum|31 ad Sirmium insulam|32 ad Ipsicillam|33 ad Vibennios|34 carmen Dianae|35 ad Caecilium iubet libello loqui|36 ad Lusi cacatam|37 ad contubernales et Egnatium|38 ad Cornificium|39 ad Egnatium|40 ad Ravidum|41 ad Ameanam|42 ad hendecasyllabos|43 ad Ameanam|44 ad fundum|45 ad Septimium|47 ad Porcium et Socrationem|48 ad Iuventium|49 ad Marcum Tullium Ciceronem|50 ad Lucinium|51 ad Lesbiam|52 in Novium|53 ad Gaium Licinium Calvum|54 de Octonis capite|55 ad Camerium|56 ad Catonem|57 ad Gaium Iulium Caesarem|58 ad Marcum Caelium Rufum|58b ad Camerium|59 in Rufum|61 epythalamius Iunie et Mallii|62 exametrum carmen nuptiale|63 de Berecinthia et Athi|64 Argonautia et epythalamium Thetidis et Pelei|65 ad Ortalum|67 de ianua moechae cuiusdam|68 ad Mallium|69 ad Rufum|72 ad Lesbiam|74 ad Gellium|75 ad Lesbiam|76 ad deos|77 ad Rufum|78 ad Gallum|79 ad Lesbium|80 ad Gellium|81 ad Iuventium|82 ad Quintium|83 ad Lesbiam|84 ad Arrium|86 ad Lesbiam|87 ad Lesbiam|88 ad Gellium|89 ad Gellium|90 ad Gellium|91 ad Gellium|92 ad Lesbia|93 ad Gaium Iulium Caesarem|94 ad Mentulam|95 ad Gaium Helvium Cinnam|96 ad Gaium Licinium Calvum|97 ad Aemilium|98 ad Victium|99 ad Iuventium|100 ad Marcum Caelium furum|101 ad inferias|102 ad Cornelium Nepotem|103 ad Silonem|105 ad Mentulam|107 ad Lesbiam|108 ad Cominium|109 ad Lesbiam|110 ad Aufilenam|111 ad Aufilenam|112 ad Nasonem|113 ad Gaium Helvium Cinnam|114 ad Mentulam|115 ad Mentulam|116 ad Gellium`;
const titles = new Map(TITLES.split("|").map((t) => [t.slice(0, t.indexOf(" ")), t.slice(t.indexOf(" ") + 1)]));
const roman = (id) => {
  let n = parseInt(id, 10), s = "";
  for (const [v, r] of [[100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]) while (n >= v) { s += r; n -= v; }
  return s + id.replace(/\d/g, "");
};

const LOST = "* * * * * * * *", MARK = { single: "'", double: '"' };
const xml = readFileSync(process.argv[2], "utf8").replace(/<!--[\s\S]*?-->/g, "");
const slips = new Map(SLIPS.map(([at, ...x]) => [at, x]));
/** The lines of a poem: { n, stanza, text }. Quotations that run over several lines are marked once. */
function read(id, body) {
  const lines = [];
  let stanza = 0, open = [];
  const close = (from) => open.splice(from).reverse().map((k) => MARK[k]).join("");
  for (const m of body.matchAll(/<lg\b|<l\b[^>]*? n="(\w+)"[^>]*>([\s\S]*?)<\/l>/g)) {
    if (!m[2]) { stanza++; continue; }
    const at = `${id}.${m[1]}`;
    let source = m[2].replace(/<(note|head)\b[\s\S]*?<\/\1>/g, "").replace(/<milestone[^>]*>/g, ""), text = "", depth = 0;
    const slip = slips.get(at);
    if (slip) {
      if (source.split(slip[0]).length !== 2) throw new Error(`Not found: ${at} ${slip[0]}`);
      source = source.replace(slip[0], slip[1]);
      slips.delete(at);
    }
    for (const [, tag, chunk] of source.matchAll(/(<[^>]+>)|([^<]+)/g)) {
      if (chunk) {
        // Words outside the quotation that the line before left open.
        if (chunk.trim() && open.length > depth) text ? (text += close(depth)) : (lines.at(-1).text += close(depth));
        text += chunk;
      } else if (tag.startsWith("<gap")) text += text.trim() ? "..." : LOST;
      else if (tag === "</q>") depth--;
      else if (tag.startsWith("<q")) {
        const kind = /double/.test(tag) ? "double" : "single";
        if (open.length > depth && !(/merge/.test(tag) && open[depth] === kind)) text ? (text += close(depth)) : (lines.at(-1).text += close(depth));
        if (open.length === depth) { text += (/[.!?]['"]$/.test(text) ? " " : "") + MARK[kind]; open.push(kind); }
        depth++;
      }
    }
    lines.push({ n: m[1], stanza, text: text.replace(/\s+/g, " ").trim() });
  }
  if (open.length) lines.at(-1).text += close(0);
  return lines;
}
const poems = new Map([...xml.matchAll(/<div type="textpart" subtype="poem"[^>]* n="(\w+)">([\s\S]*?)<\/div>/g)].map(([, id, body]) => [id, read(id, body)]));
if (slips.size) throw new Error(`Lines not found: ${[...slips.keys()]}`);
// Merrill's own order and numbers, where Perseus has moved or renamed lines.
const move = (from, first, last, to, after) => {
  const list = poems.get(from), i = list.findIndex((l) => l.n === first), j = list.findIndex((l) => l.n === last);
  const moved = list.splice(i, j - i + 1), all = [...poems];
  poems.clear();
  for (const [id, l] of all) { poems.set(id, l); if (id === after) poems.set(to, moved); }
};
move("55", "23", "32", "58b", "58");
move("78", "7a", "10", "78b", "78");
const NAMES = { "14a": "14b", 68: "68a", "68a": "68b" };

const paras = ["C. VALERIVS CATVLLVS"];
for (const [id, lines] of poems) {
  const name = NAMES[id] ?? id, title = titles.get(id);
  paras.push(`${roman(name)}.${title ? ` ${title}` : ""}`);
  // The hymn and the wedding songs are set stanza by stanza.
  const stanzas = ["34", "61", "62"].includes(id);
  let last = null;
  for (const { stanza, text } of lines) {
    if (last === null || (stanzas && stanza !== last)) paras.push(text);
    else paras[paras.length - 1] += `\n${text}`;
    last = stanza;
  }
}
const data = new URL("../dist/data/", import.meta.url);
const words = paras.join(" ").match(/\p{L}+/gu).length;
writeFileSync(new URL("texts/catullus-1.json", data), JSON.stringify(paras));
const library = JSON.parse(readFileSync(new URL("library.json", data), "utf8")).filter((w) => w.id !== "catullus");
library.splice(library.findIndex((w) => w.id === "lucretius"), 0, {
  id: "catullus", author: ["Gaius Valerius Catullus", "卡图卢斯", "Catullus"], title: ["Carmina", "歌集", "Poems"],
  year: "c. 55 BC", era: "classical", level: 2, verse: true, parts: [{ file: "catullus-1", name: "Carmina", words }],
});
writeFileSync(new URL("library.json", data), JSON.stringify(library));
console.log(`${poems.size} poems, ${words} words`);
