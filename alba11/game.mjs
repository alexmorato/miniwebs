import { sequenceFor } from "../tapsongs/js/core.mjs";
import { Tone, bindHold, originalCatalog } from "../tapsongs/js/shared.mjs";

const STORAGE_KEY = "alba11.solvedSongs.v1";
const questions = [
  {
    prompt: "¿Cómo volaba Aladdín en la película de Disney?",
    options: ["Un túnel lleno de viento", "Un montón de globos", "Una alfombra mágica", "Con una compañía aérea"],
    answer: "Una alfombra mágica"
  },
  {
    prompt: "¿En qué vuela Papá Noel para repartir los regalos?",
    options: ["Un túnel lleno de viento", "Un trineo tirado por renos", "Un submarino", "Una bicicleta"],
    answer: "Un trineo tirado por renos"
  },
  {
    prompt: "¿Qué hace volar la casa en la película Up?",
    options: ["Un túnel lleno de viento", "Unas alas de papel", "Un cohete", "Un montón de globos"],
    answer: "Un montón de globos"
  },
  {
    prompt: "¿En qué suelen volar las brujas de los cuentos?",
    options: ["Un túnel lleno de viento", "Una escoba", "Un patinete", "Un barco"],
    answer: "Una escoba"
  }
];

const finalQuestions = [
  {
    prompt: "¿Qué tenían en común las preguntas anteriores?",
    options: ["Eran sobre el aire y volar", "Eran sobre el mar", "Eran sobre la tierra"],
    answer: "Eran sobre el aire y volar"
  },
  {
    prompt: "¿Qué respuesta aparecía en todas las preguntas?",
    options: ["Un túnel lleno de viento", "Un tren de chocolate", "Un barco pirata"],
    answer: "Un túnel lleno de viento"
  }
];

const welcome = document.getElementById("welcome");
const game = document.getElementById("game");
const reveal = document.getElementById("reveal");
const questionArea = document.getElementById("question-area");
const choices = document.getElementById("choices");
const feedback = document.getElementById("feedback");
const clue = document.getElementById("clue");
const nextButton = document.getElementById("next-button");
const progressFill = document.getElementById("progress-fill");
const progressLabel = document.getElementById("progress-label");
const progressBar = document.querySelector('[role="progressbar"]');
const startButton = document.getElementById("start-button");
const fullscreenButton = document.getElementById("fullscreen-button");
const welcomeNote = document.getElementById("note-button");
const welcomeStatus = document.getElementById("music-status");
const musicChallenge = document.getElementById("music-challenge");
const musicNote = document.getElementById("challenge-note-button");
const musicStatus = document.getElementById("challenge-music-status");
const status = document.getElementById("status");
const tone = new Tone(65, "cuadrada");

let songs = [];
let birthdayNotes = [];
let clues = [];
let solvedSongs = new Set();
let current = 0;
let currentSong = null;
let challengeNotes = [];
let welcomeIndex = 0;
let challengeIndex = 0;
let nextAction = null;

function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function reportError(error) {
  console.error("Alba11:", error);
  status.textContent = error instanceof Error ? error.message : String(error);
}

function bindNotes(button, getNotes, getIndex, setIndex, message) {
  return bindHold(button, async (isHeld) => {
    const notes = getNotes();
    const index = getIndex();
    if (!await tone.play(notes[index]) || !isHeld()) return;
    button.classList.add("is-playing");
    const next = (index + 1) % notes.length;
    setIndex(next);
    message.textContent = next === 0
      ? "¡Has llegado al final! Pulsa otra vez para repetir la melodía."
      : `Nota ${index + 1} de ${notes.length}. ¡Sigue!`;
  }, () => tone.stop());
}

const releaseWelcome = bindNotes(welcomeNote, () => birthdayNotes, () => welcomeIndex,
  (value) => { welcomeIndex = value; }, welcomeStatus);
const releaseChallenge = bindNotes(musicNote, () => challengeNotes, () => challengeIndex,
  (value) => { challengeIndex = value; }, musicStatus);

function heading(tag, title, prompt) {
  const badge = document.createElement("span");
  badge.className = "question-number";
  badge.textContent = tag;
  const h2 = document.createElement("h2");
  h2.id = "question-title";
  h2.textContent = title;
  const text = document.createElement("p");
  text.className = "question-prompt";
  text.textContent = prompt;
  questionArea.replaceChildren(badge, h2, text);
}

function resetView() {
  releaseChallenge();
  tone.stop();
  status.textContent = "";
  feedback.textContent = "";
  feedback.className = "feedback";
  clue.classList.add("hidden");
  clue.replaceChildren();
  choices.replaceChildren();
  game.classList.remove("is-music", "is-solved");
  musicChallenge.classList.add("hidden");
  nextButton.classList.add("hidden");
  nextAction = null;
}

