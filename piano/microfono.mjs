import { detectPitch, describePitch, rms } from "./tono.mjs";
import { Cancion } from "./cancion.mjs";
import { exportCatalog, loadPublishedCatalog, parseNotes, validateCustomSongs } from "./repertorio.mjs";
import { highlightStaff, renderStaff, staffWindow } from "./pentagrama.mjs";

const $ = (id) => document.getElementById(id);
const toggle = $("toggle");
const status = $("status");
const note = $("note");
const detail = $("detail");
const level = $("level");
const error = $("error");
const threshold = $("threshold");
const fullscreen = $("fullscreen");
const keys = new Map();
const positions = new Map();
let song = new Cancion([]);
let renderedStaffSong = null;
let renderedStaffStart = -1;
let renderedStaffMode = "";
let renderedStaffPosition = 0;
const fallingNotes = [];
let songPlaying = false;
let builtInSongs = [];
let builtInSongsLoaded = false;
let customSongs = [];
let catalogAvailable = true;
const catalogKey = "piano.canciones.v1";
let stream = null;
let context = null;
let frame = 0;
let generation = 0;
let lastAnalysis = 0;
let candidate = null;
let candidateCount = 0;
let silenceCount = 0;
let currentMidi = null;
let currentLevel = 0;

function updateFullscreenButton() {
  const active = Boolean(document.fullscreenElement);
  const label = active ? "Salir de pantalla completa" : "Pantalla completa";
  fullscreen.disabled = !document.fullscreenEnabled;
  fullscreen.setAttribute("aria-label", fullscreen.disabled ? "Pantalla completa no disponible" : label);
  fullscreen.title = fullscreen.disabled ? "Pantalla completa no disponible" : label;
}

fullscreen.addEventListener("click", async () => {
  $("fullscreen-error").hidden = true;
  fullscreen.disabled = true;
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch (err) {
    console.error("No se pudo cambiar la pantalla completa:", err);
    $("fullscreen-error").textContent = "No se ha podido cambiar el modo de pantalla completa.";
    $("fullscreen-error").hidden = false;
  } finally {
    updateFullscreenButton();
  }
});
document.addEventListener("fullscreenchange", updateFullscreenButton);
updateFullscreenButton();

const whiteNotes = [0, 2, 4, 5, 7, 9, 11];
const blackNotes = new Set([1, 3, 6, 8, 10]);
let whiteCount = 0;
for (let midi = 60; midi <= 84; midi++) {
  const pitch = midi % 12;
  const key = document.createElement("div");
  key.classList.add("key");
  key.setAttribute("aria-hidden", "true");
  if (whiteNotes.includes(pitch)) {
    key.classList.add("white");
    key.textContent = describePitch(440 * 2 ** ((midi - 69) / 12)).name;
    positions.set(midi, (whiteCount + 0.5) / 15 * 100);
    whiteCount++;
  } else if (blackNotes.has(pitch)) {
    key.classList.add("black");
    key.textContent = midiName(midi).replace(/\d+$/, "");
    key.style.left = `${whiteCount / 15 * 100}%`;
    positions.set(midi, whiteCount / 15 * 100);
  }
  keys.set(midi, key);
  $("keyboard").append(key);
}

function midiName(midi) {
  return describePitch(440 * 2 ** ((midi - 69) / 12)).name;
}

function catalogMessage(message) {
  $("catalog-message").textContent = message;
}

function chooseSong(selected) {
  song = new Cancion(selected.notes);
  songPlaying = false;
  fallingNotes.length = 0;
  $("falling-notes").replaceChildren();
  $("falling-notes").dataset.empty = "true";
  for (const key of keys.values()) key.classList.remove("target");
  $("song-title").textContent = selected.title;
  $("song-progress").textContent = "Lista para empezar";
  $("song-prompt").textContent = "Cuando quieras…";
  $("song-note").textContent = "♪";
  $("song-message").textContent = "Enciende el micrófono y empieza la canción.";
  error.hidden = true;
  $("next-notes").textContent = "";
  $("song-start").textContent = "Empezar canción";
  $("song-manual").hidden = true;
  $("song-picker").hidden = true;
  $("song-view").hidden = false;
  $("detector-view").hidden = false;
  $("instructions").hidden = false;
  document.querySelector("main").classList.toggle("staff-enabled", $("show-staff").checked);
  updateStaff();
  $("back-to-songs").focus();
}

