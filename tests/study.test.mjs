import test from "node:test";
import assert from "node:assert/strict";
import { READINGS } from "../dist/js/readings.js";
import { structureOf } from "../dist/js/structures.js";
import { ROLES } from "../dist/js/roles.js";
import { tokenize } from "../dist/js/analyze.js";
import { phonemes, breaths, soundKey } from "../dist/js/pronounce.js";
import { setLengths, withLengths } from "../dist/js/lengths.js";
import { sentences } from "../dist/js/text.js";
import { readFileSync } from "node:fs";

test("every guided sentence is cut into groups that follow its words", () => {
  for (const r of READINGS) r.s.forEach(([latin], n) => {
    const parts = structureOf(r.id, n);
    assert.equal(parts.map((p) => p[4]).join(" "), tokenize(latin).filter((t) => t.word).map((t) => t.text).join(" "), `${r.id} ${n}`);
    for (const [, role, zh, en] of parts) assert.ok(ROLES[role] && zh && en, `${r.id} ${n} ${role}`);
  });
});
test("long vowels are found for words printed without them", () => {
  setLengths(readFileSync(new URL("../dist/data/lengths.txt", import.meta.url), "utf8"));
  for (const word of ["cōgitāre", "rēgibus", "Rōmānus", "prīncipiō", "virtūtem", "amīcitiam", "populus"])
    assert.equal(withLengths(word.normalize("NFD").replace(/\u0304/g, "")), word);
  assert.equal(withLengths("Romanusque"), "Rōmānusque");
  assert.equal(withLengths("est"), "est");
});
test("sound strings carry stress, both pronunciations and pauses", () => {
  assert.equal(phonemes("Cicerō"), "kˈɪkɛroː");
  assert.equal(phonemes("Cicerō", "church"), "ʧˈiʧɛrɔ");
  assert.equal(phonemes("“Vīvit?” Immō vērō", "church"), "vˈivit? ˈimmɔ vˈɛrɔ");
  assert.notEqual(soundKey("a"), soundKey("b"));
  const long = Array(80).fill("rˈoːma").join(" ");
  assert.equal(breaths(long).join(" "), long);
  assert.ok(breaths(long).every((x) => x.length <= 180));
});
test("initials do not end a sentence, also inside brackets", () => {
  assert.equal(sentences("Is M. Messala, [et P.] M. Pisone consulibus vixit. Deinde obiit.").length, 2);
});