function showChoices(options, onChoice) {
  choices.replaceChildren(...options.map((option, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "choice";
    const mark = document.createElement("span");
    mark.className = "choice-mark";
    mark.setAttribute("aria-hidden", "true");
    mark.textContent = String.fromCharCode(65 + index);
    const text = document.createElement("span");
    text.textContent = option;
    button.append(mark, text);
    button.addEventListener("click", () => onChoice(option));
    return button;
  }));
}

function succeed(message, buttonLabel, action) {
  confetti();
  void playEffect(true);
  game.classList.add("is-solved");
  feedback.textContent = message;
  feedback.classList.add("good");
  choices.querySelectorAll("button").forEach((button) => { button.disabled = true; });
  nextAction = action;
  nextButton.textContent = buttonLabel;
  nextButton.classList.remove("hidden");
  nextButton.focus();
}

function showQuestion() {
  resetView();
  const question = questions[current];
  progressLabel.textContent = `Pista ${current + 1} de ${questions.length}`;
  progressFill.style.width = `${current / questions.length * 100}%`;
  progressBar.setAttribute("aria-valuenow", String(current));
  heading(`RETO ${current + 1}`, "Una pista para Alba", question.prompt);
  showChoices(shuffle([...question.options]), (answer) => {
    if (answer !== question.answer) {
      feedback.textContent = "¡Casi! Prueba con otra respuesta, agente Alba.";
      void playEffect(false);
      return;
    }
    const label = document.createElement("strong");
    label.textContent = "PISTA DESBLOQUEADA: ";
    clue.replaceChildren(label, document.createTextNode(clues[current]));
    clue.classList.remove("hidden");
    succeed("¡Respuesta correcta! Has conseguido una pista.", "Reto musical 🎵", () => showMusic());
  });
  choices.querySelector("button").focus();
}

function chooseSong(excludeId) {
  const available = songs.filter((song) => song.id !== excludeId);
  const unused = available.filter((song) => !solvedSongs.has(song.id));
  const candidates = unused.length ? unused : available;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function showMusic(excludeId = currentSong?.id, retry = false) {
  resetView();
  game.classList.add("is-music");
  currentSong = chooseSong(excludeId);
  challengeNotes = sequenceFor(currentSong).map((item) => item.note);
  challengeIndex = 0;
  musicNote.disabled = false;
  musicStatus.textContent = "Cada pulsación es una nota. ¡Juega con el ritmo y descubre la canción!";
  musicChallenge.classList.remove("hidden");
  heading(`RETO MUSICAL ${current + 1}`, "¿Qué canción es?", "Toca la melodía y elige su título.");
  if (retry) feedback.textContent = "¡Casi! Escucha esta nueva canción y vuelve a intentarlo.";
  const otherSongs = shuffle(songs.filter((song) => song.id !== currentSong.id)).slice(0, 3);
  const options = shuffle([currentSong, ...otherSongs].map((song) => song.title));
  showChoices(options, (answer) => {
    releaseChallenge();
    tone.stop();
    if (answer !== currentSong.title) {
      showMusic(currentSong.id, true);
      void playEffect(false);
      return;
    }
    const updated = new Set(solvedSongs);
    updated.add(currentSong.id);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...updated]));
    } catch (error) {
      reportError(new Error(`No se pudo guardar la canción acertada: ${error.message}`));
      return;
    }
    solvedSongs = updated;
    musicNote.disabled = true;
    succeed("¡Bien hecho! Has descubierto la canción. 🎉",
      current === questions.length - 1 ? "Últimas preguntas ✨" : "Siguiente pregunta →",
      () => {
        current++;
        if (current < questions.length) showQuestion();
        else showFinalQuestion(0);
      });
  });
  musicNote.focus();
}

function showFinalQuestion(index) {
  resetView();
  progressLabel.textContent = "¡Retos completados!";
  progressFill.style.width = "100%";
  progressBar.setAttribute("aria-valuenow", String(questions.length));
  const question = finalQuestions[index];
  heading("¡ENHORABUENA!", index === 0 ? "¡Lo has conseguido, Alba!" : "Una pregunta más",
    index === 0 ? `¡Has superado todos los retos y tienes muy buen oído! ${question.prompt}` : question.prompt);
  showChoices(shuffle([...question.options]), (answer) => {
    if (answer !== question.answer) {
      feedback.textContent = "¡Casi! Piensa un poquito y prueba otra vez.";
      void playEffect(false);
      return;
    }
    succeed("¡Exacto!", index === 0 ? "Siguiente pregunta →" : "Continuar →",
      () => index === 0 ? showFinalQuestion(1) : showFlightQuestion());
  });
  choices.querySelector("button").focus();
}

