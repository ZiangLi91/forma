// Reading aloud from any page, with the question before the one download.
import { html, T, P, $, toast } from "../ui.js";
import { settings } from "../store.js";
import { speak, ENGINE_MB } from "../speech.js";

const SPEED = { 0.6: 0.75, 0.8: 1, 1: 1.2 };
let box = null;
function dialog() {
  if (box) return box;
  box = document.createElement("dialog");
  box.id = "voice";
  document.body.append(box);
  return box;
}
/** Ask once before the engine is downloaded. */
function consent() {
  const d = dialog();
  d.innerHTML = html`<h2>${T("下载朗读引擎", "Download the voice")}</h2>
    <p>${T(`这一句没有现成录音。下载朗读引擎（约 ${ENGINE_MB} MB，只要一次）后，任何拉丁文都能朗读，不联网也可以。`, `There is no recording of this one. With the voice engine (about ${ENGINE_MB} MB, once) this device can read any Latin aloud, also offline.`)}</p>
    <progress max="1" value="0" hidden aria-label="${P("下载进度", "Download progress")}"></progress>
    <div class="row"><button class="primary" value="yes">${T("下载", "Download")}</button><button class="plain" value="no">${T("暂时不用", "Not now")}</button></div>`;
  d.showModal();
  return new Promise((done) => {
    d.onclick = (e) => {
      const b = e.target.closest("button");
      if (b?.value === "yes") { $("progress", d).hidden = false; $(".row", d).hidden = true; done(true); }
      if (b?.value === "no") d.close();
    };
    d.onclose = () => done(false);
  });
}
const progress = (share) => {
  const bar = box?.open && $("progress", box);
  if (bar) bar.value = share;
};
export async function say(text) {
  const slow = setTimeout(() => { if (!box?.open) toast("正在合成朗读……", "Preparing the voice …"); }, 1200);
  try {
    await speak(text, {
      style: settings.pron, rate: SPEED[settings.rate] ?? 1, progress, consent,
      onready: () => { clearTimeout(slow); if (box?.open) box.close(); },
    });
  } catch (error) {
    console.error(error);
    if (box?.open) box.close();
    toast("没能朗读，请检查网络后再试。", "It could not be read aloud. Check your connection and try again.");
  } finally { clearTimeout(slow); }
}
