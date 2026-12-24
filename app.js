const screens = Array.from(document.querySelectorAll(".screen[data-step]"));
const endingScreens = Array.from(document.querySelectorAll(".ending-screen"));
const stepLabel = document.getElementById("step-label");
const stepCount = document.getElementById("step-count");
const progressFill = document.getElementById("progress-fill");
const backButton = document.getElementById("back-button");
const nextButton = document.getElementById("next-button");
const screenWrap = document.getElementById("screen-wrap");
const responseNoteScreen = document.getElementById("response-note-screen");
const reasonInput = document.getElementById("proposal-reason");
const labels = ["A little hello", "A thought for today", "Reasons I adore you", "A tiny us quiz", "A little surprise", "The big question"];

let currentStep = 0;
let quizIndex = 0;
let quizAnswers = [];
let pendingResponse = null;
let pendingReason = "";
let savingResponse = false;

const quizQuestions = [
  {
    question: "Our perfect little date sounds like…",
    answers: ["A cozy chai and a long chat", "A snack-finding adventure", "A slow stroll and a pretty sunset"],
    replies: ["A warm cup and your company? Already sounds lovely.", "The best plans do involve snacks, honestly.", "Saving this idea for a golden-hour kind of day."]
  },
  {
    question: "The best thing to bring along to any day is…",
    answers: ["A reason to laugh", "A little kindness", "Room to be ourselves"],
    replies: ["More laughter with you? Absolutely.", "Kindness makes even little moments feel big.", "My favourite kind of company is just being ourselves."]
  },
  {
    question: "Let’s always make a little time for…",
    answers: ["Tiny spontaneous adventures", "Slow, unhurried conversations", "A treat just because"],
    replies: ["Here’s to collecting little adventures together.", "Those are my favourite kinds of conversations.", "A just-because treat is always a good idea."]
  }
];

const quotes = [
  "Some people make the everyday feel like a little celebration. You’re one of them.",
  "The sweetest moments are often the small ones we get to share.",
  "A kind heart and a familiar smile can make anywhere feel a little more like home.",
  "You don’t need a special occasion to be someone’s favourite thought.",
  "The world feels a little softer when you’re in it."
];

function showStep(step) {
  document.body.classList.remove("is-celebrating");
  responseNoteScreen.hidden = true;
  responseNoteScreen.classList.remove("is-active");
  endingScreens.forEach((screen) => {
    screen.hidden = true;
    screen.classList.remove("is-active");
  });
  currentStep = Math.max(0, Math.min(step, screens.length - 1));
  screens.forEach((screen, index) => {
    const active = index === currentStep;
    screen.hidden = !active;
    screen.classList.toggle("is-active", active);
  });
  stepLabel.textContent = labels[currentStep];
  stepCount.textContent = `${String(currentStep + 1).padStart(2, "0")} / 06`;
  progressFill.style.width = `${((currentStep + 1) / screens.length) * 100}%`;
  backButton.hidden = currentStep === 0;
  nextButton.hidden = currentStep === 0
    || currentStep === screens.length - 1
    || (currentStep === 3 && quizAnswers[quizIndex] === undefined);
  nextButton.textContent = currentStep === screens.length - 2
    ? "The big question →"
    : currentStep === 3 && quizAnswers[quizIndex] !== undefined
      ? quizIndex === quizQuestions.length - 1 ? "That’s so us →" : "Next little question →"
      : "Next →";
  screenWrap.scrollIntoView({ behavior: "smooth", block: "start" });
}

function showEnding(id) {
  document.getElementById("save-error").hidden = true;
  responseNoteScreen.hidden = true;
  responseNoteScreen.classList.remove("is-active");
  document.body.classList.toggle("is-celebrating", id === "yes-ending");
  screens.forEach((screen) => {
    screen.hidden = true;
    screen.classList.remove("is-active");
  });
  document.getElementById(id).hidden = false;
  document.getElementById(id).classList.add("is-active");
  stepLabel.textContent = id === "yes-ending" ? "A very happy yes" : "Thank you for sharing";
  stepCount.textContent = "♡";
  progressFill.style.width = "100%";
  backButton.hidden = true;
  nextButton.hidden = true;
  screenWrap.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderQuiz() {
  const item = quizQuestions[quizIndex];
  document.getElementById("quiz-progress-label").textContent = `LITTLE QUESTION 0${quizIndex + 1} / 03`;
  document.getElementById("quiz-question").textContent = item.question;
  document.getElementById("quiz-feedback").textContent = quizAnswers[quizIndex] === undefined
    ? "Go with your heart. There’s no score here."
    : item.replies[quizAnswers[quizIndex]];
  const container = document.getElementById("quiz-options");
  container.replaceChildren();

  item.answers.forEach((answer, answerIndex) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "quiz-option";
    button.classList.toggle("is-selected", quizAnswers[quizIndex] === answerIndex);
    button.setAttribute("aria-pressed", String(quizAnswers[quizIndex] === answerIndex));

    const dot = document.createElement("span");
    dot.className = "option-dot";
    dot.setAttribute("aria-hidden", "true");
    dot.textContent = quizAnswers[quizIndex] === answerIndex ? "✓" : "";
    const text = document.createElement("span");
    text.textContent = answer;
    button.append(dot, text);
    button.addEventListener("click", () => {
      quizAnswers[quizIndex] = answerIndex;
      renderQuiz();
    });
    container.append(button);
  });

  nextButton.hidden = quizAnswers[quizIndex] === undefined;
  if (quizAnswers[quizIndex] !== undefined) {
    nextButton.textContent = quizIndex === quizQuestions.length - 1 ? "That’s so us →" : "Next little question →";
  }
}

