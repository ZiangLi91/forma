"""Records list.jsonl (see audio-list.mjs) with the Kokoro voice.

Usage: python3 tools/record.py <folder> [worker] [workers]
The folder holds kokoro-v1.0.onnx, voices-v1.0.bin, kconfig.json and
list.jsonl; recordings go to <folder>/out. A second run goes on where the
first stopped. Needs numpy, onnxruntime and ffmpeg.
"""
import json, os, subprocess, sys
import numpy as np, onnxruntime as ort

folder, worker, workers = sys.argv[1], int((sys.argv + [0, 0, 0])[2] or 0), int((sys.argv + [0, 0, 0])[3] or 1)
at = lambda name: os.path.join(folder, name)
vocab = json.load(open(at("kconfig.json")))["vocab"]
styles = np.load(at("voices-v1.0.bin"))["if_sara"]
options = ort.SessionOptions()
options.intra_op_num_threads = max(1, os.cpu_count() // workers)
voice = ort.InferenceSession(at("kokoro-v1.0.onnx"), options)

def trim(a, before=0.05, after=0.12, floor=0.012):
    """Cut the silence at both ends and bring the peak to one level."""
    loud = np.flatnonzero(np.abs(a) > floor)
    if not len(loud): return a
    a = a[max(0, loud[0] - int(before * 24000)):loud[-1] + int(after * 24000)].copy()
    a *= 0.85 / max(np.abs(a).max(), 1e-3)
    fade = np.linspace(0, 1, 240, dtype=np.float32)
    a[:240] *= fade
    a[-240:] *= fade[::-1]
    return a

for n, line in enumerate(open(at("list.jsonl"), encoding="utf8")):
    if n % workers != worker: continue
    item = json.loads(line)
    path = at(f"out/{item['style']}/{item['key']}.mp3")
    if os.path.exists(path): continue
    os.makedirs(os.path.dirname(path), exist_ok=True)
    ids = [vocab[c] for c in item["sound"] if c in vocab][:509]
    a = voice.run(None, {"tokens": [[0, *ids, 0]], "style": styles[len(ids)], "speed": np.array([0.85], np.float32)})[0]
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", "24000", "-ac", "1", "-i", "-",
                    "-b:a", "32k", "-write_xing", "0", "-id3v2_version", "0", "-f", "mp3", path + ".part"],
                   input=trim(a.astype(np.float32)).tobytes(), check=True)
    os.replace(path + ".part", path)
