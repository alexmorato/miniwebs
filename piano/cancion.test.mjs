import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Cancion } from "./cancion.mjs";
import { exportCatalog, loadPublishedCatalog, parseNotes, validateCustomSongs, validatePublishedCatalog } from "./repertorio.mjs";

const originalCatalog = JSON.parse(await readFile(new URL("./canciones.json", import.meta.url), "utf8"));
const builtInSongs = validatePublishedCatalog(originalCatalog);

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
  assert.deepEqual(builtInSongs.map((item) => item.title), ["Estrellita", "Cumpleaños feliz", "Noche de paz", "Jingle bells", "We wish you a merry Christmas", "Deck the halls", "Rudolf el reno", "La marimorena", "Los peces en el río", "Mi burrito sabanero", "Probar todas las teclas"]);
  assert.deepEqual(builtInSongs[0].notes, [
    60, 60, 67, 67, 69, 69, 67, 65, 65, 64, 64, 62, 62, 60,
    67, 67, 65, 65, 64, 64, 62, 67, 67, 65, 65, 64, 64, 62,
    60, 60, 67, 67, 69, 69, 67, 65, 65, 64, 64, 62, 62, 60
  ]);
  assert.deepEqual(builtInSongs[1].notes, parseNotes("SOL4 SOL4 LA4 SOL4 DO5 SI4 SOL4 SOL4 LA4 SOL4 RE5 DO5 SOL4 SOL4 SOL5 MI5 DO5 SI4 LA4 FA5 FA5 MI5 DO5 RE5 DO5"));
  assert.deepEqual(builtInSongs[2].notes, parseNotes("SOL4 LA4 SOL4 MI4 SOL4 LA4 SOL4 MI4 RE5 RE5 SI4 DO5 DO5 SOL4 LA4 LA4 DO5 SI4 LA4 SOL4 LA4 SOL4 MI4 LA4 LA4 DO5 SI4 LA4 SOL4 LA4 SOL4 MI4 RE5 RE5 FA5 RE5 SI4 DO5 MI5 DO5 SOL4 MI4 SOL4 FA4 RE4 DO4"));
  assert.deepEqual(builtInSongs[3].notes, parseNotes(`
    MI4 MI4 MI4 MI4 MI4 MI4
    MI4 SOL4 DO4 RE4 MI4
    FA4 FA4 FA4 FA4 FA4 MI4 MI4
    MI4 RE4 RE4 MI4 RE4 SOL4
    MI4 MI4 MI4 MI4 MI4 MI4
    MI4 SOL4 DO4 RE4 MI4
    FA4 FA4 FA4 FA4 FA4 MI4 MI4
    SOL4 SOL4 FA4 RE4 DO4
  `));
  assert.deepEqual(builtInSongs[4].notes, parseNotes(`
    RE4 SOL4 SOL4 LA4 SOL4 FA#4 MI4 MI4
    MI4 LA4 LA4 SI4 LA4 SOL4 FA#4 RE4
    RE4 SI4 SI4 DO5 SI4 LA4 SOL4 MI4 RE4 RE4 MI4 LA4 FA#4 SOL4
    RE4 SOL4 SOL4 SOL4 FA#4 FA#4 SOL4 FA#4 MI4 RE4
    LA4 SI4 LA4 SOL4 RE5 RE5 MI4 MI4 MI4 LA4 FA#4 SOL4
  `));
  assert.deepEqual(builtInSongs[5].notes, parseNotes(`
    RE5 DO5 SI4 LA4 SOL4 LA4 SI4 SOL4
    LA4 SI4 DO5 LA4 SI4 LA4 SOL4 FA#4 SOL4
    RE5 DO5 SI4 LA4 SOL4 LA4 SI4 SOL4
    LA4 SI4 DO5 LA4 SI4 LA4 SOL4 FA#4 SOL4
  `));
  assert.deepEqual(builtInSongs[6].notes, parseNotes(`
    SOL5 LA5 SOL5 MI5 DO6 LA5 SOL5
    SOL5 LA5 SOL5 LA5 SOL5 DO6 SI5
    FA5 SOL5 FA5 RE5 SI4 LA4 SOL4
    SOL5 LA5 SOL5 LA5 SOL5 LA5 MI5
  `));
  const marimorenaChorus = parseNotes(`
    DO4 DO4 DO4 RE4 MI4 MI4 SOL4 SOL4 SOL4 SOL4 FA4 RE4
    FA4 FA4 MI4 FA4 SOL4 LA4 SOL4 FA4 MI4 RE4 RE4 DO4
  `);
  const marimorenaVerse = parseNotes(`
    SOL4 DO5 DO5 DO5 DO5 SI4 RE5 DO5
    LA4 SI4 DO5 RE5 DO5 SI4 LA4 SOL4
    SOL4 DO5 SI4 LA4 SI4 LA4 SOL4
    LA4 SOL4 SOL4 SOL4 SOL4 FA4 MI4 RE4 DO4
  `);
  assert.deepEqual(builtInSongs[7].notes, [
    ...marimorenaChorus, ...marimorenaVerse, ...marimorenaChorus, ...marimorenaVerse, ...marimorenaChorus
  ]);
  assert.deepEqual(builtInSongs[8].notes, parseNotes(`
    DO5 DO5 DO5 DO5 SI4 LA4 SI4 LA4 SI4 SOL#4 MI4
    RE5 RE5 RE5 RE5 DO5 SI4 DO5 SI4 DO5 SI4 LA4
    DO5 DO5 DO5 DO5 SI4 LA4 SI4 LA4 SI4 SOL#4 MI4
    RE5 RE5 RE5 RE5 DO5 SI4 DO5 SI4 DO5 SI4 LA4
    LA4 SI4 DO5 DO5 DO5 DO5 DO5 DO5
    DO5 RE5 DO5 RE5 DO5 SI4 SI4
    SI4 DO5 RE5 DO5 RE5 DO5 SI4 SI4
    LA4 SOL#4 LA4 SI4 DO5 LA4 LA4
    DO5 DO5 DO5 DO5 DO5 DO5 RE5 DO5 RE5 DO5 SI4
    DO5 RE5 DO5 RE5 DO5 SI4 SI4 LA4 SOL#4 LA4 SI4 DO5 LA4
  `));
  const burritoVerse = parseNotes(`
    SOL4 SOL4 SOL4 SOL4 SOL4 SOL4 SOL4 DO5 DO5
    DO5 DO5 LA4 LA4 SOL4 LA4 SI4
  `);
  const burritoChorus = parseNotes(`
    SOL4 SOL4 SOL4 SOL4 SOL4 SOL4
    SI4 SI4 LA4 LA4 SOL4 FA#4 SOL4
  `);
  const burritoEnding = parseNotes(`
    SI4 SI4 SI4 SI4 LA4 LA4 SOL4 SOL4
    SI4 SI4 SI4 SI4 LA4 LA4 SOL4
    SOL4 SOL4 SOL4 SOL4 SOL4 SOL4 SI4 SOL4
    FA#4 SI4 LA4 SOL4 FA#4 LA4 SOL4
  `);
  const burritoSection = [...burritoVerse, ...burritoVerse, ...burritoChorus, ...burritoChorus];
  assert.deepEqual(builtInSongs[9].notes, [
    ...burritoSection, ...burritoSection, ...burritoSection, ...burritoEnding, ...burritoEnding
  ]);
});

