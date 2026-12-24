// Latin morphological analyser. Runs in the browser and in the Node build
// tools. The data comes from Whitaker's Words (see dist/data/SOURCES.md).

/** Fold spelling differences that dictionaries and editions disagree on. */
export function fold(word) {
  return String(word)
    .toLowerCase()
    .replace(/æ/g, "ae")
    .replace(/œ/g, "oe")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/j/g, "i")
    .replace(/v/g, "u");
}

const WORD = /[\p{L}\p{M}]+/gu;
/** Split text into word and non-word pieces, keeping every character. */
export function tokenize(text) {
  const out = [];
  let last = 0;
  for (const m of text.matchAll(WORD)) {
    if (m.index > last)
      out.push({ word: false, text: text.slice(last, m.index) });
    out.push({ word: true, text: m[0] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ word: false, text: text.slice(last) });
  return out;
}

const FREQ = "ABCDEFINX";
const ASSIMILATIONS = [
  ["aff", "adf"], ["acc", "adc"], ["agg", "adg"], ["all", "adl"],
  ["app", "adp"], ["arr", "adr"], ["ass", "ads"], ["att", "adt"],
  ["acq", "adq"], ["ann", "adn"], ["coll", "conl"], ["comm", "conm"],
  ["corr", "conr"], ["comp", "conp"], ["ill", "inl"], ["imm", "inm"],
  ["imp", "inp"], ["irr", "inr"], ["occ", "obc"], ["opp", "obp"],
  ["off", "obf"], ["succ", "subc"], ["supp", "subp"], ["suff", "subf"],
  ["ex", "exs"], ["ecf", "eff"],
];
// Later and earlier spellings found in medieval and neo-Latin editions.
const RESPELL = [
  [/^caussa/, "causa"], [/^quoti/, "cottidi"], [/^foem/, "fem"],
  [/^foel/, "fel"], [/^coel/, "cael"], [/^mich/, "mih"], [/^nichil/, "nihil"],
  [/^author/, "auctor"], [/^lachr/, "lacr"], [/^charit/, "carit"],
  [/^seculu/, "saeculu"], [/^saecl/, "saecul"], [/^uolt$/, "uult"],
  [/^quom$/, "cum"], [/^quum$/, "cum"], [/uom$/, "uum"], [/uos$/, "uus"],
];
const PACKONS = [
  "cumque", "cunque", "libet", "lubet", "piam", "quam", "dam", "nam", "que",
  "uis",
];
const PERFECT = ["PERF", "PLUP", "FUTP"];

export function createAnalyzer(data) {
  const entries = data.entries;
  const stems = new Map();
  entries.forEach((e, i) => {
    e.st.forEach((s, k) => {
      if (s == null) return;
      const f = fold(s);
      const list = stems.get(f);
      if (list) list.push(i * 4 + k);
      else stems.set(f, [i * 4 + k]);
    });
  });
  const endings = new Map();
  let longest = 0;
  for (const row of data.inflections) {
    const inf = {
      pos: row[0], which: row[1], vari: row[2], tags: row[3], key: row[4],
      end: row[5], age: row[6], freq: row[7],
    };
    const f = fold(inf.end);
    longest = Math.max(longest, f.length);
    if (!endings.has(f)) endings.set(f, []);
    endings.get(f).push(inf);
  }
  const uniques = new Map();
  for (const [form, id] of data.uniques) {
    if (!uniques.has(form)) uniques.set(form, []);
    uniques.get(form).push(id);
  }

  const classFits = (e, inf) =>
    inf.which === 0 ||
    (inf.which === e.which && (inf.vari === 0 || inf.vari === e.vari));

  /** Can stem number k of entry e take this ending? */
  function fits(e, k, inf) {
    const p = e.pos, q = inf.pos;
    const same =
      p === q ||
      (p === "V" && (q === "VPAR" || q === "SUPINE")) ||
      (p === "PACK" && q === "PRON");
    if (!same) return false;
    if (p === "PREP") return inf.tags[0] === e.kind;
    if (p === "CONJ" || p === "INTERJ") return true;
    if (p === "ADV") {
      if (e.kind === "X") return ["POS", "COMP", "SUPER"][k] === inf.tags[0];
      return k === 0 && inf.tags[0] === e.kind;
    }
    if (p === "ADJ") {
      const degree = inf.tags[3];
      if (e.kind === "COMP" || e.kind === "SUPER")
        return k === 0 && degree === e.kind;
      if (k !== inf.key - 1) return false;
      if (degree !== "POS") return e.kind === "X";
      return classFits(e, inf);
    }
    if (p === "NUM") {
      const sort = inf.tags[3] ?? "X";
      if (e.kind === "X") return k === inf.key - 1 && classFits(e, inf);
      return k === 0 && sort === e.kind && classFits(e, inf);
    }
    if (k !== inf.key - 1 || !classFits(e, inf)) return false;
    if (p === "N") {
      const g = inf.tags[2];
      if (g === "X" || g === e.gender || e.gender === "X") return true;
      return (
        (g === "C" && e.gender !== "N") || (e.gender === "C" && g !== "N")
      );
    }
    if (q === "V") {
      const [tense, voice, mood, person] = inf.tags;
      if (e.kind === "DEP" && voice === "ACTIVE")
        return mood === "INF" && tense === "FUT";
      if (e.kind === "SEMIDEP" && (PERFECT.includes(tense) || voice === "PASSIVE"))
        return false;
      if (e.kind === "IMPERS" && person !== "3" && mood !== "INF") return false;
      if (e.kind === "PERFDEF" && !PERFECT.includes(tense)) return false;
    }
    return true;
  }

  function lookup(w) {
    const hits = [];
    for (let cut = Math.min(longest, w.length); cut >= 0; cut--) {
      const list = stems.get(w.slice(0, w.length - cut));
      if (!list) continue;
      const ends = endings.get(w.slice(w.length - cut));
      if (!ends) continue;
      for (const code of list) {
        const i = code >> 2, e = entries[i];
        for (const inf of ends)
          if (fits(e, code & 3, inf)) hits.push({ i, e, inf });
      }
    }
    return hits;
  }

  const isIdem = (e) => e.pos === "PRON" && e.which === 4 && e.vari === 2;
  /** Pronouns that need a suffix: quidam, quisque, idem. */
  function packs(w) {
    for (const t of PACKONS) {
      if (!w.endsWith(t) || w.length <= t.length) continue;
      const hits = lookup(w.slice(0, -t.length)).filter(
        (h) => h.e.pos === "PACK" && fold(h.e.gloss).includes(`(w/-${t}`),
      );
      if (hits.length) return hits;
      // quendam, quorundam: m becomes n before d.
      const nasal = lookup(w.slice(0, -t.length).replace(/n$/, "m")).filter(
        (h) => h.e.pos === "PACK" && fold(h.e.gloss).includes(`(w/-${t}`),
      );
      if (nasal.length) return nasal;
    }
    if (!w.endsWith("dem")) return [];
    const base = w.slice(0, -3);
    return [...new Set([base, base.replace(/n$/, "m"), base + "s", base + "d"])]
      .flatMap((b) => lookup(b))
      .filter((h) => isIdem(h.e));
  }

  function direct(w) {
    const hits = lookup(w).filter((h) => h.e.pos !== "PACK" && !isIdem(h.e));
    const extra = packs(w);
    for (const id of uniques.get(w) || [])
      hits.push({ i: id, e: entries[id], inf: null });
    return [...extra, ...hits];
  }

  // Contracted perfects: amasti, amarunt, audisse.
  const CONTRACTED = [
    [/^(.*[aeo])(s(?:ti|tis|se|sem|ses|set|semus|setis|sent))$/, (m) => `${m[1]}ui${m[2]}`],
    [/^(.*[aeo])(r(?:unt|im|is|it|imus|itis|int|am|as|at|amus|atis|ant|o))$/, (m) => `${m[1]}ue${m[2]}`],
    [/^(.*i)(s(?:ti|tis|se|sem|ses|set|semus|setis|sent))$/, (m) => `${m[1]}ui${m[2]}`],
    [/^(.*i)(i|it|imus|erunt|eram|erat|erant|erim|erit|erint|ero)$/, (m) => `${m[1]}u${m[2]}`],
  ];

  function attempt(w) {
    let hits = direct(w);
    if (hits.length) return hits;
    for (const [re, make] of CONTRACTED) {
      const m = w.match(re);
      if (!m) continue;
      hits = direct(make(m)).filter((h) => h.e.pos === "V" && h.inf?.key === 3);
      if (hits.length) return hits;
    }
    for (const pair of ASSIMILATIONS)
      for (const [x, y] of [pair, [pair[1], pair[0]]])
        if (w.startsWith(x)) {
          hits = direct(y + w.slice(x.length));
          if (hits.length) return hits;
        }
    for (const [re, to] of RESPELL)
      if (re.test(w)) {
        hits = direct(w.replace(re, to));
        if (hits.length) return hits;
      }
    return [];
  }

  // Common forms whose likeliest headword the scores alone get wrong.
  const PREFER = Object.fromEntries(`caelum,caeli,caelo:caelum N;suus,suum,suam,suos,suas,suo,sua,suorum,suarum,suis:suus ADJ;statum,statu,status:status N
motus,motum,motu,motibus:motus N;leges,legem,legi,lege:lex N;genere,genus,generis,genera:genus N;patientia,patientiam,patientiae:patientia N
audacia,audaciam,audaciae:audacia N;prudentia,prudentiam,prudentiae:prudentia N;potentia,potentiam,potentiae:potentia N;cultu,cultus,cultum:cultus N
haustus:haustus N;sitis,siti,sitim:sitis N;passus:patior V;eam,eo,ea,eos,eas:is PRON;uero:vero ADV;certe:certe ADV;plane:plane ADV;subito:subito ADV
foris:foris ADV;quintus,quinte,quintum:Quintus N;iactura,iacturam:jactura N;odi:odi V;quis:quis PRON;audi:audio V;amor,amori:amor N;dolor,doloris:dolor N`
    .split(/[;\n]/).flatMap((row) => { const [forms, target] = row.split(":"); return forms.split(",").map((f) => [f, target]); }));
  /** Small nudges towards the reading a teacher would mention first. */
  function bias({ e, inf }, w) {
    if (PREFER[w] === `${e.lemma} ${e.pos}`) return -20;
    if (e.pos === "PACK") return w === "quoque" ? 12 : 0;
    if (w === "est" && e.lemma !== "sum") return 12;
    if (inf?.pos === "VPAR") return 2;
    if (inf?.tags[2] === "IMP") return 3;
    if (inf?.tags[0] === "VOC" || inf?.tags[0] === "LOC") return 2;
    return 0;
  }

  const cache = new Map();
  /** All readings of a word, best first, grouped by dictionary entry. */
  function analyze(word) {
    const w = fold(word);
    if (cache.has(w)) return cache.get(w);
    let hits = attempt(w), enclitic = "";
    const common = hits.some(
      (h) => "ABC".includes(h.e.freq) && (!h.inf || h.inf.freq < "D"),
    );
    if (!common)
      for (const t of ["que", "ne", "ue", "cum"]) {
        if (!w.endsWith(t) || w.length < t.length + 2) continue;
        const inner = attempt(w.slice(0, -t.length)).filter(
          (h) => t !== "cum" || h.e.pos === "PRON",
        );
        if (inner.length) {
          hits = inner;
          enclitic = t === "ue" ? "ve" : t;
          break;
        }
      }
    const groups = new Map();
    for (const h of hits) {
      if (!groups.has(h.i))
        groups.set(h.i, { id: h.i, entry: h.e, parses: [], score: Infinity });
      const g = groups.get(h.i);
      g.score = Math.min(
        g.score,
        FREQ.indexOf(h.e.freq) * 3 + (h.inf ? FREQ.indexOf(h.inf.freq) * 2 : 0) +
          bias(h, w),
      );
      g.parses.push(
        h.inf
          ? { pos: h.inf.pos, tags: h.inf.tags, rare: h.inf.freq > "B" }
          : { pos: "X", tags: [], rare: false },
      );
    }
    let list = [...groups.values()].sort((a, b) => a.score - b.score);
    // The source lists some pronouns several times; one card is enough.
    const shown = new Set();
    list = list.filter(({ entry: e }) => {
      if (!["PRON", "PACK"].includes(e.pos)) return true;
      return !shown.has(e.lemma) && shown.add(e.lemma);
    });
    // Rare readings only distract when a common one exists.
    if (list.length && list[0].score <= 6)
      list = list.filter((g) => g.score <= list[0].score + 9);
    for (const g of list) {
      if (g.parses.some((p) => !p.rare)) g.parses = g.parses.filter((p) => !p.rare);
      const seen = new Set();
      g.parses = g.parses.filter((p) => {
        const key = p.pos + p.tags.join();
        return !seen.has(key) && seen.add(key);
      });
    }
    const result = { word, enclitic, groups: list };
    if (cache.size > 20000) cache.clear();
    cache.set(w, result);
    return result;
  }
  return { analyze, entries };
}

/** Unpack the compact text form written by tools/build-dictionary.mjs. */
export function unpackDictionary(text, grammar) {
  const entries = text.split("\n").filter(Boolean).map((line) => {
    const [lemma, parts, pos, which, vari, gender, kind, freq, st, gloss, orth] =
      line.split("\t");
    return {
      lemma, parts, pos, which: +which, vari: +vari, gender, kind, freq, gloss,
      orth: orth || lemma,
      st: st.split(",").map((s) => (s === "-" ? null : s)),
    };
  });
  return { entries, inflections: grammar.inflections, uniques: grammar.uniques };
}

/** Which file under data/ety/ holds a headword. */
export const ETY_CHUNKS = 48;
export function etyChunk(lemma) {
  let h = 0;
  for (const c of lemma) h = (h * 31 + c.charCodeAt(0)) % 1000003;
  return h % ETY_CHUNKS;
}
