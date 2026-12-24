import { MIN_OCTAVE, MAX_OCTAVE, PITCHES } from "./core.mjs";
import { bindHold, Tone } from "./shared.mjs";

const note = document.getElementById("note");
const volume = document.getElementById("volume");
const volumeValue = document.getElementById("volume-value");
const playing = document.getElementById("playing");
const tone = new Tone(Number(volume.value));
let releasePrevious = null;

for (let octave = MIN_OCTAVE; octave <= MAX_OCTAVE; octave++) {
  for (const pitch of PITCHES) {
    const name = `${pitch}${octave}`;
    note.add(new Option(name, name));
  }
}
note.value = "DO4";

for (const button of document.querySelectorAll("[data-sound]")) {
  let release;
  release = bindHold(button, async (isHeld) => {
    if (releasePrevious && releasePrevious !== release) releasePrevious();
    releasePrevious = release;
    tone.setTune(button.dataset.sound);
    if (!await tone.play(note.value) || !isHeld()) return;
    button.classList.add("is-playing");
    playing.textContent = `${button.textContent} · ${note.value}`;
  }, () => {
    if (releasePrevious !== release) return;
    tone.stop();
    releasePrevious = null;
    playing.textContent = "Ningún sonido";
  });
}

note.addEventListener("change", () => { if (releasePrevious) releasePrevious(); });
volume.addEventListener("input", () => {
  volumeValue.value = `${volume.value}%`;
  tone.setVolume(Number(volume.value));
});
