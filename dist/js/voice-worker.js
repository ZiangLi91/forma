// The speech engine: turns sound strings into audio on this device.
import * as ort from "../voice/ort.wasm.min.mjs";

const base = new URL("../voice/", import.meta.url);
ort.env.wasm.wasmPaths = base.href;
ort.env.wasm.numThreads = 1;
let ready = null;
async function start(parts) {
  const [vocab, styles] = await Promise.all([
    fetch(new URL("vocab.json", base)).then((r) => r.json()),
    fetch(new URL("sara.bin", base)).then((r) => r.arrayBuffer()),
  ]);
  const model = new Uint8Array(await new Blob(parts).arrayBuffer());
  return { vocab, styles: new Float32Array(styles), voice: await ort.InferenceSession.create(model, { executionProviders: ["wasm"] }) };
}
async function speak(sound) {
  const { vocab, styles, voice } = await ready;
  const ids = [...sound].map((c) => vocab[c]).filter((x) => x !== undefined).slice(0, 509), n = ids.length;
  const out = await voice.run({
    tokens: new ort.Tensor("int64", BigInt64Array.from([0, ...ids, 0], BigInt), [1, n + 2]),
    style: new ort.Tensor("float32", styles.slice(256 * n, 256 * (n + 1)), [1, 256]),
    speed: new ort.Tensor("float32", new Float32Array([0.85]), [1]),
  });
  return Object.values(out)[0].data;
}
self.onmessage = async ({ data }) => {
  try {
    if (data.parts) {
      ready = start(data.parts);
      await ready;
      postMessage({ id: data.id });
    } else {
      const audio = await speak(data.sound);
      postMessage({ id: data.id, audio }, [audio.buffer]);
    }
  } catch (error) {
    postMessage({ id: data.id, error: String(error?.message ?? error) });
  }
};
