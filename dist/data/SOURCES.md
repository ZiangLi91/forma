# Sources and licences

The code of Forma, the exercises, the translations, the grammar notes and the word-origin table are under the MIT licence (see [LICENSE](../LICENSE.txt)). The data below keeps its own terms.

| Files | Source | Terms |
| --- | --- | --- |
| `dictionary.txt`, `grammar.json` | [Whitaker's Words](https://github.com/mk270/whitakers-words), by William Whitaker (1936–2010), converted by `tools/build-dictionary.mjs`; about 4,000 names and rare words added for this project (drafted with DeepSeek, reviewed with Codex) | Free for any use, with the notice below |
| `ls/` and the vowel lengths in `dictionary.txt` | Lewis & Short, *A Latin Dictionary* (1879), digitised by the [Perseus Digital Library](https://www.perseus.tufts.edu/), in the [JSON edition](https://github.com/IohannesArnold/lewis-short-json); shortened and split by `tools/build-lewis-short.mjs` | Creative Commons [Attribution-ShareAlike](https://creativecommons.org/licenses/by-sa/4.0/), as Perseus states for its texts. The converted files here are under the same licence. Text provided by Perseus Digital Library, with funding from The National Endowment for the Humanities |
| `ety/` | Word origins from [English Wiktionary](https://en.wiktionary.org/) contributors, through [kaikki.org](https://kaikki.org/dictionary/Latin/); shortened by `tools/build-etymology.mjs` | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `texts/principia-*` | Newton, *Principia* (1687), transcribed for [Project Gutenberg](https://www.gutenberg.org/ebooks/28233); tables and figures left out | Public domain in the USA and wherever the author’s copyright has ended |
| other `texts/` | [The Latin Library](https://www.thelatinlibrary.com/), in the [CLTK corpus](https://github.com/cltk/lat_text_latin_library) | Public domain works |
| `texts/vulgata-*` | Clementine Vulgate, from [open-bibles](https://github.com/seven1m/open-bibles) | Public domain |
| `tr/vulgata-*` | English: Douay-Rheims Bible; Chinese: Union Version (和合本), both from [open-bibles](https://github.com/seven1m/open-bibles), lined up with the Vulgate by `tools/build-bible-translations.mjs` | Public domain |
| other `tr/` | Machine translations with sentence structure, drafted with DeepSeek and spot-checked with Codex for this project; marked as such on the page | MIT |
| `lengths.txt` | Vowel lengths from the inflection tables of [English Wiktionary](https://en.wiktionary.org/), through [kaikki.org](https://kaikki.org/dictionary/Latin/), with additions of our own; `tools/build-lengths.mjs` | CC BY-SA 4.0 |
| `audio/` | Recordings made for this project with the [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) voice from our own phonetic transcription; `tools/record.py` | MIT |
| `../voice/kokoro-*`, `sara.bin`, `vocab.json` | Kokoro-82M by hexgrad, int8 version from [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx), split into three files | Model: [Apache License 2.0](../voice/LICENSE-kokoro.txt); kokoro-onnx: [MIT](../voice/LICENSE-kokoro-onnx.txt) |
| `../voice/ort*` | [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) 1.31.1, Microsoft | [MIT](../voice/LICENSE-onnxruntime.txt), with [third-party notices](../voice/NOTICES-onnxruntime.txt) |
| `zh.tsv` | Chinese glosses, drafted with DeepSeek for this project; the commonest 2,400 were reviewed with Codex one by one, the rest by samples | MIT |

Whitaker's Words notice: “This is a free program, which means it is proper to copy it and pass it on to your friends. Consider it a developmental item for which there is no charge. However, just for form, it is Copyrighted (c). Permission is hereby freely given for any and all use of program and data. You can sell it as your own, but at least tell me.”
