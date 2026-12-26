import { describePitch } from "./tono.mjs";

const STEPS = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
const SHARPS = new Set([1, 3, 6, 8, 10]);
const SVG_NS = "http://www.w3.org/2000/svg";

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
  notes.slice(0, 5).forEach((midi, index) => {
    const note = staffNote(midi);
    const x = 145 + index * 100;
    const color = index === 0 ? "#2453bc" : "#17253d";
    if (index === 0) {
      layer.append(element(doc, "rect", { x: x - 38, y: 3, width: 76, height: 174, rx: 12, fill: "#dce9ff", opacity: ".6" }));
    }
    for (const y of note.ledgerLines) {
      layer.append(element(doc, "line", { x1: x - 15, x2: x + 15, y1: y, y2: y, stroke: color, "stroke-width": 2 }));
    }
    if (note.sharp) {
      layer.append(element(doc, "text", { x: x - 30, y: note.y + 9, fill: color, "font-size": 28, "font-family": "serif" }, "♯"));
    }
    layer.append(element(doc, "ellipse", { cx: x, cy: note.y, rx: 10, ry: 6, fill: color, transform: `rotate(-15 ${x} ${note.y})` }));
    layer.append(element(doc, "text", { x, y: 180, "text-anchor": "middle", fill: color, "font-size": 16, "font-weight": index === 0 ? "700" : "400" }, note.name));
  });
  const names = notes.slice(0, 5).map((midi) => staffNote(midi).name);
  svg.setAttribute("aria-label", names.length
    ? `Pentagrama en clave de sol. Nota actual: ${names[0]}.${names.length > 1 ? ` Siguientes: ${names.slice(1).join(", ")}.` : ""}`
    : "Pentagrama en clave de sol, sin notas pendientes.");
}