function updateQuote() {
  const day = Math.floor(Date.now() / 86400000);
  document.getElementById("daily-quote").textContent = quotes[day % quotes.length];
}

function makeHearts() {
  const layer = document.getElementById("heart-layer");
  const colors = ["#d36f88", "#e7a9a2", "#c887a7", "#e8bd80", "#bd5574"];
  for (let index = 0; index < 38; index += 1) {
    const heart = document.createElement("span");
    heart.className = "burst-heart";
    heart.textContent = Math.random() > 0.22 ? "♥" : "♡";
    heart.style.left = `${Math.random() * 100}%`;
    heart.style.setProperty("--duration", `${3.2 + Math.random() * 3.2}s`);
    heart.style.setProperty("--drift", `${Math.round(Math.random() * 180 - 90)}px`);
    heart.style.setProperty("--spin", `${Math.round(Math.random() * 100 - 50)}deg`);
    heart.style.setProperty("--size", `${14 + Math.random() * 19}px`);
    heart.style.setProperty("--heart-color", colors[index % colors.length]);
    layer.append(heart);
    window.setTimeout(() => heart.remove(), 6800);
  }
}

function finishProposal(response) {
  document.getElementById("no-check").hidden = true;
  pendingResponse = null;
  pendingReason = "";
  reasonInput.value = "";
  showEnding(response === "yes" ? "yes-ending" : "no-ending");
  if (response === "yes") makeHearts();
}

function showReasonPrompt(response) {
  pendingResponse = response;
  pendingReason = "";
  document.getElementById("save-error").hidden = true;
  reasonInput.value = "";
  document.getElementById("response-note-prompt").textContent = response === "yes"
    ? "Your yes is already enough. If you feel like it, you can add a note for Ankit."
    : "Your answer is fully respected, and no explanation is needed. If you want, you can leave a note for Ankit.";
  document.body.classList.remove("is-celebrating");
  screens.forEach((screen) => {
    screen.hidden = true;
    screen.classList.remove("is-active");
  });
  endingScreens.forEach((screen) => {
    screen.hidden = true;
    screen.classList.remove("is-active");
  });
  responseNoteScreen.hidden = false;
  responseNoteScreen.classList.add("is-active");
  stepLabel.textContent = "A little note";
  stepCount.textContent = "♡";
  progressFill.style.width = "100%";
  backButton.hidden = true;
  nextButton.hidden = true;
  screenWrap.scrollIntoView({ behavior: "smooth", block: "start" });
  reasonInput.focus();
}

async function submitProposal(response, reason = "") {
  if (savingResponse) return;
  pendingResponse = response;
  pendingReason = reason.trim();
  if (!document.getElementById("save-consent").checked) {
    finishProposal(response);
    return;
  }

  savingResponse = true;
  document.getElementById("reason-submit").disabled = true;
  document.getElementById("skip-reason").disabled = true;
  document.getElementById("save-error").hidden = true;
  const record = {
    consent: true,
    proposalResponse: response,
    reason: pendingReason,
    quizAnswers: quizQuestions.map((item, index) => ({
      question: item.question,
      answer: item.answers[quizAnswers[index]]
    }))
  };

  try {
    const result = await fetch("/api/responses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(record)
    });
    if (!result.ok) throw new Error(`The local backend returned ${result.status}.`);
    finishProposal(response);
  } catch (error) {
    console.error("Could not save the proposal response:", error);
    document.getElementById("save-error-message").textContent =
      "Your answers couldn’t be shared. Check that the app’s response handler is running, then try again or continue without sharing.";
    document.getElementById("save-error").hidden = false;
  } finally {
    savingResponse = false;
    document.getElementById("reason-submit").disabled = false;
    document.getElementById("skip-reason").disabled = false;
  }
}

