import { CATALOG_KEY, SESSION_KEY, DEFAULT_VOLUME, defaultSession, validateSession, validateCatalog, parseNote } from "./core.mjs";

const MAX_GAIN = .8;

export function reportError(error) {
  console.error("TapSongs:", error);
  const status = document.getElementById("status");
  status.textContent = error instanceof Error ? error.message : String(error);
}

export function readStored(key) {
  const raw = localStorage.getItem(key);
  return raw === null ? null : JSON.parse(raw);
}

export function writeStored(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export async function originalCatalog() {
  const response = await fetch(new URL("../songs.json", import.meta.url), { cache: "no-store" });
  if (!response.ok) throw new Error(`No se pudo cargar songs.json (${response.status}).`);
  return validateCatalog(await response.json());
}

export async function loadCatalog() {
  const stored = readStored(CATALOG_KEY);
  return stored === null ? originalCatalog() : validateCatalog(stored);
}

export function loadSession() {
  try {
    const stored = readStored(SESSION_KEY);
    return stored === null ? defaultSession() : validateSession(stored);
  } catch (error) {
    reportError(error);
    return defaultSession();
  }
}

export function saveSession(session) {
  try {
    writeStored(SESSION_KEY, validateSession(session));
    return true;
  } catch (error) {
    reportError(error);
    return false;
  }
}

export class Tone {
  constructor(volume = DEFAULT_VOLUME) {
    this.volume = volume;
    this.context = null;
    this.voice = null;
    this.generation = 0;
  }

  async play(note) {
    this.stop();
    const generation = this.generation;
    const { frequency } = parseNote(note);
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) throw new Error("Este navegador no admite Web Audio. Prueba un navegador actualizado.");
    this.context ??= new Audio();
    if (this.context.state !== "running") await this.context.resume();
    if (generation !== this.generation) return false;
    if (this.context.state !== "running") throw new Error("No se pudo activar el audio. Vuelve a pulsar el botón.");
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, this.context.currentTime);
    gain.gain.linearRampToValueAtTime(this.volume / 100 * MAX_GAIN, this.context.currentTime + .02);
    oscillator.connect(gain);
    gain.connect(this.context.destination);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    oscillator.start();
    this.voice = { oscillator, gain };
    return true;
  }

  stop() {
    this.generation++;
    if (!this.voice) return;
    const { oscillator, gain } = this.voice;
    const now = this.context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0, now, .008);
    oscillator.stop(now + .04);
    this.voice = null;
  }

  setVolume(value) {
    this.volume = value;
    if (this.voice) this.voice.gain.gain.setTargetAtTime(value / 100 * MAX_GAIN, this.context.currentTime, .02);
  }
}

export function bindHold(button, start, stop) {
  let pointer = null;
  let key = null;
  function release() {
    if (pointer === null && key === null) return;
    pointer = null;
    key = null;
    button.classList.remove("is-playing");
    stop();
  }
  async function begin() {
    try {
      await start(() => pointer !== null || key !== null);
    } catch (error) {
      release();
      reportError(error);
    }
  }
  button.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || pointer !== null || key !== null || button.disabled) return;
    event.preventDefault();
    button.focus({ preventScroll: true });
    pointer = event.pointerId;
    button.setPointerCapture(pointer);
    void begin();
  });
  button.addEventListener("pointerup", (event) => { if (event.pointerId === pointer) release(); });
  button.addEventListener("pointercancel", (event) => { if (event.pointerId === pointer) release(); });
  button.addEventListener("lostpointercapture", (event) => { if (event.pointerId === pointer) release(); });
  button.addEventListener("keydown", (event) => {
    if (event.code !== "Space" && event.code !== "Enter") return;
    event.preventDefault();
    if (event.repeat || pointer !== null || key !== null || button.disabled) return;
    key = event.code;
    void begin();
  });
  button.addEventListener("keyup", (event) => {
    if (event.code !== "Space" && event.code !== "Enter") return;
    event.preventDefault();
    if (event.code === key) release();
  });
  button.addEventListener("contextmenu", (event) => event.preventDefault());
  button.addEventListener("blur", release);
  window.addEventListener("blur", release);
  window.addEventListener("pagehide", release);
  document.addEventListener("visibilitychange", () => { if (document.hidden) release(); });
  return release;
}

export function setupVolume(tone, session) {
  const slider = document.getElementById("volume");
  const output = document.getElementById("volume-value");
  slider.value = String(session.volume);
  output.value = `${session.volume}%`;
  slider.addEventListener("input", () => {
    session.volume = Number(slider.value);
    output.value = `${session.volume}%`;
    tone.setVolume(session.volume);
    saveSession(session);
  });
}
