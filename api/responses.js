const QUIZ_QUESTIONS = [
  {
    question: "Our perfect little date sounds like…",
    answers: ["A cozy chai and a long chat", "A snack-finding adventure", "A slow stroll and a pretty sunset"]
  },
  {
    question: "The best thing to bring along to any day is…",
    answers: ["A reason to laugh", "A little kindness", "Room to be ourselves"]
  },
  {
    question: "Let’s always make a little time for…",
    answers: ["Tiny spontaneous adventures", "Slow, unhurried conversations", "A treat just because"]
  }
];

function sendError(res, status, message) {
  res.setHeader("Cache-Control", "no-store");
  return res.status(status).json({ error: message });
}

function parseSubmission(body) {
  if (typeof body === "string") return JSON.parse(body);
  return body;
}

function validateSubmission(body) {
  if (!body || body.consent !== true || !["yes", "no"].includes(body.proposalResponse)) return null;
  if (!Array.isArray(body.quizAnswers) || body.quizAnswers.length !== QUIZ_QUESTIONS.length) return null;
  if (body.reason !== undefined && typeof body.reason !== "string") return null;
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  if (reason.length > 500) return null;

  const answers = [];
  for (const [index, submitted] of body.quizAnswers.entries()) {
    const expected = QUIZ_QUESTIONS[index];
    if (
      !submitted
      || submitted.question !== expected.question
      || !expected.answers.includes(submitted.answer)
    ) return null;
    answers.push({ question: expected.question, answer: submitted.answer });
  }
  return { proposalResponse: body.proposalResponse, reason, quizAnswers: answers };
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function makeEmailContent(submission) {
  const proposalAnswer = submission.proposalResponse === "yes" ? "Yes ❤️" : "No, thank you";
  const plainAnswers = submission.quizAnswers
    .map(({ question, answer }, index) => `${index + 1}. ${question}\n   ${answer}`)
    .join("\n\n");
  const htmlAnswers = submission.quizAnswers
    .map(({ question, answer }, index) =>
      `<li><strong>${index + 1}. ${escapeHtml(question)}</strong><br>${escapeHtml(answer)}</li>`
    )
    .join("");
  const reasonText = submission.reason ? `\n\nHer note:\n${submission.reason}` : "";
  const reasonHtml = submission.reason
    ? `<p><strong>Her note:</strong><br>${escapeHtml(submission.reason)}</p>`
    : "";

  return {
    subject: "Neha completed your little proposal app",
    text: `Proposal answer: ${proposalAnswer}${reasonText}\n\nQuiz answers:\n\n${plainAnswers}`,
    html: `<h1>Neha’s answers</h1><p><strong>Proposal answer:</strong> ${escapeHtml(proposalAnswer)}</p>${reasonHtml}<h2>Quiz answers</h2><ol>${htmlAnswers}</ol>`
  };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendError(res, 405, "Method not allowed.");
  }

  const contentLength = Number(req.headers["content-length"] || 0);
  if (contentLength > 8192) return sendError(res, 413, "Response is too large.");

  const origin = req.headers.origin;
  if (origin) {
    let originHost;
    try {
      originHost = new URL(origin).host.toLowerCase();
    } catch {
      return sendError(res, 403, "Cross-origin submissions are not accepted.");
    }
    if (originHost !== String(req.headers.host || "").toLowerCase()) {
      return sendError(res, 403, "Cross-origin submissions are not accepted.");
    }
  }

  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL || !process.env.RESPONSE_EMAIL) {
    return sendError(res, 503, "Email delivery is not configured.");
  }

  let submission;
  try {
    submission = validateSubmission(parseSubmission(req.body));
  } catch {
    return sendError(res, 400, "The response body is not valid JSON.");
  }
  if (!submission) {
    return sendError(res, 400, "The opt-in, quiz answers, or proposal response are invalid.");
  }

  try {
    const email = makeEmailContent(submission);
    const providerResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL,
        to: [process.env.RESPONSE_EMAIL],
        subject: email.subject,
        text: email.text,
        html: email.html
      })
    });

    if (!providerResponse.ok) {
      const errorDetail = await providerResponse.text();
      console.error("Email provider rejected the response:", providerResponse.status, errorDetail);
      return sendError(res, 502, "The email provider could not deliver the answers.");
    }

    return res.status(200).json({ sent: true });
  } catch (error) {
    console.error("Could not email the proposal response:", error);
    return sendError(res, 502, "Could not deliver the answers by email.");
  }
}