function updateStaff() {
  if ($("show-staff").checked) {
    const index = songPlaying ? song.index : 0;
    const scrolling = $("staff-scroll").checked;
    const mode = scrolling ? "scroll" : "overlap";
    const page = scrolling
      ? { start: 0, notes: song.notes, current: index < song.notes.length ? index : -1, hasNext: false }
      : staffWindow(song.notes, index);
    const rebuild = renderedStaffSong !== song || renderedStaffStart !== page.start || renderedStaffMode !== mode;
    const position = scrolling ? Math.min(index, song.notes.length - 1) : 0;
    const layer = $("staff").querySelector(".staff-notes");
    if (rebuild) {
      renderStaff($("staff"), page.notes);
      renderedStaffSong = song;
      renderedStaffStart = page.start;
      renderedStaffMode = mode;
    }
    if (rebuild || position < renderedStaffPosition) layer.style.transition = "none";
    layer.style.transform = `translateX(${-position * 44}px)`;
    if (rebuild || position < renderedStaffPosition) {
      layer.getBoundingClientRect();
      layer.style.transition = "";
    }
    renderedStaffPosition = position;
    highlightStaff($("staff"), page.current, {
      previewFrom: page.hasNext ? 13 : -1,
      pastBefore: scrolling ? position : 0
    });
  }
}

function saveCustomSongs(next) {
  try {
    localStorage.setItem(catalogKey, JSON.stringify(next));
    customSongs = next;
    return true;
  } catch (err) {
    console.error("No se pudo guardar el repertorio:", err);
    catalogMessage("No se han podido guardar las canciones en este navegador. Comprueba el almacenamiento disponible.");
    return false;
  }
}

function renderCatalog() {
  const list = $("song-list");
  list.replaceChildren();
  [...builtInSongs, ...customSongs].forEach((item, index) => {
    const card = document.createElement("div");
    card.className = "song-card";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "song-choice";
    button.textContent = item.title;
    const count = document.createElement("small");
    count.textContent = `${item.notes.length} notas`;
    button.append(count);
    button.addEventListener("click", () => chooseSong(item));
    card.append(button);
    if (index >= builtInSongs.length) {
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "delete-song";
      remove.textContent = "Eliminar";
      remove.setAttribute("aria-label", `Eliminar ${item.title}`);
      remove.disabled = !catalogAvailable;
      remove.addEventListener("click", () => {
        if (!window.confirm(`¿Eliminar «${item.title}» de este navegador?`)) return;
        const remaining = customSongs.filter((_, customIndex) => customIndex !== index - builtInSongs.length);
        if (saveCustomSongs(remaining)) {
          catalogMessage("Canción eliminada.");
          renderCatalog();
        }
      });
      card.append(remove);
    }
    list.append(card);
  });
}

try {
  const saved = localStorage.getItem(catalogKey);
  if (saved !== null) customSongs = validateCustomSongs(JSON.parse(saved));
} catch (err) {
  console.error("No se pudo leer el repertorio:", err);
  catalogAvailable = false;
  $("song-form").querySelector("button").disabled = true;
  catalogMessage("No se ha podido leer el repertorio guardado. Las canciones originales siguen disponibles; no se sobrescribirán los datos guardados.");
}
renderCatalog();

async function loadSongs() {
  try {
    builtInSongs = await loadPublishedCatalog();
    builtInSongsLoaded = true;
    renderCatalog();
    $("export-catalog").disabled = !catalogAvailable;
  } catch (err) {
    console.error("No se pudo cargar el repertorio publicado:", err);
    $("published-error").textContent = `No se han podido cargar las canciones publicadas. Recarga la página. ${err.message}`;
    $("published-error").hidden = false;
  } finally {
    $("catalog-loading").hidden = true;
  }
}
loadSongs();

