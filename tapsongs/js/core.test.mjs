import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parseNote, validateCatalog, validateSession, sequenceFor, nextIndex, carouselFor, PITCHES } from "./core.mjs";

test("las notas respetan la afinación, las octavas y los bemoles", () => {
  assert.equal(parseNote("LA4").frequency, 440);
  assert.equal(parseNote("DO5").frequency, parseNote("DO4").frequency * 2);
  assert.equal(parseNote("REb4").frequency, parseNote("DO#4").frequency);
  assert.equal(parseNote(" sol#4 ").name, "SOL#4");
  for (const invalid of ["DO", "DO↑", "LA7", "SI#6", "DOb2", "", null]) {
    assert.throws(() => parseNote(invalid));
  }
  for (let octave = 2; octave <= 6; octave++) {
    for (const pitch of PITCHES) assert.ok(parseNote(`${pitch}${octave}`).frequency > 0);
  }
});

test("Marimorena conserva las secuencias suministradas y no contiene letras", async () => {
  const raw = JSON.parse(await readFile(new URL("../songs.json", import.meta.url), "utf8"));
  const catalog = validateCatalog(raw);
  assert.deepEqual(catalog, raw);
  const song = catalog.songs[0];
  assert.equal(song.sections[0].notes.join(" "), "DO4 DO4 DO4 RE4 MI4 MI4 SOL4 SOL4 SOL4 SOL4 FA4 RE4 FA4 FA4 MI4 FA4 SOL4 LA4 SOL4 FA4 MI4 RE4 RE4 DO4");
  assert.equal(song.sections[1].notes.join(" "), "SOL4 DO5 DO5 DO5 DO5 SI4 RE5 DO5 LA4 SI4 DO5 RE5 DO5 SI4 LA4 SOL4 SOL4 DO5 SI4 LA4 SI4 LA4 SOL4 LA4 SOL4 SOL4 SOL4 SOL4 FA4 MI4 RE4 DO4");
  const sequence = sequenceFor(song);
  assert.equal(sequence.length, 56);
  assert.equal(sequence[23].section, "Estribillo");
  assert.equal(sequence[24].section, "Estrofa");
  assert.equal(nextIndex(55, sequence.length), 0);
});

test("Campanas de Belén conserva las notas, los bemoles y la repetición final", async () => {
  const raw = JSON.parse(await readFile(new URL("../songs.json", import.meta.url), "utf8"));
  const song = validateCatalog(raw).songs.find((entry) => entry.id === "campanas-de-belen");
  const verse1 = "FA4 FA4 FA4 FA4 MI4 FA4 SOL4 MI4 DO4 SOL4 SOL4 LA4 SIb4 LA4 SOL4 LA4 SOL4 FA4 FA4 FA4 FA4 FA4 MI4 FA4 SOL4 MI4 DO4 SOL4 SOL4 LA4 SIb4 LA4 SOL4 LA4 SOL4 FA4";
  const chorus = "LA4 DO5 DO5 RE5 DO5 SIb4 RE5 DO5 DO5 RE5 DO5 RE5 MI5 FA5 LA4 RE5 DO5 SIb4 LA4 SOL4 FA4";
  const verse2 = "LA4 SIb4 LA4 SOL4 FA4 DO5 RE5 DO5 SIb4 LA4 DO5 DO5 SI4 SOL4 DO5 SIb4 LA4 SOL4 FA4 LA4 SIb4 LA4 SOL4 FA4 DO5 RE5 DO5 SIb4 LA4 DO5 DO5 SI4 SOL4 DO5 SIb4 LA4 SOL4 FA4";
  assert.deepEqual(song.sections.map((section) => section.notes.join(" ")), [verse1, chorus, verse2, chorus]);
  const sequence = sequenceFor(song);
  assert.equal(sequence.length, 116);
  assert.equal(sequence[36].section, "Estribillo");
  assert.equal(sequence[57].section, "Estrofa 2");
  assert.equal(sequence[95].section, "Estribillo (repetición)");
  assert.equal(nextIndex(115, sequence.length), 0);
});

test("Noche de Paz conserva las siete frases y sus octavas", async () => {
  const raw = JSON.parse(await readFile(new URL("../songs.json", import.meta.url), "utf8"));
  const song = validateCatalog(raw).songs.find((entry) => entry.id === "noche-de-paz");
  const phrases = [
    "SOL4 LA4 SOL4 MI4",
    "SOL4 LA4 SOL4 MI4",
    "RE5 RE5 SI4 DO5 DO5 SOL4",
    "LA4 LA4 DO5 SI4 LA4 SOL4 LA4 SOL4 MI4",
    "LA4 LA4 DO5 SI4 LA4 SOL4 LA4 SOL4 MI4",
    "RE5 RE5 FA5 RE5 SI4 DO5 MI5",
    "DO5 SOL4 MI4 SOL4 FA4 RE4 DO4",
  ];
  assert.equal(song.sections.length, 1);
  assert.equal(song.sections[0].notes.join(" "), phrases.join(" "));
  const sequence = sequenceFor(song);
  assert.equal(sequence.length, 46);
  assert.equal(nextIndex(45, sequence.length), 0);
});

test("sin canción se usa la escala y el carrusel muestra solo siete posiciones", () => {
  const sequence = sequenceFor();
  assert.deepEqual(sequence.map((item) => item.note), ["DO4", "RE4", "MI4", "FA4", "SOL4", "LA4", "SI4", "DO5"]);
  assert.equal(nextIndex(7, sequence.length), 0);
  const beginning = carouselFor(sequence, 0);
  assert.equal(beginning.length, 7);
  assert.equal(beginning[0].item, null);
  assert.equal(beginning[3].item.note, "DO4");
  assert.equal(beginning[4].item.note, "RE4");
  assert.equal(carouselFor(sequence, 7)[4].item, null);
});

test("el catálogo rechaza notas, secciones e identificadores inválidos", () => {
  const valid = { version: 1, songs: [{ id: "uno", title: "Uno", sections: [{ id: "s", title: "Sección", notes: ["DO4"] }] }] };
  assert.deepEqual(validateCatalog(valid), valid);
  assert.deepEqual(validateCatalog({ version: 1, songs: [] }).songs, []);
  for (const mutate of [
    (value) => { value.version = 2; },
    (value) => { value.songs.push(structuredClone(value.songs[0])); },
    (value) => { value.songs[0].sections.push(structuredClone(value.songs[0].sections[0])); },
    (value) => { value.songs[0].title = " "; },
    (value) => { value.songs[0].sections = []; },
    (value) => { value.songs[0].sections[0].notes = []; },
    (value) => { value.songs[0].sections[0].notes = ["H4"]; },
  ]) {
    const value = structuredClone(valid);
    mutate(value);
    assert.throws(() => validateCatalog(value));
  }
});

test("la sesión solo admite progreso y volumen válidos", () => {
  const valid = { songId: "marimorena", next: 55, volume: 35 };
  assert.deepEqual(validateSession(valid), valid);
  for (const patch of [{ next: -1 }, { next: 1.5 }, { volume: 101 }, { volume: NaN }, { songId: null }]) {
    assert.throws(() => validateSession({ ...valid, ...patch }));
  }
});
