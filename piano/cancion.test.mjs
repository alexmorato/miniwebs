import { test } from "node:test";
import assert from "node:assert/strict";
import { Cancion, ESTRELLITA } from "./cancion.mjs";

test("espera la nota correcta y no repite una nota sostenida", () => {
  const song = new Cancion([60, 60, 67]);
  assert.equal(song.observe(62, 0.1, 0, 0.008), false);
  assert.equal(song.observe(60, 0.1, 100, 0.008), true);
  assert.equal(song.observe(60, 0.1, 400, 0.008), false);
  assert.equal(song.index, 1);
  assert.equal(song.observe(null, 0.001, 500, 0.008), false);
  assert.equal(song.observe(null, 0.001, 570, 0.008), false);
  assert.equal(song.observe(60, 0.1, 650, 0.008), true);
  assert.equal(song.observe(67, 0.1, 750, 0.008), true);
  assert.equal(song.expected, null);
  assert.equal(song.observe(67, 0.1, 850, 0.008), false);
});

test("un nuevo ataque tras decaer el sonido permite repetir sin silencio completo", () => {
  const song = new Cancion([60, 60]);
  song.observe(60, 0.1, 100, 0.008);
  assert.equal(song.observe(60, 0.04, 250, 0.008), false);
  assert.equal(song.observe(60, 0.09, 320, 0.008), true);
  assert.equal(song.expected, null);
});

test("avanzar manualmente bloquea el sonido actual y reiniciar vuelve al principio", () => {
  const song = new Cancion([60, 60, 67]);
  assert.equal(song.advance(60, 0.1, 100), true);
  assert.equal(song.observe(60, 0.1, 400, 0.008), false);
  song.reset(60, 0.1, 500);
  assert.equal(song.expected, 60);
  assert.equal(song.observe(60, 0.1, 800, 0.008), false);
  assert.equal(song.observe(67, 0.1, 900, 0.008), false);
  assert.equal(song.observe(60, 0.1, 1000, 0.008), true);
});

test("la melodía completa termina tras todas sus notas", () => {
  const song = new Cancion();
  assert.equal(ESTRELLITA.length, 42);
  for (const midi of ESTRELLITA) {
    song.advance(midi, 0.1, 0);
  }
  assert.equal(song.index, 42);
  assert.equal(song.expected, null);
  assert.equal(song.advance(null, 0, 0), false);
});
