import { CATALOG_KEY, SESSION_KEY, DEFAULT_VOLUME, defaultSession, validateSession, validateCatalog, parseNote } from "./core.mjs";

const MAX_GAIN = .8;
export const TUNE_KEY = "tapsongs.tune.v1";
export const DEFAULT_TUNE = "cuadrada";
export const TUNES = ["senoidal", "triangular", "cuadrada", "sierra", "mixto", "campana"];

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

export function loadTune() {
  try {
    const stored = readStored(TUNE_KEY);
    if (stored === null) return DEFAULT_TUNE;
    if (!TUNES.includes(stored)) throw new Error("El sonido guardado no es válido. Selecciona otro sonido.");
    return stored;
  } catch (error) {
    reportError(error);
    return DEFAULT_TUNE;
  }
}

export function saveTune(value) {
  try {
    if (!TUNES.includes(value)) throw new Error(`Sonido no válido: "${value}".`);
    writeStored(TUNE_KEY, value);
    return true;
  } catch (error) {
    reportError(error);
    return false;
  }
}

export class Tone {
  constructor(volume = DEFAULT_VOLUME, tune = "senoidal") {
    this.volume = volume;
    this.setTune(tune);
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
    const gain = this.context.createGain();
    const now = this.context.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(this.volume / 100 * MAX_GAIN, now + .02);
    gain.connect(this.context.destination);
    const components = this.tune === "mixto"
      ? [{ ratio: 1, weight: .7 }, { ratio: 2, weight: .2 }, { ratio: 3, weight: .1 }]
      : this.tune === "campana"
        ? [{ ratio: 1, weight: .7 }, { ratio: 2.01, weight: .2 }, { ratio: 3.98, weight: .1 }]
        : [{ ratio: 1, weight: 1 }];
    const types = { senoidal: "sine", triangular: "triangle", cuadrada: "square", sierra: "sawtooth", mixto: "sine", campana: "sine" };
    let remaining = components.length;
    const oscillators = components.map(({ ratio, weight }, index) => {
      const oscillator = this.context.createOscillator();
      const partGain = this.context.createGain();
      oscillator.type = types[this.tune];
      oscillator.frequency.value = frequency * ratio;
      partGain.gain.setValueAtTime(weight, now);
      if (this.tune === "campana") partGain.gain.setTargetAtTime(0, now + .02, index === 0 ? 2 : .8);
      oscillator.connect(partGain);
      partGain.connect(gain);
      oscillator.onended = () => {
        oscillator.disconnect();
        partGain.disconnect();
        if (--remaining === 0) gain.disconnect();
      };
      oscillator.start();
      return oscillator;
    });
    this.voice = { oscillators, gain };
    return true;
  }

  stop() {
    this.generation++;
    if (!this.voice) return;
    const { oscillators, gain } = this.voice;
    const now = this.context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0, now, .008);
    for (const oscillator of oscillators) oscillator.stop(now + .04);
    this.voice = null;
  }

  setVolume(value) {
    this.volume = value;
    if (this.voice) this.voice.gain.gain.setTargetAtTime(value / 100 * MAX_GAIN, this.context.currentTime, .02);
  }

  setTune(value) {
    if (!TUNES.includes(value)) throw new Error(`Sonido no válido: "${value}".`);
    this.tune = value;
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
