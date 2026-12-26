import { test } from "node:test";
import assert from "node:assert/strict";
import { staffNote, staffWindow } from "./pentagrama.mjs";

test("solapa las tres últimas notas sin repetirlas ni saltarlas", () => {
  const notes = Array.from({ length: 42 }, (_, index) => index);
  assert.deepEqual(staffWindow(notes, 0), { start: 0, notes: notes.slice(0, 16), current: 0, hasNext: true });
  assert.deepEqual(staffWindow(notes, 12), { start: 0, notes: notes.slice(0, 16), current: 12, hasNext: true });
  assert.deepEqual(staffWindow(notes, 13), { start: 13, notes: notes.slice(13, 29), current: 0, hasNext: true });
  assert.deepEqual(staffWindow(notes, 26), { start: 26, notes: notes.slice(26, 42), current: 0, hasNext: false });
  assert.deepEqual(staffWindow(notes, 42), { start: 26, notes: notes.slice(26, 42), current: -1, hasNext: false });
});

test("no cambia de bloque cuando no hay notas posteriores", () => {
  const notes = Array.from({ length: 16 }, (_, index) => index);
  assert.deepEqual(staffWindow(notes, 13), { start: 0, notes, current: 13, hasNext: false });
  assert.deepEqual(staffWindow(notes, 16), { start: 0, notes, current: -1, hasNext: false });
  const seventeen = [...notes, 16];
  assert.deepEqual(staffWindow(seventeen, 13), { start: 13, notes: [13, 14, 15, 16], current: 0, hasNext: false });
  const twentyNine = Array.from({ length: 29 }, (_, index) => index);
  assert.deepEqual(staffWindow(twentyNine, 26), { start: 13, notes: twentyNine.slice(13), current: 13, hasNext: false });
});

test("sitúa las notas en líneas y espacios de la clave de sol", () => {
  for (const [midi, y] of [[60, 155], [64, 135], [65, 125], [67, 115], [71, 95], [72, 85], [77, 55], [81, 35], [84, 15]]) {
    assert.equal(staffNote(midi).y, y, `MIDI ${midi}`);
  }
});

test("los sostenidos comparten altura gráfica con su nota natural", () => {
  assert.equal(staffNote(61).name, "DO#4");
  assert.equal(staffNote(61).sharp, true);
  assert.equal(staffNote(61).y, staffNote(60).y);
  assert.equal(staffNote(66).y, staffNote(65).y);
  assert.equal(staffNote(60).sharp, false);
});

test("añade líneas adicionales por encima y debajo del pentagrama", () => {
  assert.deepEqual(staffNote(60).ledgerLines, [155]);
  assert.deepEqual(staffNote(77).ledgerLines, []);
  assert.deepEqual(staffNote(81).ledgerLines, [35]);
  assert.deepEqual(staffNote(83).ledgerLines, [35]);
  assert.deepEqual(staffNote(84).ledgerLines, [35, 15]);
  assert.throws(() => staffNote(59), RangeError);
});
