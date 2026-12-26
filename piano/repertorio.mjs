import { describePitch } from "./tono.mjs";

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

export function validatePublishedCatalog(value) {
  if (!value || value.version !== 1 || !Array.isArray(value.songs)) {
    throw new Error('El repertorio debe contener "version": 1 y una lista "songs".');
  }
  const songs = value.songs.map((song, index) => {
    if (!song || !Array.isArray(song.notes) || song.notes.some((note) => typeof note !== "string")) {
      throw new Error(`Las notas de la canción ${index + 1} deben ser una lista de textos.`);
    }
    const notes = song.notes.map((note) => {
      const parsed = parseNotes(note);
      if (parsed.length !== 1) throw new Error(`Cada elemento de la canción ${index + 1} debe contener una sola nota.`);
      return parsed[0];
    });
    return { title: song.title, notes };
  });
  return validateCustomSongs(songs);
}

export async function loadPublishedCatalog() {
  const response = await fetch(new URL("./canciones.json", import.meta.url), { cache: "no-store" });
  if (!response.ok) throw new Error(`No se pudo cargar canciones.json (${response.status}).`);
  return validatePublishedCatalog(await response.json());
}

export function exportCatalog(songs) {
  return {
    version: 1,
    songs: validateCustomSongs(songs).map((song) => ({
      title: song.title,
      notes: song.notes.map((midi) => describePitch(440 * 2 ** ((midi - 69) / 12)).name)
    }))
  };
}
