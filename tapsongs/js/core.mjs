export const CATALOG_KEY = "tapsongs.catalog.v1";
export const SESSION_KEY = "tapsongs.session.v1";
export const DEFAULT_VOLUME = 65;
export const MIN_OCTAVE = 2;
export const MAX_OCTAVE = 6;
export const PITCHES = ["DO", "DO#", "RE", "RE#", "MI", "FA", "FA#", "SOL", "SOL#", "LA", "LA#", "SI"];
export const SCALE = ["DO4", "RE4", "MI4", "FA4", "SOL4", "LA4", "SI4", "DO5"];
const SEMITONES = { DO: 0, RE: 2, MI: 4, FA: 5, SOL: 7, LA: 9, SI: 11 };

export function parseNote(value) {
  if (typeof value !== "string") throw new Error("Cada nota debe ser un texto, como DO4.");
  const match = /^(DO|RE|MI|FA|SOL|LA|SI)(#|b)?([2-6])$/i.exec(value.trim());
  if (!match) throw new Error(`Nota no válida: "${value}". Usa DO4, DO#4 o REb4, con octavas 2 a 6.`);
  const pitch = match[1].toUpperCase();
  const accidental = match[2] ? (match[2] === "#" ? "#" : "b") : "";
  const octave = Number(match[3]);
  const midi = (octave + 1) * 12 + SEMITONES[pitch] + (accidental === "#" ? 1 : accidental === "b" ? -1 : 0);
  if (midi < (MIN_OCTAVE + 1) * 12 || midi > (MAX_OCTAVE + 1) * 12 + 11) {
    throw new Error(`La nota ${value} queda fuera del rango DO2–SI6.`);
  }
  return { name: `${pitch}${accidental}${octave}`, frequency: 440 * 2 ** ((midi - 69) / 12) };
}

function text(value, label) {
  if (typeof value !== "string" || !value.trim()) throw new Error(`${label} no puede estar vacío.`);
  return value.trim();
}

export function validateCatalog(value) {
  if (!value || value.version !== 1 || !Array.isArray(value.songs)) {
    throw new Error('El JSON debe contener "version": 1 y una lista "songs".');
  }
  const songIds = new Set();
  return {
    version: 1,
    songs: value.songs.map((song) => {
      if (!song || typeof song !== "object") throw new Error("Canción no válida.");
      const id = text(song.id, "El identificador de canción");
      const title = text(song.title, "El título de canción");
      if (songIds.has(id)) throw new Error(`Identificador de canción repetido: ${id}.`);
      songIds.add(id);
      if (!Array.isArray(song.sections) || !song.sections.length) throw new Error(`${title}: añade al menos una sección.`);
      const sectionIds = new Set();
      return {
        id, title,
        sections: song.sections.map((section) => {
          if (!section || typeof section !== "object") throw new Error(`${title}: sección no válida.`);
          const sectionId = text(section.id, "El identificador de sección");
          if (sectionIds.has(sectionId)) throw new Error(`${title}: identificador de sección repetido: ${sectionId}.`);
          sectionIds.add(sectionId);
          const sectionTitle = text(section.title, "El título de sección");
          if (!Array.isArray(section.notes) || !section.notes.length) throw new Error(`${title} / ${sectionTitle}: añade al menos una nota.`);
          return { id: sectionId, title: sectionTitle, notes: section.notes.map((note) => parseNote(note).name) };
        }),
      };
    }),
  };
}

export function sequenceFor(song) {
  if (!song) return SCALE.map((note) => ({ note, section: "Escala" }));
  return song.sections.flatMap((section) => section.notes.map((note) => ({ note, section: section.title })));
}

export function nextIndex(index, length) {
  return (index + 1) % length;
}

export function carouselFor(sequence, index) {
  return Array.from({ length: 7 }, (_, position) => {
    const offset = position - 3;
    const noteIndex = index + offset;
    return { offset, index: noteIndex, item: sequence[noteIndex] ?? null };
  });
}

export function defaultSession() {
  return { songId: "", next: 0, volume: DEFAULT_VOLUME };
}

export function validateSession(value) {
  if (!value || typeof value.songId !== "string" || !Number.isInteger(value.next) || value.next < 0 ||
      !Number.isFinite(value.volume) || value.volume < 0 || value.volume > 100) {
    throw new Error("La sesión guardada no es válida. Reinicia el progreso para reemplazarla.");
  }
  return { songId: value.songId, next: value.next, volume: value.volume };
}
