import { CATALOG_KEY, validateCatalog } from "./core.mjs";
import { loadCatalog, originalCatalog, writeStored, reportError } from "./shared.mjs";

const select = document.getElementById("edit-song");
const title = document.getElementById("edit-title");
const sections = document.getElementById("sections");
const form = document.getElementById("editor");
const saveState = document.getElementById("save-state");
let catalog = { version: 1, songs: [] };
let selectedId = "";
let dirty = false;

function markDirty() {
  dirty = true;
  saveState.textContent = "Cambios sin guardar.";
}

function selectedSong() {
  return catalog.songs.find((song) => song.id === selectedId);
}

function uniqueId(prefix, entries) {
  let number = 1;
  while (entries.some((entry) => entry.id === `${prefix}-${number}`)) number++;
  return `${prefix}-${number}`;
}

function captureEditor() {
  const song = selectedSong();
  if (!song) return;
  song.title = title.value;
  song.sections = [...sections.children].map((element) => ({
    id: element.dataset.id,
    title: element.querySelector("[data-field=title]").value,
    notes: element.querySelector("[data-field=notes]").value.trim().split(/[\s,;]+/).filter(Boolean),
  }));
}

function sectionEditor(section, index, count) {
  const fieldset = document.createElement("fieldset");
  fieldset.className = "section-editor";
  fieldset.dataset.id = section.id;
  const legend = document.createElement("legend");
  legend.textContent = `Sección ${index + 1}`;
  const titleLabel = document.createElement("label");
  titleLabel.textContent = "Título de sección";
  const input = document.createElement("input");
  input.dataset.field = "title";
  input.required = true;
  input.value = section.title;
  titleLabel.append(input);
  const notesLabel = document.createElement("label");
  notesLabel.textContent = "Notas";
  const notes = document.createElement("textarea");
  notes.dataset.field = "notes";
  notes.required = true;
  notes.spellcheck = false;
  notes.value = section.notes.join(" ");
  notesLabel.append(notes);
  const actions = document.createElement("div");
  actions.className = "section-actions";
  for (const [label, direction] of [["Subir", -1], ["Bajar", 1]]) {
    const move = document.createElement("button");
    move.type = "button";
    move.textContent = label;
    move.disabled = index + direction < 0 || index + direction >= count;
    move.addEventListener("click", () => {
      captureEditor();
      const song = selectedSong();
      [song.sections[index], song.sections[index + direction]] = [song.sections[index + direction], song.sections[index]];
      markDirty();
      render();
    });
    actions.append(move);
  }
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "danger";
  remove.textContent = "Eliminar sección";
  remove.addEventListener("click", () => {
    if (!confirm("¿Eliminar esta sección?")) return;
    captureEditor();
    selectedSong().sections.splice(index, 1);
    markDirty();
    render();
  });
  actions.append(remove);
  fieldset.append(legend, titleLabel, notesLabel, actions);
  return fieldset;
}

function render() {
  select.replaceChildren();
  for (const song of catalog.songs) select.add(new Option(song.title || "(Sin título)", song.id));
  select.value = selectedId;
  const song = selectedSong();
  title.value = song?.title ?? "";
  title.disabled = !song;
  document.getElementById("add-section").disabled = !song;
  document.getElementById("delete-song").disabled = !song;
  document.getElementById("save").disabled = false;
  select.disabled = !catalog.songs.length;
  sections.replaceChildren(...(song?.sections ?? []).map((section, index, all) => sectionEditor(section, index, all.length)));
}

function validatedDraft() {
  captureEditor();
  return validateCatalog(catalog);
}

form.addEventListener("input", markDirty);
select.addEventListener("change", () => {
  captureEditor();
  selectedId = select.value;
  render();
});
document.getElementById("add-song").addEventListener("click", () => {
  captureEditor();
  const id = uniqueId("cancion", catalog.songs);
  catalog.songs.push({ id, title: "Nueva canción", sections: [{ id: "seccion-1", title: "Estribillo", notes: ["DO4"] }] });
  selectedId = id;
  markDirty();
  render();
  title.focus();
});
document.getElementById("delete-song").addEventListener("click", () => {
  if (!confirm("¿Eliminar esta canción?")) return;
  catalog.songs = catalog.songs.filter((song) => song.id !== selectedId);
  selectedId = catalog.songs[0]?.id ?? "";
  markDirty();
  render();
});
document.getElementById("add-section").addEventListener("click", () => {
  captureEditor();
  const song = selectedSong();
  song.sections.push({ id: uniqueId("seccion", song.sections), title: "Nueva sección", notes: ["DO4"] });
  markDirty();
  render();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  try {
    const validated = validatedDraft();
    writeStored(CATALOG_KEY, validated);
    catalog = validated;
    dirty = false;
    document.getElementById("status").textContent = "";
    saveState.textContent = "Guardado en este navegador. Ya puedes abrir Cantar.";
    render();
  } catch (error) {
    reportError(error);
  }
});

document.getElementById("export").addEventListener("click", () => {
  if (!form.reportValidity()) return;
  try {
    const validated = validatedDraft();
    const blob = new Blob([JSON.stringify(validated, null, 2) + "\n"], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "songs.json";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    saveState.textContent = "JSON exportado. Exportar no guarda los cambios locales.";
  } catch (error) {
    reportError(error);
  }
});

document.getElementById("import").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  if (dirty && !confirm("¿Reemplazar los cambios sin guardar con el JSON importado?")) {
    event.target.value = "";
    return;
  }
  try {
    const imported = validateCatalog(JSON.parse(await file.text()));
    catalog = imported;
    selectedId = catalog.songs[0]?.id ?? "";
    markDirty();
    render();
    document.getElementById("status").textContent = "";
    saveState.textContent = "JSON importado y validado. Pulsa Guardar para usarlo al cantar.";
  } catch (error) {
    reportError(error);
  } finally {
    event.target.value = "";
  }
});

document.getElementById("restore").addEventListener("click", async () => {
  if (!confirm("¿Eliminar la copia local y los cambios sin guardar, y restaurar songs.json?")) return;
  try {
    const original = await originalCatalog();
    localStorage.removeItem(CATALOG_KEY);
    catalog = original;
    selectedId = catalog.songs[0]?.id ?? "";
    dirty = false;
    render();
    document.getElementById("status").textContent = "";
    saveState.textContent = "Canciones originales restauradas.";
  } catch (error) {
    reportError(error);
  }
});

window.addEventListener("beforeunload", (event) => {
  if (!dirty) return;
  event.preventDefault();
  event.returnValue = "";
});
window.addEventListener("storage", (event) => {
  if (event.key === CATALOG_KEY || event.key === null) {
    reportError(new Error("Otra pestaña ha cambiado el repertorio local. Recarga para verlo; guarda o exporta antes tus cambios si quieres conservarlos."));
  }
});

try {
  catalog = await loadCatalog();
  selectedId = catalog.songs[0]?.id ?? "";
  saveState.textContent = "Repertorio cargado.";
} catch (error) {
  reportError(new Error(`No se pudo cargar el repertorio: ${error.message} Puedes importar un JSON o restaurar las canciones originales. Usa un servidor HTTP, no file://.`));
}
render();