test("el ejercicio recorre todas las teclas de DO6 a DO4, incluyendo las negras", () => {
  const exercise = builtInSongs.find((item) => item.title === "Probar todas las teclas");
  assert.deepEqual(exercise.notes, Array.from({ length: 25 }, (_, index) => 84 - index));
});

test("valida el formato JSON y no acepta varias notas en un elemento", () => {
  assert.throws(() => validatePublishedCatalog({ version: 2, songs: [] }), /version/);
  assert.throws(() => validatePublishedCatalog({ version: 1, songs: [{ title: "X", notes: [60] }] }), /lista de textos/);
  assert.throws(() => validatePublishedCatalog({ version: 1, songs: [{ title: "X", notes: ["DO4 RE4", "MI4"] }] }), /una sola nota/);
  assert.throws(() => validatePublishedCatalog({ version: 1, songs: [{ title: "X", notes: ["DO4", ""] }] }), /al menos una nota/);
});

test("exporta canciones publicadas y personales en un JSON reutilizable", () => {
  const songs = [...builtInSongs, { title: "Personal", notes: [60, 70, 84] }];
  const exported = exportCatalog(songs);
  assert.deepEqual(exported.songs.at(-1), { title: "Personal", notes: ["DO4", "LA#4", "DO6"] });
  assert.deepEqual(validatePublishedCatalog(exported), songs);
});

test("comunica un fallo de carga del JSON publicado", async () => {
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => ({ ok: false, status: 404 });
    await assert.rejects(loadPublishedCatalog(), /canciones.json \(404\)/);
  } finally {
    globalThis.fetch = originalFetch;
  }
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
  const notes = builtInSongs[0].notes;
  const song = new Cancion(notes);
  assert.equal(notes.length, 42);
  for (const midi of notes) {
    song.advance(midi, 0.1, 0);
  }
  assert.equal(song.index, 42);
  assert.equal(song.expected, null);
  assert.equal(song.advance(null, 0, 0), false);
});