document.querySelectorAll("[data-next]").forEach((button) => {
  button.addEventListener("click", () => showStep(currentStep + 1));
});

backButton.addEventListener("click", () => {
  showStep(currentStep - 1);
});

nextButton.addEventListener("click", () => {
  if (currentStep === 3 && quizAnswers[quizIndex] !== undefined) {
    if (quizIndex < quizQuestions.length - 1) {
      quizIndex += 1;
      renderQuiz();
    } else {
      showStep(currentStep + 1);
    }
    return;
  }
  showStep(currentStep + 1);
});

document.getElementById("gift-button").addEventListener("click", (event) => {
  const button = event.currentTarget;
  const opened = button.getAttribute("aria-expanded") !== "true";
  button.setAttribute("aria-expanded", String(opened));
  document.getElementById("gift-note").hidden = !opened;
  document.getElementById("gift-tap-label").textContent = opened ? "your surprise is open" : "tap to unwrap";
  button.querySelector(".gift-box-emoji").textContent = opened ? "💝" : "🎁";
});

document.getElementById("yes-button").addEventListener("click", () => {
  showReasonPrompt("yes");
});

document.getElementById("no-button").addEventListener("click", () => {
  const check = document.getElementById("no-check");
  check.hidden = false;
  document.getElementById("no-confirm").focus();
});

document.getElementById("no-confirm").addEventListener("click", () => {
  showReasonPrompt("no");
});
document.getElementById("no-cancel").addEventListener("click", () => {
  document.getElementById("no-check").hidden = true;
  document.getElementById("no-button").focus();
});
document.getElementById("retry-save").addEventListener("click", () => {
  if (pendingResponse) submitProposal(pendingResponse, pendingReason);
});
document.getElementById("continue-without-saving").addEventListener("click", () => {
  if (pendingResponse) finishProposal(pendingResponse);
});
document.getElementById("response-note-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (pendingResponse) submitProposal(pendingResponse, reasonInput.value);
});
document.getElementById("skip-reason").addEventListener("click", () => {
  if (pendingResponse) submitProposal(pendingResponse);
});

const musicToggle = document.getElementById("music-toggle");
const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 698.46, 659.25, 783.99, 987.77, 783.99, 587.33, 698.46, 880, 698.46];
let musicContext = null;
let musicTimer = null;
let musicPlaying = false;
let musicTransitioning = false;

function playTone(frequency, start, duration, volume, type) {
  const oscillator = musicContext.createOscillator();
  const envelope = musicContext.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(volume, start + 0.07);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(envelope);
  envelope.connect(musicContext.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.03);
}

function scheduleMelody() {
  if (!musicPlaying) return;
  const beat = 0.42;
  const start = musicContext.currentTime + 0.08;
  melody.forEach((frequency, index) => {
    playTone(frequency, start + index * beat, beat * 0.84, 0.045, "sine");
    if (index % 4 === 0) {
      const bassNotes = [261.63, 196, 220, 174.61];
      playTone(bassNotes[index / 4], start + index * beat, beat * 3.7, 0.018, "triangle");
    }
  });
  musicTimer = window.setTimeout(scheduleMelody, melody.length * beat * 1000);
}

musicToggle.addEventListener("click", async () => {
  if (musicTransitioning) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!musicContext && AudioContext) musicContext = new AudioContext();
  if (!musicContext) {
    musicToggle.textContent = "Music unavailable";
    musicToggle.disabled = true;
    return;
  }

  musicTransitioning = true;
  try {
    if (musicPlaying) {
      musicPlaying = false;
      window.clearTimeout(musicTimer);
      await musicContext.suspend();
    } else {
      await musicContext.resume();
      musicPlaying = true;
      scheduleMelody();
    }
    musicToggle.setAttribute("aria-pressed", String(musicPlaying));
    musicToggle.textContent = musicPlaying ? "♫ Pause music" : "♫ Play music";
  } catch (error) {
    console.error("Could not play the background melody:", error);
    musicToggle.textContent = "Music unavailable";
    musicToggle.disabled = true;
  } finally {
    musicTransitioning = false;
  }
});

document.querySelectorAll("[data-restart]").forEach((button) => {
  button.addEventListener("click", () => {
    quizIndex = 0;
    quizAnswers = [];
    pendingResponse = null;
    pendingReason = "";
    document.getElementById("no-check").hidden = true;
    document.getElementById("save-error").hidden = true;
    showStep(0);
    renderQuiz();
  });
});

document.querySelector(".wordmark").addEventListener("click", (event) => {
  event.preventDefault();
  quizIndex = 0;
  quizAnswers = [];
  pendingResponse = null;
  pendingReason = "";
  showStep(0);
  renderQuiz();
});

updateQuote();
renderQuiz();
showStep(0);