function showFlightQuestion() {
  resetView();
  heading("UNA ÚLTIMA DECISIÓN", "Alba, ¿quieres volar?",
    "¿Te gustaría sentir lo que sienten los pájaros al surcar el cielo?");
  showChoices(["Sí", "No"], (answer) => {
    if (answer === "No") {
      feedback.textContent = "No pasa nada. Piénsalo con calma: puedes elegir de nuevo cuando quieras.";
      void playEffect(false);
      return;
    }
    confetti();
    void playEffect(true);
    game.classList.add("hidden");
    reveal.classList.remove("hidden");
    reveal.focus();
  });
  choices.querySelector("button").focus();
}

function confetti() {
  const container = document.createElement("div");
  container.className = "confetti";
  container.setAttribute("aria-hidden", "true");
  const colors = ["#7653c8", "#f1a3c4", "#ffda7a", "#78caa4", "#85b8ef"];
  for (let i = 0; i < 40; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * .5}s`;
    container.append(piece);
  }
  document.body.append(container);
  setTimeout(() => container.remove(), 3000);
}

async function playEffect(success) {
  try {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) throw new Error("Este navegador no admite Web Audio.");
    tone.context ??= new Audio();
    if (tone.context.state !== "running") await tone.context.resume();
    if (tone.context.state !== "running") throw new Error("No se pudo activar el audio.");
    const frequencies = success ? [523.25, 659.25, 783.99, 1046.5] : [160, 160, 160];
    const duration = success ? .16 : .18;
    frequencies.forEach((frequency, index) => {
      const start = tone.context.currentTime + index * (duration + .04);
      const oscillator = tone.context.createOscillator();
      const gain = tone.context.createGain();
      oscillator.type = success ? "triangle" : "square";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.0001, start);
      gain.gain.linearRampToValueAtTime(.12, start + .015);
      gain.gain.setValueAtTime(.12, start + duration - .02);
      gain.gain.linearRampToValueAtTime(.0001, start + duration);
      oscillator.connect(gain);
      gain.connect(tone.context.destination);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
      oscillator.start(start);
      oscillator.stop(start + duration);
    });
  } catch (error) {
    reportError(new Error(`No se pudo reproducir el sonido: ${error.message}`));
  }
}

fullscreenButton.addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      if (!document.documentElement.requestFullscreen) throw new Error("Este navegador no admite pantalla completa.");
      await document.documentElement.requestFullscreen();
    }
    status.textContent = "";
  } catch (error) {
    reportError(new Error(`No se pudo cambiar la pantalla completa: ${error.message}`));
  }
});

document.addEventListener("fullscreenchange", () => {
  const label = document.fullscreenElement ? "Salir de pantalla completa" : "Activar pantalla completa";
  fullscreenButton.setAttribute("aria-label", label);
  fullscreenButton.title = label;
});

startButton.addEventListener("click", () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    reportError(new Error(`No se pudo reiniciar la partida: ${error.message}`));
    return;
  }
  releaseWelcome();
  tone.stop();
  solvedSongs = new Set();
  current = 0;
  currentSong = null;
  shuffle(questions);
  welcome.classList.add("hidden");
  game.classList.remove("hidden");
  showQuestion();
});

nextButton.addEventListener("click", () => {
  if (nextAction) nextAction();
});

async function initialize() {
  try {
    const [catalog, response] = await Promise.all([
      originalCatalog(),
      fetch(new URL("assets/pistas.json", import.meta.url), { cache: "no-store" })
    ]);
    if (!response.ok) throw new Error(`No se pudo cargar pistas.json (${response.status}).`);
    const config = await response.json();
    if (!Array.isArray(config.pistas) || config.pistas.length < questions.length ||
        config.pistas.some((item) => typeof item !== "string" || !item.trim())) {
      throw new Error(`pistas.json debe contener al menos ${questions.length} pistas de texto.`);
    }
    const birthday = catalog.songs.find((song) => song.id === "cumple");
    if (!birthday) throw new Error('Falta la canción "cumple" en songs.json.');
    songs = catalog.songs.filter((song) => song.id !== "cumple");
    if (songs.length < 4 || new Set(songs.map((song) => song.title)).size !== songs.length) {
      throw new Error("songs.json necesita al menos cuatro canciones con títulos diferentes, además de cumpleaños.");
    }
    clues = config.pistas;
    birthdayNotes = sequenceFor(birthday).map((item) => item.note);
    welcomeNote.disabled = false;
    startButton.disabled = false;
  } catch (error) {
    reportError(new Error(`No se pudo preparar el juego: ${error.message} Abre la página desde un servidor HTTP y comprueba los archivos JSON.`));
  }
}

void initialize();
