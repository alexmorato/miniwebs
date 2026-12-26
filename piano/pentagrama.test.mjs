import { test } from "node:test";
import assert from "node:assert/strict";
import { staffNote } from "./pentagrama.mjs";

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