function renderSong() {
  for (const key of keys.values()) key.classList.remove("target");
  const next = $("next-notes");
  next.replaceChildren();
  $("song-manual").hidden = !songPlaying || song.expected === null;
  if (!songPlaying) return;
  updateStaff();

  $("falling-notes").dataset.empty = "false";
  if (!fallingNotes.length) {
    song.notes.forEach((midi) => {
      const item = document.createElement("span");
      item.className = "falling-note";
      item.textContent = midiName(midi);
      item.style.left = `${positions.get(midi)}%`;
      $("falling-notes").append(item);
      fallingNotes.push(item);
    });
  }
  fallingNotes.forEach((item, index) => {
    item.style.bottom = `${(index - song.index) * 36}px`;
    item.classList.toggle("current", index === song.index);
  });

  if (song.expected === null) {
    $("song-progress").textContent = "Canción terminada";
    $("song-prompt").textContent = "¡Lo has conseguido!";
    $("song-note").textContent = "★";
    $("song-message").textContent = "¡Enhorabuena!";
    $("song-start").textContent = "Tocar otra vez";
    return;
  }

  $("song-progress").textContent = `${song.index + 1} / ${song.notes.length}`;
  $("song-prompt").textContent = "Toca";
  $("song-note").textContent = midiName(song.expected);
  $("song-message").textContent = song.blockedMidi === song.expected
    ? "Suelta y vuelve a tocar la misma nota"
    : "Te espero";
  keys.get(song.expected)?.classList.add("target");
  next.textContent = song.notes.slice(song.index + 1, song.index + 5).map(midiName).join(", ");
  $("song-start").textContent = "Volver al principio";
}

function showNote(pitch, frequency) {
  if (currentMidi !== null) keys.get(currentMidi)?.classList.remove("active");
  currentMidi = pitch?.midi ?? null;
  if (!pitch) {
    note.textContent = "—";
    detail.textContent = "Escuchando… toca una nota";
    return;
  }
  keys.get(currentMidi)?.classList.add("active");
  note.textContent = pitch.name;
  const cents = pitch.cents === 0 ? "afinada" : `${Math.abs(pitch.cents)} cents ${pitch.cents > 0 ? "alta" : "baja"}`;
  detail.textContent = `${frequency.toFixed(1)} Hz · ${cents}${keys.has(currentMidi) ? "" : " · fuera del teclado mostrado"}`;
}

function stop(message = "Micrófono apagado") {
  generation++;
  cancelAnimationFrame(frame);
  if (stream) stream.getTracks().forEach((track) => track.stop());
  stream = null;
  if (context) {
    context.close().catch((err) => console.error("No se pudo cerrar el audio:", err));
    context = null;
  }
  candidate = null;
  candidateCount = 0;
  silenceCount = 0;
  lastAnalysis = 0;
  currentLevel = 0;
  showNote(null);
  detail.textContent = "Pulsa «Encender micrófono» para empezar";
  level.value = 0;
  toggle.disabled = false;
  toggle.textContent = "Encender micrófono";
  status.textContent = message;
  status.classList.remove("listening");
}

function errorMessage(err) {
  if (!window.isSecureContext) return "El micrófono necesita HTTPS o localhost. Una dirección HTTP con la IP del ordenador no es suficiente.";
  if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") return "Permiso denegado. Permite el micrófono en la configuración del navegador y vuelve a intentarlo.";
  if (err.name === "NotFoundError") return "No se ha encontrado ningún micrófono disponible.";
  if (err.name === "NotReadableError") return "No se puede utilizar el micrófono. Comprueba si otra aplicación lo está usando.";
  return `No se pudo iniciar el micrófono: ${err.message || err.name || "error desconocido"}.`;
}

