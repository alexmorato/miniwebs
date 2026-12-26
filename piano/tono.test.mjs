import { test } from "node:test";
import assert from "node:assert/strict";
import { detectPitch, describePitch } from "./tono.mjs";

function tone(frequency, sampleRate = 48000, harmonic = 0) {
  return Float32Array.from({ length: 2048 }, (_, i) =>
    0.1 * (Math.sin(2 * Math.PI * frequency * i / sampleRate) +
      harmonic * Math.sin(4 * Math.PI * frequency * i / sampleRate)));
}

test("reconoce notas centrales y sus octavas", () => {
  for (const [frequency, expected] of [[130.81, "DO3"], [261.63, "DO4"], [440, "LA4"], [523.25, "DO5"], [987.77, "SI5"]]) {
    const actual = detectPitch(tone(frequency), 48000);
    assert.ok(actual !== null && Math.abs(actual - frequency) < 2, `${frequency}: ${actual}`);
    assert.equal(describePitch(actual).name, expected);
  }
});

test("distingue todas las notas del teclado mostrado, incluidos los sostenidos", () => {
  for (let midi = 60; midi <= 84; midi++) {
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    const actual = detectPitch(tone(frequency), 48000);
    assert.ok(actual !== null, `No se detectó MIDI ${midi}`);
    assert.equal(describePitch(actual).midi, midi);
  }
});

test("reconoce un tono con armónicos a otra frecuencia de muestreo", () => {
  const actual = detectPitch(tone(329.63, 44100, 0.7), 44100);
  assert.ok(actual !== null);
  assert.equal(describePitch(actual).name, "MI4");
});

test("no da una nota para silencio o ruido por debajo del umbral", () => {
  assert.equal(detectPitch(new Float32Array(2048), 48000), null);
  assert.equal(detectPitch(tone(440), 48000, 0.2), null);
});

test("ignora ruido no periódico por encima del umbral", () => {
  let seed = 12345;
  const noise = Float32Array.from({ length: 2048 }, () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return (seed / 0x100000000 - 0.5) * 0.2;
  });
  assert.equal(detectPitch(noise, 48000), null);
});
