// Packs the recordings made by record.py into dist/data/audio.
// Usage: node tools/pack-audio.mjs <folder with list.jsonl and out/>
import { existsSync, readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";

const folder = process.argv[2], out = new URL("../dist/data/audio/", import.meta.url);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const list = readFileSync(`${folder}/list.jsonl`, "utf8").trim().split("\n").map((l) => JSON.parse(l));
for (const style of ["classical", "church"]) {
  const index = [];
  let bytes = [], size = 0, n = 0, total = 0;
  const flush = () => {
    if (!bytes.length) return;
    writeFileSync(new URL(`${style}-${n++}.mp3`, out), Buffer.concat(bytes));
    bytes = [];
    size = 0;
  };
  for (const { key, kind } of list.filter((x) => x.style === style).sort((a, b) => (a.kind === "word") - (b.kind === "word"))) {
    const path = `${folder}/out/${style}/${key}.mp3`;
    if (!existsSync(path)) continue;
    const mp3 = readFileSync(path);
    if (size + mp3.length > (kind === "word" ? 150000 : 200000)) flush();
    index.push(`${key} ${style}-${n} ${mp3.length}`);
    bytes.push(mp3);
    size += mp3.length;
    total += mp3.length;
  }
  flush();
  writeFileSync(new URL(`${style}.txt`, out), index.join("\n") + "\n");
  console.log(`${style}: ${index.length} recordings, ${n} packs, ${(total / 1e6).toFixed(1)} MB`);
}
