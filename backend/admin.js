const answerList = document.getElementById("answer-list");
const statusLabel = document.getElementById("admin-status");
const clearButton = document.getElementById("clear-answers");
const description = document.getElementById("admin-description");

function makeTextElement(tag, className, value) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = value;
  return element;
}

function renderResponses(responses) {
  answerList.replaceChildren();
  clearButton.hidden = responses.length === 0;
  statusLabel.textContent = `${responses.length} saved response${responses.length === 1 ? "" : "s"}`;

  if (responses.length === 0) {
    answerList.append(makeTextElement("p", "empty-state", "No answers have been saved yet. Neha can choose to opt in on the welcome screen."));
    return;
  }

  responses.slice().reverse().forEach((response, index) => {
    const card = document.createElement("article");
    card.className = "answer-card";
    card.append(makeTextElement("h2", "", `Response ${responses.length - index}`));
    const date = new Date(response.receivedAt);
    card.append(makeTextElement("p", "answer-time", Number.isNaN(date.getTime()) ? response.receivedAt : date.toLocaleString()));
    card.append(makeTextElement("p", "answer-response", `Proposal answer: ${response.proposalResponse === "yes" ? "Yes ❤️" : "No, thank you"}`));
    const reason = typeof response.reason === "string" && response.reason.trim()
      ? response.reason.trim()
      : "No note shared.";
    card.append(makeTextElement("p", "answer-reason", `Her note: ${reason}`));

    response.quizAnswers.forEach((answer) => {
      const item = document.createElement("div");
      item.className = "answer-item";
      item.append(makeTextElement("p", "answer-question", answer.question));
      item.append(makeTextElement("p", "answer-value", answer.answer));
      card.append(item);
    });
    answerList.append(card);
  });
}

async function loadResponses() {
  statusLabel.textContent = "Loading saved answers…";
  try {
    const response = await fetch("/api/responses", { cache: "no-store" });
    if (!response.ok) throw new Error(`The responses API returned ${response.status}.`);
    renderResponses(await response.json());
  } catch (error) {
    console.error("Could not load saved answers:", error);
    answerList.replaceChildren(makeTextElement("p", "error-state", "Could not load saved answers. Make sure the local backend is running, then try again."));
    clearButton.hidden = true;
    statusLabel.textContent = "Unable to load answers";
  }
}

clearButton.addEventListener("click", async () => {
  if (!window.confirm("Clear all saved answers? This cannot be undone.")) return;
  clearButton.disabled = true;
  try {
    const response = await fetch("/api/responses", { method: "DELETE" });
    if (!response.ok) throw new Error(`The responses API returned ${response.status}.`);
    await loadResponses();
  } catch (error) {
    console.error("Could not clear saved answers:", error);
    statusLabel.textContent = "Could not clear answers. Please try again.";
  } finally {
    clearButton.disabled = false;
  }
});

const isLocalBackend = ["localhost", "127.0.0.1"].includes(window.location.hostname);
if (isLocalBackend) {
  description.textContent = "Local responses are stored on this computer. Only answers saved with Neha’s permission appear here.";
  loadResponses();
} else {
  description.textContent = "The Vercel version emails opted-in answers to your configured inbox. They are not stored in a web results page.";
  document.querySelector(".admin-actions").hidden = true;
  answerList.replaceChildren(makeTextElement("p", "empty-state", "Check the inbox configured in your Vercel environment variables for her answers."));
  statusLabel.textContent = "Email delivery";
}
