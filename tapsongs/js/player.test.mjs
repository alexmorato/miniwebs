import test from "node:test";
import assert from "node:assert/strict";

const catalog = {
  version: 1,
  songs: [
    { id: "marimorena", title: "La Marimorena", sections: [{ id: "s", title: "Estribillo", notes: ["DO4", "RE4"] }] },
    { id: "otra", title: "Otra", sections: [{ id: "s", title: "Estrofa", notes: ["MI4", "FA4"] }] },
  ],
};

class Element extends EventTarget {
  constructor() {
    super();
    this.classList = { contains: () => false, add() {}, remove() {} };
    this.value = "";
    this.textContent = "";
    this.disabled = false;
  }
  replaceChildren(...children) { this.children = children; }
  add() {}
  setAttribute() {}
}

async function openPlayer(t, search, { failSave = false } = {}) {
  const names = ["window", "document", "localStorage", "Option"];
  const previous = Object.fromEntries(names.map((name) => [name, globalThis[name]]));
  t.after(() => {
    for (const name of names) {
      if (previous[name] === undefined) delete globalThis[name];
      else globalThis[name] = previous[name];
    }
  });
  const elements = new Map();
  const document = new EventTarget();
  document.body = new Element();
  document.getElementById = (id) => {
    if (!elements.has(id)) elements.set(id, new Element());
    return elements.get(id);
  };
  document.createElement = () => new Element();
  const window = new EventTarget();
  window.location = { search, replace: (url) => { window.redirect = url; } };
  const data = new Map([
    ["tapsongs.catalog.v1", JSON.stringify(catalog)],
    ["tapsongs.session.v1", JSON.stringify({ songId: "otra", next: 1, volume: 42 })],
  ]);
  const localStorage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      if (failSave) throw new Error("Almacenamiento no disponible");
      data.set(key, value);
    },
  };
  Object.assign(globalThis, { document, window, localStorage, Option: class {} });
  document.getElementById("sing").disabled = true;
  await import(`./player.mjs?test=${encodeURIComponent(search)}-${failSave}`);
  for (let i = 0; i < 10 && document.getElementById("sing").disabled; i++) {
    await new Promise((resolve) => setImmediate(resolve));
  }
  assert.equal(document.getElementById("sing").disabled, false);
  return {
    elements,
    window,
    session: () => JSON.parse(data.get("tapsongs.session.v1")),
    tune: () => JSON.parse(data.get("tapsongs.tune.v1") ?? "null"),
  };
}

test("sin parámetros se conserva la sesión", async (t) => {
  const normal = await openPlayer(t, "");
  assert.deepEqual(normal.session(), { songId: "otra", next: 1, volume: 42 });
  assert.equal(normal.elements.get("song-title").textContent, "Otra");
});

test("song selecciona la canción solicitada conservando el volumen", async (t) => {
  const player = await openPlayer(t, "?song=marimorena");
  assert.deepEqual(player.session(), { songId: "marimorena", next: 0, volume: 42 });
  assert.equal(player.elements.get("song-title").textContent, "La Marimorena");
  assert.equal(player.window.redirect, undefined);
});

test("minimal redirige después de guardar la canción solicitada", async (t) => {
  const player = await openPlayer(t, "?song=marimorena&minimal");
  assert.deepEqual(player.session(), { songId: "marimorena", next: 0, volume: 42 });
  assert.equal(player.window.redirect, "minimal.html");
});

test("minimal sin song conserva la selección antes de redirigir", async (t) => {
  const player = await openPlayer(t, "?minimal");
  assert.equal(player.session().songId, "otra");
  assert.equal(player.window.redirect, "minimal.html");
});

test("canción inexistente muestra el error sin cambiar la sesión ni redirigir", async (t) => {
  t.mock.method(console, "error", () => {});
  const player = await openPlayer(t, "?song=no-existe&minimal");
  assert.deepEqual(player.session(), { songId: "otra", next: 1, volume: 42 });
  assert.match(player.elements.get("status").textContent, /no-existe/);
  assert.equal(player.window.redirect, undefined);
});

test("song vacío muestra el error sin redirigir", async (t) => {
  t.mock.method(console, "error", () => {});
  const player = await openPlayer(t, "?song=&minimal");
  assert.equal(player.session().songId, "otra");
  assert.match(player.elements.get("status").textContent, /No se encontró/);
  assert.equal(player.window.redirect, undefined);
});

test("un fallo de almacenamiento impide redirigir con una canción equivocada", async (t) => {
  t.mock.method(console, "error", () => {});
  const player = await openPlayer(t, "?song=marimorena&minimal", { failSave: true });
  assert.equal(player.session().songId, "otra");
  assert.match(player.elements.get("status").textContent, /Almacenamiento no disponible/);
  assert.equal(player.window.redirect, undefined);
});

test("el sonido predeterminado es cuadrado y el selector lo guarda sin reiniciar la canción", async (t) => {
  const player = await openPlayer(t, "?otro=selector");
  const selector = player.elements.get("tune-select");
  assert.equal(selector.value, "cuadrada");
  selector.value = "mixto";
  selector.dispatchEvent(new Event("change"));
  assert.equal(player.tune(), "mixto");
  assert.equal(player.session().next, 1);
});

test("tune se guarda antes de abrir minimal con la canción", async (t) => {
  const player = await openPlayer(t, "?song=marimorena&tune=cuadrada&minimal");
  assert.equal(player.session().songId, "marimorena");
  assert.equal(player.tune(), "cuadrada");
  assert.equal(player.window.redirect, "minimal.html");
});

test("tune incorrecto muestra error sin redirigir ni cambiar la canción", async (t) => {
  t.mock.method(console, "error", () => {});
  const player = await openPlayer(t, "?song=marimorena&tune=error&minimal");
  assert.equal(player.session().songId, "otra");
  assert.equal(player.tune(), null);
  assert.match(player.elements.get("status").textContent, /Sonido no válido/);
  assert.equal(player.window.redirect, undefined);
});

test("si no se puede guardar tune no se abre minimal", async (t) => {
  t.mock.method(console, "error", () => {});
  const player = await openPlayer(t, "?tune=mixto&minimal", { failSave: true });
  assert.equal(player.tune(), null);
  assert.match(player.elements.get("status").textContent, /Almacenamiento no disponible/);
  assert.equal(player.window.redirect, undefined);
});
