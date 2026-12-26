import { detectPitch, describePitch, rms } from "./tono.mjs";
import { Cancion } from "./cancion.mjs";

const $ = (id) => document.getElementById(id);
const toggle = $("toggle");
const status = $("status");
const note = $("note");
const detail = $("detail");
const level = $("level");
const error = $("error");
const threshold = $("threshold");
const keys = new Map();
const positions = new Map();
const song = new Cancion();
const fallingNotes = [];
let songPlaying = false;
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
    key.style.left = `${whiteCount / 15 * 100}%`;
    positions.set(midi, whiteCount / 15 * 100);
  }
  keys.set(midi, key);
  $("keyboard").append(key);
}

function midiName(midi) {
  return describePitch(440 * 2 ** ((midi - 69) / 12)).name;
}

function renderSong() {
  for (const key of keys.values()) key.classList.remove("target");
  const next = $("next-notes");
  next.replaceChildren();
  $("song-manual").hidden = !songPlaying || song.expected === null;
  if (!songPlaying) return;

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
