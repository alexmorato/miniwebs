import { detectPitch, describePitch, rms } from "./tono.mjs";

const $ = (id) => document.getElementById(id);
const toggle = $("toggle");
const status = $("status");
const note = $("note");
const detail = $("detail");
const level = $("level");
const error = $("error");
const threshold = $("threshold");
const keys = new Map();
let stream = null;
let context = null;
let frame = 0;
let generation = 0;
let lastAnalysis = 0;
let candidate = null;
let candidateCount = 0;
let silenceCount = 0;
let currentMidi = null;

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
    whiteCount++;
  } else if (blackNotes.has(pitch)) {
    key.classList.add("black");
    key.style.left = `${whiteCount / 15 * 100}%`;
  }
  keys.set(midi, key);
  $("keyboard").append(key);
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
        level.value = rms(samples);
        const frequency = detectPitch(samples, context.sampleRate, Number(threshold.value) / 100);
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
