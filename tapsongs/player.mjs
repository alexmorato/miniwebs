import { SESSION_KEY, CATALOG_KEY, sequenceFor, nextIndex, carouselFor } from "./core.mjs";
import { Tone, loadCatalog, loadSession, saveSession, reportError, bindHold, setupVolume } from "./shared.mjs";

const session = loadSession();
const tone = new Tone(session.volume);
const select = document.getElementById("song-select");
const button = document.getElementById("sing");
const restart = document.getElementById("restart");
let catalog;
let sequence;
let current = null;
let sounding = false;
setupVolume(tone, session);

function render() {
  const index = current ?? session.next;
  const item = sequence[index];
  document.getElementById("section-title").textContent = item.section;
  document.getElementById("progress").textContent = `${index + 1} / ${sequence.length}`;
  document.getElementById("next-note").textContent = `Siguiente: ${sequence[session.next].note}${session.next === 0 && current !== null ? " · Inicio" : ""}`;
  document.getElementById("button-note").textContent = sounding ? item.note : sequence[session.next].note;
  document.getElementById("button-hint").textContent = sounding ? "Suelta para silenciar" : "Mantén pulsado para cantar";
  const carousel = document.getElementById("carousel");
  carousel.replaceChildren(...carouselFor(sequence, index).map(({ offset, item: entry }) => {
    const li = document.createElement("li");
    li.textContent = entry?.note ?? "—";
    li.className = !entry ? "placeholder" : offset === 0 ? "current" : offset < 0 ? "past" : "";
    if (offset === 0) {
      li.setAttribute("aria-current", "step");
      li.setAttribute("aria-label", `${entry.note}, ${sounding ? "sonando" : current === null ? "próxima nota" : "última nota tocada"}`);
    }
    if (!entry) li.setAttribute("aria-hidden", "true");
    return li;
  }));
}

const release = bindHold(button, async (isHeld) => {
  const index = session.next;
  if (!await tone.play(sequence[index].note)) return;
  if (!isHeld()) return;
  current = index;
  session.next = nextIndex(index, sequence.length);
  sounding = true;
  button.classList.add("is-playing");
  saveSession(session);
  render();
}, () => {
  tone.stop();
  sounding = false;
  if (sequence) render();
});

function selectSong() {
  release();
  tone.stop();
  const song = catalog.songs.find((entry) => entry.id === session.songId);
  if (!song) session.songId = "";
  select.value = session.songId;
  sequence = sequenceFor(song);
  if (session.next >= sequence.length) session.next = 0;
  current = null;
  document.getElementById("song-title").textContent = song?.title ?? "Escala de do";
  render();
}

select.addEventListener("change", () => {
  session.songId = select.value;
  session.next = 0;
  selectSong();
  saveSession(session);
});

restart.addEventListener("click", () => {
  release();
  tone.stop();
  session.next = 0;
  current = null;
  saveSession(session);
  render();
});

async function initialize() {
  button.disabled = true;
  select.disabled = true;
  restart.disabled = true;
  try {
    catalog = await loadCatalog();
    select.replaceChildren();
    select.add(new Option("Sin canción · Escala de do", ""));
    for (const song of catalog.songs) select.add(new Option(song.title, song.id));
    selectSong();
    button.disabled = false;
    select.disabled = false;
    restart.disabled = false;
  } catch (error) {
    reportError(new Error(`No se pudo cargar el repertorio: ${error.message} Abre Admin para importar o restaurar el JSON. Usa un servidor HTTP, no file://.`));
  }
}

window.addEventListener("storage", (event) => {
  if (event.key === CATALOG_KEY || event.key === null) {
    release();
    tone.stop();
    void initialize();
  } else if (event.key === SESSION_KEY) {
    const stored = loadSession();
    session.volume = stored.volume;
    tone.setVolume(session.volume);
    document.getElementById("volume").value = String(session.volume);
    document.getElementById("volume-value").value = `${session.volume}%`;
  }
});

void initialize();
