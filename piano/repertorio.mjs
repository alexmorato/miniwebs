import { ESTRELLITA } from "./cancion.mjs";

const SEMITONES = { DO: 0, RE: 2, MI: 4, FA: 5, SOL: 7, LA: 9, SI: 11 };
const MAX_NOTES = 400;

export function parseNotes(text) {
  const tokens = text.trim().split(/[\s,;]+/).filter(Boolean);
  if (!tokens.length) throw new Error("Escribe al menos una nota.");
  if (tokens.length > MAX_NOTES) throw new Error(`La canción puede tener como máximo ${MAX_NOTES} notas.`);

  return tokens.map((token) => {
    const match = /^(DO|RE|MI|FA|SOL|LA|SI)(#|b)?([4-6])$/i.exec(token);
    if (!match) throw new Error(`Nota no válida: ${token}. Usa, por ejemplo, DO4, FA#4 o SIb4.`);
    const accidental = match[2] ? (match[2] === "#" ? 1 : -1) : 0;
    const midi = (Number(match[3]) + 1) * 12 + SEMITONES[match[1].toUpperCase()] + accidental;
    if (midi < 60 || midi > 84) throw new Error(`${token} queda fuera del teclado mostrado: DO4 a DO6.`);
    return midi;
  });
}

export const BUILT_IN_SONGS = [
  { title: "Estrellita", notes: ESTRELLITA },
  { title: "Cumpleaños feliz", notes: parseNotes(`
    SOL4 SOL4 LA4 SOL4 DO5 SI4
    SOL4 SOL4 LA4 SOL4 RE5 DO5
    SOL4 SOL4 SOL5 MI5 DO5 SI4 LA4
    FA5 FA5 MI5 DO5 RE5 DO5
  `) },
  { title: "Noche de paz", notes: parseNotes(`
    SOL4 LA4 SOL4 MI4 SOL4 LA4 SOL4 MI4
    RE5 RE5 SI4 DO5 DO5 SOL4
    LA4 LA4 DO5 SI4 LA4 SOL4 LA4 SOL4 MI4
    LA4 LA4 DO5 SI4 LA4 SOL4 LA4 SOL4 MI4
    RE5 RE5 FA5 RE5 SI4 DO5 MI5
    DO5 SOL4 MI4 SOL4 FA4 RE4 DO4
  `) },
  { title: "Probar todas las teclas", notes: Array.from({ length: 25 }, (_, index) => 84 - index) }
];

export function validateCustomSongs(value) {
  if (!Array.isArray(value)) throw new Error("El repertorio guardado no es una lista.");
  return value.map((song) => {
    if (!song || typeof song.title !== "string" || !song.title.trim() || song.title.length > 80 ||
        !Array.isArray(song.notes) || !song.notes.length || song.notes.length > MAX_NOTES ||
        song.notes.some((midi) => !Number.isInteger(midi) || midi < 60 || midi > 84)) {
      throw new Error("Hay una canción guardada con título o notas no válidos.");
    }
    return { title: song.title.trim(), notes: [...song.notes] };
  });
}
