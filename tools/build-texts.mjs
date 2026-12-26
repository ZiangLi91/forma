// Builds the full-text library (dist/data/texts/*.json and library.json) from
// the Latin Library corpus, and the Clementine Vulgate from open-bibles.
// Usage: node tools/build-texts.mjs <corpus folder> <lat-clementine.usfx.xml>
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const src = process.argv[2];
const vulgate = process.argv[3];
if (!src || !vulgate) throw new Error("Pass the corpus folder and the Vulgate file.");
const range = (a, b, f) => Array.from({ length: b - a + 1 }, (_, i) => f(a + i));
const books = (a, b, f) => range(a, b, (n) => [f(n), `Liber ${roman(n)}`]);
function roman(n) {
  let s = "";
  for (const [v, r] of [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]])
    while (n >= v) { s += r; n -= v; }
  return s;
}

// id, author (la | zh | en), title (la | zh | en), year, era, level 1-3, verse, parts
const WORKS = [
  ["caesar-bg", "Gaius Iulius Caesar|恺撒|Julius Caesar", "De bello Gallico|高卢战记|The Gallic War", "c. 50 BC", "classical", 1, 0, books(1, 8, (n) => `caesar/gall${n}.txt`)],
  ["caesar-bc", "Gaius Iulius Caesar|恺撒|Julius Caesar", "De bello civili|内战记|The Civil War", "c. 46 BC", "classical", 2, 0, books(1, 3, (n) => `caesar/bc${n}.txt`)],
  ["cicero-cat", "Marcus Tullius Cicero|西塞罗|Cicero", "In Catilinam|反喀提林演说|Against Catiline", "63 BC", "classical", 2, 0, range(1, 4, (n) => [`cicero/cat${n}.txt`, `Oratio ${roman(n)}`])],
  ["cicero-arch", "Marcus Tullius Cicero|西塞罗|Cicero", "Pro Archia|为阿尔基亚辩护|For Archias", "62 BC", "classical", 2, 0, [["cicero/arch.txt", "Pro Archia"]]],
  ["cicero-amic", "Marcus Tullius Cicero|西塞罗|Cicero", "Laelius de amicitia|论友谊|On Friendship", "44 BC", "classical", 2, 0, [["cicero/amic.txt", "De amicitia"]]],
  ["cicero-sen", "Marcus Tullius Cicero|西塞罗|Cicero", "Cato maior de senectute|论老年|On Old Age", "44 BC", "classical", 2, 0, [["cicero/senectute.txt", "De senectute"]]],
  ["cicero-off", "Marcus Tullius Cicero|西塞罗|Cicero", "De officiis|论义务|On Duties", "44 BC", "classical", 3, 0, books(1, 3, (n) => `cicero/off${n}.txt`)],
  ["cicero-tusc", "Marcus Tullius Cicero|西塞罗|Cicero", "Tusculanae disputationes|图斯库路姆论辩集|Tusculan Disputations", "45 BC", "classical", 3, 0, books(1, 5, (n) => `cicero/tusc${n}.txt`)],
  ["cicero-nd", "Marcus Tullius Cicero|西塞罗|Cicero", "De natura deorum|论神性|On the Nature of the Gods", "45 BC", "classical", 3, 0, books(1, 3, (n) => `cicero/nd${n}.txt`)],
  ["cicero-rep6", "Marcus Tullius Cicero|西塞罗|Cicero", "Somnium Scipionis|西庇阿之梦|The Dream of Scipio", "51 BC", "classical", 2, 0, [["cicero/repub6.txt", "De re publica VI"]]],
  ["nepos", "Cornelius Nepos|奈波斯|Cornelius Nepos", "Vitae|名将传|Lives of Eminent Commanders", "c. 35 BC", "classical", 1, 0, [["nepos/nepos.mil.txt", "Miltiades"], ["nepos/nepos.them.txt", "Themistocles"], ["nepos/nepos.aris.txt", "Aristides"], ["nepos/nepos.alc.txt", "Alcibiades"], ["nepos/nepos.epam.txt", "Epaminondas"], ["nepos/nepos.han.txt", "Hannibal"], ["nepos/nepos.cat.txt", "Cato"], ["nepos/nepos.att.txt", "Atticus"]]],
  ["sallust", "Gaius Sallustius Crispus|撒路斯提乌斯|Sallust", "Bellum Catilinae; Bellum Iugurthinum|喀提林阴谋、朱古达战争|Catiline’s War; The Jugurthine War", "c. 41 BC", "classical", 2, 0, [["sall.1.txt", "Bellum Catilinae"], ["sall.2.txt", "Bellum Iugurthinum"]]],
  ["livy", "Titus Livius|李维|Livy", "Ab urbe condita|罗马史（第 1、2、21、22 卷）|History of Rome (books 1, 2, 21, 22)", "c. 25 BC", "classical", 3, 0, [1, 2, 21, 22].map((n) => [`livy/liv.${n}.txt`, `Liber ${n > 9 ? "XX" + roman(n - 20) : roman(n)}`])],
  ["vergil-aen", "Publius Vergilius Maro|维吉尔|Virgil", "Aeneis|埃涅阿斯纪|The Aeneid", "19 BC", "classical", 3, 1, books(1, 12, (n) => `vergil/aen${n}.txt`)],
  ["vergil-ec", "Publius Vergilius Maro|维吉尔|Virgil", "Eclogae|牧歌|The Eclogues", "c. 38 BC", "classical", 3, 1, range(1, 10, (n) => [`vergil/ec${n}.txt`, `Ecloga ${roman(n)}`])],
  ["ovid-met", "Publius Ovidius Naso|奥维德|Ovid", "Metamorphoses|变形记|Metamorphoses", "AD 8", "classical", 3, 1, books(1, 15, (n) => `ovid/ovid.met${n}.txt`)],
  ["horace-carm", "Quintus Horatius Flaccus|贺拉斯|Horace", "Carmina|颂诗集|Odes", "23 BC", "classical", 3, 1, books(1, 4, (n) => `horace/carm${n}.txt`)],
  ["catullus", "Gaius Valerius Catullus|卡图卢斯|Catullus", "Carmina|歌集|Poems", "c. 55 BC", "classical", 2, 1, [["catullus.txt", "Carmina"]]],
  ["lucretius", "Titus Lucretius Carus|卢克莱修|Lucretius", "De rerum natura|物性论|On the Nature of Things", "c. 55 BC", "classical", 3, 1, books(1, 6, (n) => `lucretius/lucretius${n}.txt`)],
  ["phaedrus", "Phaedrus|费德鲁斯|Phaedrus", "Fabulae|寓言集|Fables", "c. AD 40", "imperial", 1, 1, books(1, 5, (n) => `phaedr${n}.txt`)],
  ["seneca-brev", "Lucius Annaeus Seneca|塞涅卡|Seneca", "De brevitate vitae|论生命之短暂|On the Shortness of Life", "c. AD 49", "imperial", 2, 0, [["sen/sen.brevita.txt", "De brevitate vitae"]]],
  ["seneca-ep", "Lucius Annaeus Seneca|塞涅卡|Seneca", "Epistulae morales|道德书简（第 1–9 卷）|Moral Letters (books 1–9)", "c. AD 65", "imperial", 2, 0, books(1, 9, (n) => `sen/seneca.ep${n}.txt`)],
  ["pliny-ep", "Gaius Plinius Caecilius Secundus|小普林尼|Pliny the Younger", "Epistulae|书信集|Letters", "c. AD 100", "imperial", 2, 0, [6, 7, 10].map((n) => [`pliny.ep${n}.txt`, `Liber ${roman(n)}`])],
  ["tacitus", "Publius Cornelius Tacitus|塔西佗|Tacitus", "Agricola; Germania|阿古利可拉传、日耳曼尼亚志|Agricola; Germania", "AD 98", "imperial", 3, 0, [["tacitus/tac.agri.txt", "Agricola"], ["tacitus/tac.ger.txt", "Germania"]]],
  ["suetonius", "Gaius Suetonius Tranquillus|苏维托尼乌斯|Suetonius", "De vita Caesarum|罗马十二帝王传（恺撒、奥古斯都、尼禄）|The Caesars (Julius, Augustus, Nero)", "AD 121", "imperial", 2, 0, [["suetonius/suet.caesar.txt", "Divus Iulius"], ["suetonius/suet.aug.txt", "Divus Augustus"], ["suetonius/suet.nero.txt", "Nero"]]],
  ["eutropius", "Eutropius|欧特罗庇乌斯|Eutropius", "Breviarium ab urbe condita|罗马国史大纲|Abridgement of Roman History", "AD 369", "late", 1, 0, books(1, 10, (n) => `eutropius/eutropius${n}.txt`)],
  ["augustine-conf", "Aurelius Augustinus|奥古斯丁|Augustine", "Confessiones|忏悔录|Confessions", "c. AD 400", "late", 2, 0, books(1, 13, (n) => `augustine/conf${n}.txt`)],
  ["einhard", "Einhardus|艾因哈德|Einhard", "Vita Karoli Magni|查理大帝传|Life of Charlemagne", "c. 830", "medieval", 2, 0, [["ein.txt", "Vita Karoli"]]],
  ["anselm", "Anselmus Cantuariensis|安瑟伦|Anselm of Canterbury", "Proslogion|宣讲|Proslogion", "1078", "medieval", 2, 0, [["anselmproslogion.txt", "Proslogion"]]],
  ["aquinas-ente", "Thomas Aquinas|托马斯·阿奎那|Thomas Aquinas", "De ente et essentia|论存在者与本质|On Being and Essence", "c. 1255", "medieval", 2, 0, [["aquinas/ente.txt", "De ente et essentia"]]],
  ["magna-carta", "Iohannes rex|约翰王|King John", "Magna Carta|大宪章|Magna Carta", "1215", "medieval", 2, 0, [["magnacarta.txt", "Magna Carta"]]],
  ["more", "Thomas Morus|托马斯·莫尔|Thomas More", "Utopia|乌托邦|Utopia", "1516", "modern", 3, 0, [["more.txt", "Utopia"]]],
  ["erasmus", "Desiderius Erasmus|伊拉斯谟|Erasmus", "Moriae encomium|愚人颂|The Praise of Folly", "1511", "modern", 3, 0, [["erasmus/moriae.txt", "Moriae encomium"]]],
  ["bacon", "Franciscus Baconus|培根|Francis Bacon", "Novum organum|新工具|Novum Organum", "1620", "modern", 2, 0, [["bacon/bacon.praefatio.txt", "Praefatio"], ["bacon/bacon.liber1.txt", "Liber I"], ["bacon/bacon.liber2.txt", "Liber II"]]],
  ["galileo", "Galileus Galileus|伽利略|Galileo Galilei", "Sidereus nuncius|星际信使|The Starry Messenger", "1610", "modern", 3, 0, [["galileo/galileo.sid.txt", "Sidereus nuncius"]]],
  ["kepler", "Ioannes Keplerus|开普勒|Johannes Kepler", "Strena seu de nive sexangula|论六角形的雪花|The Six-Cornered Snowflake", "1611", "modern", 3, 0, [["kepler/strena.txt", "De nive sexangula"]]],
  ["descartes", "Renatus Cartesius|笛卡尔|René Descartes", "Meditationes de prima philosophia|第一哲学沉思集|Meditations on First Philosophy", "1641", "modern", 2, 0, [["descartes/des.ep.txt", "Epistola"], ["descartes/des.pr.txt", "Praefatio"], ["descartes/des.syn.txt", "Synopsis"], ...range(1, 6, (n) => [`descartes/des.med${n}.txt`, `Meditatio ${roman(n)}`])]],
  ["spinoza", "Benedictus de Spinoza|斯宾诺莎|Baruch Spinoza", "Ethica|伦理学|Ethics", "1677", "modern", 2, 0, range(1, 5, (n) => [`spinoza.ethica${n}.txt`, `Pars ${roman(n)}`])],
  ["newton", "Isaacus Newtonus|牛顿|Isaac Newton", "Principia mathematica|自然哲学的数学原理（选段）|Principia (selections)", "1687 / 1726", "modern", 2, 0, [["newton.leges.txt", "Leges motus"], ["newton.regulae.txt", "Regulae philosophandi"], ["newton.scholium.txt", "Scholium generale"], ["newton.capita.txt", "Capita"]]],
  ["halley", "Edmundus Halleius|哈雷|Edmond Halley", "Carmen in Newtonum|致牛顿颂诗|Ode to Newton", "1687", "modern", 3, 1, [["halley.txt", "In viri praestantissimi Isaaci Newtoni opus"]]],
  ["gauss", "Carolus Fridericus Gauss|高斯|Carl Friedrich Gauss", "Demonstratio nova|代数基本定理新证|New Proof of the Fundamental Theorem of Algebra", "1799", "modern", 3, 0, [["gauss.txt", "Demonstratio nova"]]],
];

