import { SESSION_KEY, CATALOG_KEY, sequenceFor, nextIndex, carouselFor } from "./core.mjs";
import { Tone, TUNE_KEY, TUNES, loadTune, saveTune, loadCatalog, loadSession, saveSession, reportError, bindHold, setupVolume } from "./shared.mjs";

const session = loadSession();
const tone = new Tone(session.volume, loadTune());
const select = document.getElementById("song-select");
const tuneSelect = document.getElementById("tune-select");
const button = document.getElementById("sing");
const restart = document.getElementById("restart");
const minimal = document.body.classList.contains("minimal-page");
let catalog;
let sequence;
let current = null;
let sounding = false;
if (!minimal) setupVolume(tone, session);
if (tuneSelect) tuneSelect.value = tone.tune;

function render() {
  const index = minimal && !sounding ? session.next : current ?? session.next;
  const item = sequence[index];
  document.getElementById("section-title").textContent = item.section;
  document.getElementById("button-note").textContent = sounding ? item.note : sequence[session.next].note;
  document.getElementById("button-hint").textContent = sounding ? "Suelta para silenciar" : "Mantén pulsado para cantar";
  if (minimal) return;
  document.getElementById("progress").textContent = `${index + 1} / ${sequence.length}`;
  document.getElementById("next-note").textContent = `Siguiente: ${sequence[session.next].note}${session.next === 0 && current !== null ? " · Inicio" : ""}`;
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
  if (select) select.value = session.songId;
  sequence = sequenceFor(song);
  if (session.next >= sequence.length) session.next = 0;
  current = null;
  document.getElementById("song-title").textContent = song?.title ?? "Escala de do";
  render();
}

select?.addEventListener("change", () => {
  session.songId = select.value;
  session.next = 0;
  selectSong();
  saveSession(session);
});

tuneSelect?.addEventListener("change", () => {
  release();
  tone.stop();
  tone.setTune(tuneSelect.value);
  saveTune(tone.tune);
});

restart?.addEventListener("click", () => {
  release();
  tone.stop();
  session.next = 0;
  current = null;
  saveSession(session);
  render();
});

document.getElementById("return")?.addEventListener("click", () => {
  release();
  tone.stop();
});

function syncVolume() {
  tone.setVolume(session.volume);
  if (minimal) return;
  document.getElementById("volume").value = String(session.volume);
  document.getElementById("volume-value").value = `${session.volume}%`;
}

async function initialize(restartOnEntry = false, applyUrl = false) {
  button.disabled = true;
  if (select) select.disabled = true;
  if (restart) restart.disabled = true;
  try {
    catalog = await loadCatalog();
    if (select) {
      select.replaceChildren();
      select.add(new Option("Sin canción · Escala de do", ""));
      for (const song of catalog.songs) select.add(new Option(song.title, song.id));
    }
    const params = applyUrl ? new URLSearchParams(window.location.search) : null;
    const hasSong = params?.has("song") ?? false;
    const songId = params?.get("song");
    const songMissing = hasSong && !catalog.songs.some((song) => song.id === songId);
    const hasTune = params?.has("tune") ?? false;
    const tune = params?.get("tune");
    const tuneMissing = hasTune && !TUNES.includes(tune);
    if (hasSong && !songMissing && !tuneMissing) {
      session.songId = songId;
      session.next = 0;
    }
    if (hasTune && !songMissing && !tuneMissing) {
      tone.setTune(tune);
      if (tuneSelect) tuneSelect.value = tune;
    }
    if (restartOnEntry) session.next = 0;
    selectSong();
    const saved = restartOnEntry || (hasSong && !songMissing && !tuneMissing)
      ? saveSession(session) : true;
    const tuneSaved = hasTune && !songMissing && !tuneMissing ? saveTune(tone.tune) : true;
    button.disabled = false;
    if (select) select.disabled = false;
    if (restart) restart.disabled = false;
    if (songMissing) {
      reportError(new Error(`No se encontró la canción "${songId}" en el repertorio disponible.`));
    } else if (tuneMissing) {
      reportError(new Error(`Sonido no válido: "${tune}". Opciones: ${TUNES.join(", ")}.`));
    } else if (params?.has("minimal") && saved && tuneSaved) {
      window.location.replace("minimal.html");
    }
  } catch (error) {
    reportError(new Error(`No se pudo cargar el repertorio: ${error.message} Abre Admin para importar o restaurar el JSON. Usa un servidor HTTP, no file://.`));
  }
}

window.addEventListener("storage", (event) => {
  if (event.key === CATALOG_KEY || event.key === null) {
    release();
    tone.stop();
    if (event.key === null) {
      tone.setTune(loadTune());
      if (tuneSelect) tuneSelect.value = tone.tune;
    }
    void initialize();
  } else if (event.key === TUNE_KEY) {
    release();
    tone.stop();
    tone.setTune(loadTune());
    if (tuneSelect) tuneSelect.value = tone.tune;
  } else if (event.key === SESSION_KEY) {
    const stored = loadSession();
    session.volume = stored.volume;
    syncVolume();
  }
});

window.addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  release();
  tone.stop();
  Object.assign(session, loadSession());
  tone.setTune(loadTune());
  if (tuneSelect) tuneSelect.value = tone.tune;
  syncVolume();
  void initialize(minimal);
});

void initialize(minimal, !minimal);
