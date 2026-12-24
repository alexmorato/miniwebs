import { MIN_OCTAVE, MAX_OCTAVE, PITCHES, parseNote } from "./core.mjs";
import { Tone, loadSession, setupVolume, bindHold } from "./shared.mjs";

const session = loadSession();
const tone = new Tone(session.volume);
setupVolume(tone, session);
const grid = document.getElementById("note-grid");
const readout = document.getElementById("playing-note");
let releasePrevious = null;

for (let octave = MIN_OCTAVE; octave <= MAX_OCTAVE; octave++) {
  const section = document.createElement("section");
  section.className = "octave";
  const heading = document.createElement("h2");
  heading.textContent = `Octava ${octave}`;
  const buttons = document.createElement("div");
  buttons.className = "note-buttons";
  for (const pitch of PITCHES) {
    const note = `${pitch}${octave}`;
    const button = document.createElement("button");
    button.type = "button";
    button.className = `note-button${pitch.includes("#") ? " sharp" : ""}`;
    button.textContent = note;
    button.setAttribute("aria-label", `Tocar ${note}`);
    let release;
    release = bindHold(button, async (isHeld) => {
      if (releasePrevious && releasePrevious !== release) releasePrevious();
      releasePrevious = release;
      if (!await tone.play(note)) return;
      if (!isHeld()) return;
      button.classList.add("is-playing");
      readout.textContent = `${note} · ${parseNote(note).frequency.toFixed(2)} Hz`;
    }, () => {
      if (releasePrevious !== release) return;
      tone.stop();
      releasePrevious = null;
      readout.textContent = "Ninguna nota sonando";
    });
    buttons.append(button);
  }
  section.append(heading, buttons);
  grid.append(section);
}