async function start() {
  const run = ++generation;
  toggle.disabled = true;
  status.textContent = "Solicitando micrófono…";
  error.hidden = true;
  try {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      throw new Error("Este navegador no permite acceder al micrófono en esta página.");
    }
    const newStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      video: false
    });
    if (run !== generation) {
      newStream.getTracks().forEach((track) => track.stop());
      return;
    }
    stream = newStream;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) throw new Error("Este navegador no admite Web Audio.");
    context = new AudioContext();
    await context.resume();
    if (run !== generation) return;
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    stream.getAudioTracks()[0].addEventListener("ended", () => {
      if (run !== generation) return;
      stop("Micrófono desconectado");
      error.textContent = "El micrófono se ha desconectado. Vuelve a encenderlo.";
      error.hidden = false;
    });
    toggle.textContent = "Apagar micrófono";
    toggle.disabled = false;
    status.textContent = "Escuchando";
    status.classList.add("listening");
    showNote(null);

    function tick(time) {
      if (run !== generation) return;
      if (time - lastAnalysis >= 70) {
        lastAnalysis = time;
        analyser.getFloatTimeDomainData(samples);
        currentLevel = rms(samples);
        level.value = currentLevel;
        const noiseThreshold = Number(threshold.value) / 100;
        const frequency = detectPitch(samples, context.sampleRate, noiseThreshold);
        if (frequency !== null) {
          const pitch = describePitch(frequency);
          silenceCount = 0;
          candidateCount = candidate === pitch.midi ? candidateCount + 1 : 1;
          candidate = pitch.midi;
          if (candidateCount >= 2) showNote(pitch, frequency);
        } else {
          candidate = null;
          candidateCount = 0;
          if (++silenceCount >= 3 && currentMidi !== null) showNote(null);
        }
        if (songPlaying) {
          const previousBlock = song.blockedMidi;
          const stableMidi = candidateCount >= 2 ? candidate : null;
          const advanced = song.observe(stableMidi, currentLevel, time, noiseThreshold);
          if (advanced || previousBlock !== song.blockedMidi) renderSong();
        }
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  } catch (err) {
    if (run !== generation) return;
    console.error("Error al iniciar el micrófono:", err);
    const message = errorMessage(err);
    stop("No se pudo escuchar");
    error.textContent = message;
    error.hidden = false;
  }
}

$("song-start").addEventListener("click", () => {
  songPlaying = true;
  song.reset(candidate ?? currentMidi, currentLevel, performance.now());
  renderSong();
});
$("show-staff").addEventListener("change", (event) => {
  const enabled = event.target.checked;
  $("staff-panel").hidden = !enabled;
  document.querySelector("main").classList.toggle("staff-enabled", enabled);
  updateStaff();
});
$("show-falling").addEventListener("change", (event) => {
  $("falling-notes").hidden = !event.target.checked;
});
for (const id of ["staff-overlap", "staff-scroll"]) {
  $(id).addEventListener("change", () => {
    $("staff-mode-hint").textContent = $("staff-scroll").checked
      ? "Las notas se desplazan al tocar; no hay ritmo obligatorio."
      : "Las 3 sombreadas pasan al siguiente bloque.";
    updateStaff();
  });
}
$("back-to-songs").addEventListener("click", () => {
  songPlaying = false;
  stop();
  $("song-view").hidden = true;
  $("detector-view").hidden = true;
  $("instructions").hidden = true;
  $("song-picker").hidden = false;
  document.querySelector("main").classList.remove("staff-enabled");
  $("picker-title").focus();
});
$("song-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!catalogAvailable) return;
  try {
    const title = $("new-title").value.trim();
    const notes = parseNotes($("new-notes").value);
    const [item] = validateCustomSongs([{ title, notes }]);
    if (saveCustomSongs([...customSongs, item])) {
      renderCatalog();
      event.target.reset();
      catalogMessage(`«${item.title}» se ha añadido en este navegador.`);
    }
  } catch (err) {
    catalogMessage(err.message);
  }
});
$("export-catalog").addEventListener("click", () => {
  if (!builtInSongsLoaded || !catalogAvailable) return;
  try {
    const catalog = exportCatalog([...builtInSongs, ...customSongs]);
    const blob = new Blob([`${JSON.stringify(catalog, null, 2)}\n`], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "canciones.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    catalogMessage("Repertorio exportado.");
  } catch (err) {
    console.error("No se pudo exportar el repertorio:", err);
    catalogMessage(`No se ha podido exportar el repertorio: ${err.message}`);
  }
});
$("song-manual").addEventListener("click", () => {
  song.advance(candidate ?? currentMidi, currentLevel, performance.now());
  renderSong();
});
toggle.addEventListener("click", () => {
  if (stream) stop();
  else start();
});
threshold.addEventListener("input", () => {
  $("threshold-value").textContent = `${Number(threshold.value).toFixed(1).replace(".", ",")} %`;
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && (stream || toggle.disabled)) stop("Micrófono apagado al salir");
});
window.addEventListener("pagehide", () => stop());