const NAV = /^(The Latin Library|The Classics (Page|Homepage)|Neo-Latin|Christian Latin.*|Medieval Latin|The Miscellany|Caesar|Cicero|Ovid|Vergil|Horace|Livy|Tacitus|Seneca|Seneca the Younger|Suetonius|Pliny|Nepos|Augustine|Lucretius|Sallust|Phaedrus|Eutropius|Aquinas|Bacon|Descartes|Spinoza|Erasmus|Newton|Quintilian|Apuleius|Christian|Classics Page)$/i;

const FOOTER = /The Latin Library|Electronic Edition|^Pliny the Younger$|^St\. Thomas Aquinas$|^\[CONTENTS OF|Picard publisher/;

export function clean(raw, verse) {
  let t = raw.replace(/\r/g, "").replace(/\u00a0/g, " ").replace(/\uFFFD/g, "");
  // The first line is the web page's title, not part of the work.
  t = t.replace(/^[^\n]*\n/, "\n");
  const lines = t.split("\n").map((l) => l.replace(/\t/g, " ").replace(/ +/g, " ").trim());
  const keep = lines.filter((l) => !NAV.test(l) && !/^(\[?[\dIVXLC]+[\].]? ?[|·-]? ?){5,}$/.test(l));
  const paras = [];
  let cur = [];
  const flush = () => { if (cur.length) paras.push(cur); cur = []; };
  for (const l of keep) (l ? cur.push(l) : flush());
  flush();
  const text = (p) => (verse ? p.map((l) => l.replace(/\s+\d{1,4}[a-z]?$/, "")).join("\n") : p.join(" "))
    .replace(/ +/g, " ").trim();
  return paras.map(text)
    .filter((p) => /\p{L}{2}/u.test(p) && !FOOTER.test(p) && !/^\W*([IVXL]+ ){6,}/.test(p.replace(/^Prooemium /, "")));
}

const out = new URL("../dist/data/", import.meta.url);
rmSync(new URL("texts/", out), { recursive: true, force: true });
mkdirSync(new URL("texts/", out), { recursive: true });
const library = [];
let words = 0;
for (const [id, author, title, year, era, level, verse, parts] of WORKS) {
  const work = { id, author: author.split("|"), title: title.split("|"), year, era, level, verse: !!verse, parts: [] };
  parts.forEach(([file, name], i) => {
    let raw = readFileSync(join(src, file), "utf8");
    if (id === "galileo") raw = raw.replace(/ê/g, "æ");
    const paras = clean(raw, verse);
    const n = paras.join(" ").match(/\p{L}+/gu).length;
    words += n;
    const name_ = `${id}-${i + 1}`;
    writeFileSync(new URL(`texts/${name_}.json`, out), JSON.stringify(paras));
    work.parts.push({ file: name_, name, words: n });
  });
  library.push(work);
}
// The Bible: one file per book, one paragraph per verse.
const bible = {
  id: "vulgata", author: ["Biblia Sacra", "圣经", "The Bible"],
  title: ["Vulgata Clementina", "拉丁文圣经（克莱孟版武加大译本，全本）", "The Latin Bible (Clementine Vulgate, complete)"],
  year: "c. AD 400 / 1592", era: "late", level: 1, verse: false, parts: [],
};
const plain = (x) => x.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&(quot|apos);/g, "'").replace(/ ([:;?!])/g, "$1").replace(/\s+/g, " ").trim();
const usfx = readFileSync(vulgate, "utf8");
[...usfx.matchAll(/<book id="[^"]*">([\s\S]*?)<\/book>/g)].forEach(([, body], i) => {
  const name = plain(body.match(/<h>(.*?)<\/h>/)[1]);
  const paras = [];
  for (const [, chapter, text] of body.matchAll(/<c id="(\d+)"\/>([\s\S]*?)(?=<c id=|$)/g)) {
    paras.push(`# Caput ${chapter}`);
    for (const [, verse, line] of text.matchAll(/<v id="([^"]+)"\/>([\s\S]*?)(?=<v id=|$)/g))
      if (plain(line)) paras.push(`[${verse}] ${plain(line)}`);
  }
  const n = paras.join(" ").match(/\p{L}+/gu).length;
  words += n;
  writeFileSync(new URL(`texts/vulgata-${i + 1}.json`, out), JSON.stringify(paras));
  bible.parts.push({ file: `vulgata-${i + 1}`, name, words: n });
});
library.push(bible);
writeFileSync(new URL("library.json", out), JSON.stringify(library));
console.log(`${library.length} works, ${library.reduce((n, w) => n + w.parts.length, 0)} parts, ${words} words`);
