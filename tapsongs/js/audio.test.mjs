import test from "node:test";
import assert from "node:assert/strict";
import { Tone, bindHold } from "./shared.mjs";

function fakeAudio(t, suspended = false) {
  const original = globalThis.AudioContext;
  class Audio {
    constructor() {
      this.state = suspended ? "suspended" : "running";
      this.currentTime = 1;
      this.destination = {};
      this.oscillators = [];
      this.gains = [];
    }
    resume() {
      return new Promise((resolve) => {
        this.finishResume = () => { this.state = "running"; resolve(); };
      });
    }
    createOscillator() {
      const oscillator = {
        frequency: { value: 0 }, starts: 0, stops: 0,
        connect() {}, disconnect() {},
        start() { this.starts++; },
        stop() { this.stops++; },
      };
      this.oscillators.push(oscillator);
      return oscillator;
    }
    createGain() {
      const gain = {
        connect() {}, disconnect() {},
        gain: {
          value: 0,
          setValueAtTime(value) { this.value = value; },
          linearRampToValueAtTime(value) { this.value = value; },
          setTargetAtTime(value) { this.value = value; },
          cancelScheduledValues() {},
        },
      };
      this.gains.push(gain);
      return gain;
    }
  }
  globalThis.AudioContext = Audio;
  t.after(() => {
    if (original === undefined) delete globalThis.AudioContext;
    else globalThis.AudioContext = original;
  });
}

test("soltar mientras el audio se activa no deja una nota sonando", async (t) => {
  fakeAudio(t, true);
  const tone = new Tone();
  const pending = tone.play("DO4");
  tone.stop();
  tone.context.finishResume();
  assert.equal(await pending, false);
  assert.equal(tone.context.oscillators.length, 0);
  assert.equal(tone.voice, null);
});

test("las notas repetidas se reatacan y al soltar se detiene el oscilador", async (t) => {
  fakeAudio(t);
  const tone = new Tone(35);
  assert.equal(await tone.play("LA4"), true);
  const first = tone.context.oscillators[0];
  assert.equal(first.frequency.value, 440);
  assert.equal(first.starts, 1);
  assert.ok(tone.voice.gain.gain.value >= 2.5 * .105);
  assert.equal(await tone.play("LA4"), true);
  assert.equal(first.stops, 1);
  assert.equal(tone.context.oscillators.length, 2);
  tone.setVolume(50);
  assert.equal(tone.voice.gain.gain.value, .4);
  const second = tone.context.oscillators[1];
  tone.stop();
  tone.stop();
  assert.equal(second.stops, 1);
  assert.equal(tone.voice, null);
});

test("el volumen inicial es audible y el control permite silencio y máximo sin saturar", async (t) => {
  fakeAudio(t);
  const tone = new Tone();
  await tone.play("DO4");
  assert.ok(tone.voice.gain.gain.value >= .5);
  tone.setVolume(100);
  assert.equal(tone.voice.gain.gain.value, .8);
  tone.setVolume(0);
  assert.equal(tone.voice.gain.gain.value, 0);
  tone.stop();
});

test("cada sonido crea las formas de onda esperadas y detiene todos sus componentes", async (t) => {
  fakeAudio(t);
  const tone = new Tone(35);
  for (const [tune, types] of [
    ["senoidal", ["sine"]],
    ["triangular", ["triangle"]],
    ["cuadrada", ["square"]],
    ["sierra", ["sawtooth"]],
    ["mixto", ["sine", "sine", "sine"]],
    ["campana", ["sine", "sine", "sine"]],
  ]) {
    tone.setTune(tune);
    await tone.play("LA4");
    const oscillators = tone.voice.oscillators;
    assert.deepEqual(oscillators.map((item) => item.type), types);
    assert.equal(oscillators[0].frequency.value, 440);
    tone.stop();
    assert.ok(oscillators.every((item) => item.stops === 1));
  }
  assert.throws(() => tone.setTune("desconocido"), /Sonido no válido/);
});

test("mantener una tecla no avanza repetidamente y cancelar un puntero silencia", async (t) => {
  const previousWindow = globalThis.window;
  const previousDocument = globalThis.document;
  globalThis.window = new EventTarget();
  globalThis.document = new EventTarget();
  t.after(() => {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  });
  const button = new EventTarget();
  button.classList = { remove() {} };
  button.focus = () => {};
  button.setPointerCapture = () => {};
  let starts = 0;
  let stops = 0;
  bindHold(button, async (isHeld) => {
    assert.equal(isHeld(), true);
    starts++;
  }, () => { stops++; });
  function emit(type, properties) {
    const event = new Event(type, { cancelable: true });
    Object.assign(event, properties);
    button.dispatchEvent(event);
  }
  emit("keydown", { code: "Space", repeat: false });
  emit("keydown", { code: "Space", repeat: true });
  emit("keydown", { code: "Enter", repeat: false });
  assert.equal(starts, 1);
  emit("keyup", { code: "Space" });
  assert.equal(stops, 1);
  emit("pointerdown", { isPrimary: true, button: 0, pointerId: 1 });
  emit("pointerdown", { isPrimary: false, button: 0, pointerId: 2 });
  assert.equal(starts, 2);
  emit("pointercancel", { pointerId: 1 });
  emit("lostpointercapture", { pointerId: 1 });
  assert.equal(stops, 2);
  emit("keydown", { code: "Enter", repeat: false });
  globalThis.window.dispatchEvent(new Event("blur"));
  assert.equal(stops, 3);
  await Promise.resolve();
});
