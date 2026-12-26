import { describePitch } from "./tono.mjs";

const STEPS = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
const SHARPS = new Set([1, 3, 6, 8, 10]);
const SVG_NS = "http://www.w3.org/2000/svg";
const PAGE_SIZE = 16;
const OVERLAP = 3;
const PAGE_STEP = PAGE_SIZE - OVERLAP;

export function staffWindow(notes, index) {
  const lastStart = Math.ceil(Math.max(0, notes.length - PAGE_SIZE) / PAGE_STEP) * PAGE_STEP;
  const start = Math.min(Math.floor(index / PAGE_STEP) * PAGE_STEP, lastStart);
  return {
    start,
    notes: notes.slice(start, start + PAGE_SIZE),
    current: index < notes.length ? index - start : -1,
    hasNext: start + PAGE_SIZE < notes.length
  };
}

export function staffNote(midi) {
  if (!Number.isInteger(midi) || midi < 60 || midi > 84) {
    throw new RangeError("El pentagrama admite notas de DO4 a DO6.");
  }
  const pitch = midi % 12;
  const octave = Math.floor(midi / 12) - 1;
  const step = (octave - 4) * 7 + STEPS[pitch];
  const y = 135 - (step - 2) * 10;
  const ledgerLines = [];
  for (let line = 155; line <= y; line += 20) ledgerLines.push(line);
  for (let line = 35; line >= y; line -= 20) ledgerLines.push(line);
  return {
    name: describePitch(440 * 2 ** ((midi - 69) / 12)).name,
    sharp: SHARPS.has(pitch),
    y,
    ledgerLines
  };
}

function element(document, tag, attributes, text = "") {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text) node.textContent = text;
  return node;
}

export function renderStaff(svg, notes) {
  const layer = svg.querySelector(".staff-notes");
  layer.replaceChildren();
  const doc = svg.ownerDocument;
  notes.forEach((midi, index) => {
    const note = staffNote(midi);
    const x = 110 + index * 44;
    const group = element(doc, "g", { class: "staff-note", "data-name": note.name });
    group.append(element(doc, "rect", { class: "staff-highlight", x: x - 21, y: 3, width: 42, height: 174, rx: 8, fill: "#dce9ff", opacity: ".6" }));
    for (const y of note.ledgerLines) {
      group.append(element(doc, "line", { x1: x - 15, x2: x + 15, y1: y, y2: y, stroke: "currentColor", "stroke-width": 2 }));
    }
    if (note.sharp) {
      group.append(element(doc, "text", { x: x - 28, y: note.y + 9, fill: "currentColor", "font-size": 28, "font-family": "serif" }, "♯"));
    }
    group.append(element(doc, "ellipse", { cx: x, cy: note.y, rx: 9, ry: 6, fill: "currentColor", transform: `rotate(-15 ${x} ${note.y})` }));
    group.append(element(doc, "text", { x, y: 180, "text-anchor": "middle", fill: "currentColor", "font-size": 13 }, note.name));
    layer.append(group);
  });
}

export function highlightStaff(svg, current, { previewFrom = -1, pastBefore = 0 } = {}) {
  const groups = [...svg.querySelectorAll(".staff-note")];
  groups.forEach((group, index) => {
    group.classList.toggle("current", index === current);
    group.classList.toggle("preview", previewFrom >= 0 && index >= previewFrom);
    group.classList.toggle("past", index < pastBefore);
  });
  const names = groups.slice(current, current + 5).map((group) => group.getAttribute("data-name"));
  svg.setAttribute("aria-label", current >= 0
    ? `Pentagrama en clave de sol. Nota actual: ${names[0]}.${names.length > 1 ? ` Siguientes: ${names.slice(1).join(", ")}.` : ""}`
    : "Pentagrama en clave de sol. Canción terminada.");
}
