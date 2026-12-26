import { test } from "node:test";
import assert from "node:assert/strict";
import { Cancion, ESTRELLITA } from "./cancion.mjs";
import { BUILT_IN_SONGS, parseNotes, validateCustomSongs } from "./repertorio.mjs";

test("admite notas escritas con distintas separaciones y alteraciones", () => {
  assert.deepEqual(parseNotes("do4, FA#4; Sib4\nDO6"), [60, 66, 70, 84]);
});

test("rechaza canciones vacías, notas inválidas y notas fuera del teclado", () => {
  assert.throws(() => parseNotes("  "), /al menos una nota/);
  assert.throws(() => parseNotes("DO4 PIANO4"), /PIANO4/);
  assert.throws(() => parseNotes("DO4 SI6"), /fuera del teclado/);
  assert.throws(() => parseNotes("DOb4"), /fuera del teclado/);
  assert.throws(() => parseNotes("DO4 ".repeat(401)), /máximo 400/);
});

test("valida canciones guardadas antes de utilizarlas", () => {
  assert.deepEqual(validateCustomSongs([{ title: " Mi canción ", notes: [60, 70, 84] }]),
    [{ title: "Mi canción", notes: [60, 70, 84] }]);
  assert.throws(() => validateCustomSongs([{ title: "", notes: [60] }]), /no válidos/);
  assert.throws(() => validateCustomSongs([{ title: "Canción", notes: [85] }]), /no válidos/);
  assert.throws(() => validateCustomSongs({}), /no es una lista/);
});

test("el repertorio incluye las canciones solicitadas con notas en el teclado", () => {
  assert.deepEqual(BUILT_IN_SONGS.map((item) => item.title), ["Estrellita", "Cumpleaños feliz", "Noche de paz", "Probar todas las teclas"]);
  assert.ok(BUILT_IN_SONGS.every((item) => item.notes.length && item.notes.every((midi) => midi >= 60 && midi <= 84)));
  assert.deepEqual(BUILT_IN_SONGS[1].notes.slice(0, 6), [67, 67, 69, 67, 72, 71]);
  assert.deepEqual(BUILT_IN_SONGS[2].notes.slice(0, 4), [67, 69, 67, 64]);
});

test("el ejercicio recorre todas las teclas de DO6 a DO4, incluyendo las negras", () => {
  const exercise = BUILT_IN_SONGS.find((item) => item.title === "Probar todas las teclas");
  assert.deepEqual(exercise.notes, Array.from({ length: 25 }, (_, index) => 84 - index));
});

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
