
import { supabase } from "./supabase.js";

let currentUser = null;
let currentPuzzle = null;

const puzzleData = {
  daily: {
    title: "The daily brain teaser",
    category: "DAILY CHALLENGE",
    question: "What has keys but cannot open locks?",
    answers: ["piano", "a piano"],
    hint: "You might find one in a music room."
  },
  logic: {
    title: "Think it through",
    category: "LOGIC PUZZLE",
    question: "A farmer has 17 sheep. All but 9 run away. How many are left?",
    answers: ["9", "nine"],
    hint: "All but 9 means every sheep except nine."
  },
  math: {
    title: "Complete the sequence",
    category: "NUMBER PUZZLE",
    question: "2, 4, 8, 16, __",
    answers: ["32"],
    hint: "Each number is multiplied by the same amount."
  },
  word: {
    title: "A curious word",
    category: "WORD PUZZLE",
    question: "What five-letter word becomes shorter when you add two letters to it?",
    answers: ["short"],
    hint: "It describes length."
  },
  mystery: {
    title: "The missing page",
    category: "MYSTERY FILE",
    question: "In a book, what number comes immediately after page 9?",
    answers: ["10", "ten"],
    hint: "Count forward normally."
  },
  visual: {
    title: "Spot the pattern",
    category: "PATTERN LAB",
    question: "▲ ● ▲ ● ▲ ?",
    answers: ["circle", "●", "dot"],
    hint: "The two shapes take turns."
  },
  secret: {
    title: "You found the hidden puzzle",
    category: "CLASSIFIED",
    question: "I am always in front of you, but can never be seen. What am I?",
    answers: ["future", "the future"],
    hint: "It has not happened yet."
  }
};

function notify(message) {
  let toast = document.querySelector(".toast");

  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    document.body.appendChild(toast);
  }

  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => toast.classList.remove("show"), 2400);
}

async function updateAccount() {
  const { data } = await supabase.auth.getSession();
  currentUser = data.session?.user ?? null;

  const signIn = document.querySelector("[data-auth-link]");
  const signOut = document.querySelector("[data-signout]");

  if (signIn) signIn.classList.toggle("hidden", !!currentUser);
  if (signOut) signOut.classList.toggle("hidden", !currentUser);

  if (!currentUser) {
    document.querySelectorAll("[data-score]").forEach(el => {
      el.textContent = "0";
    });

    return;
  }

  const { data: points, error } = await supabase.rpc("get_my_points");

  if (error) {
    console.error("Points error:", error.message);
    return;
  }

  document.querySelectorAll("[data-score]").forEach(el => {
    el.textContent = points ?? 0;
  });
}

function startPuzzle(key) {
  const puzzle = puzzleData[key];
  const panel = document.querySelector("#puzzlePanel");

  if (!puzzle || !panel) return;

  currentPuzzle = key;

  panel.innerHTML = `
    <div class="eyebrow">${puzzle.category}</div>
    <h2>${puzzle.title}</h2>
    <div class="puzzle-question">${puzzle.question}</div>

    <input id="puzzleAnswer"
      type="text"
      placeholder="Type your answer..."
      autocomplete="off">

    <button class="button" id="submitAnswer">
      Submit answer
    </button>

    <button class="button secondary" id="showHint">
      Get a hint
    </button>

    <div class="feedback" id="feedback"></div>
  `;

  document.querySelector("#submitAnswer")
    .addEventListener("click", checkAnswer);

  document.querySelector("#showHint")
    .addEventListener("click", () => {
      document.querySelector("#feedback").textContent =
        "Hint: " + puzzle.hint;
    });

  document.querySelector("#puzzleAnswer")
    .addEventListener("keydown", event => {
      if (event.key === "Enter") checkAnswer();
    });
}

async function checkAnswer() {
  if (!currentPuzzle) return;

  const feedback = document.querySelector("#feedback");
  const answer = document.querySelector("#puzzleAnswer").value.trim();

  if (!currentUser) {
    feedback.textContent = "Please sign in before submitting puzzles.";
    feedback.style.color = "#ffbd70";
    return;
  }

  if (!answer) {
    feedback.textContent = "Enter an answer first.";
    return;
  }

  const submitButton = document.querySelector("#submitAnswer");
  submitButton.disabled = true;

  feedback.textContent = "Checking answer...";

  try {
    const { data, error } = await supabase.rpc(
      "submit_puzzle_answer",
      {
        p_puzzle_id: currentPuzzle,
        p_answer: answer
      }
    );

    if (error) throw error;

    const result = Array.isArray(data) ? data[0] : data;

    if (result.status === "correct") {
      feedback.textContent =
        `Correct! You earned ${result.points_awarded} points.`;

      feedback.style.color = "#65e6a5";
      notify("Puzzle completed!");

    } else if (result.status === "already_completed") {
      feedback.textContent =
        "Correct! You already completed this puzzle.";

      feedback.style.color = "#65e6a5";

    } else {
      feedback.textContent = "Not quite. Try again!";
      feedback.style.color = "#ff8d9b";
    }

    await updateAccount();

  } catch (error) {
    feedback.textContent = error.message;
    feedback.style.color = "#ff8d9b";
  } finally {
    submitButton.disabled = false;
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  await updateAccount();

  document.querySelectorAll("[data-start-puzzle]").forEach(button => {
    button.addEventListener("click", () => {
      startPuzzle(button.dataset.startPuzzle);
    });
  });

  document.querySelector("[data-signout]")?.addEventListener("click", async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      notify(error.message);
      return;
    }

    window.location.href = "index.html";
  });

  supabase.auth.onAuthStateChange(() => {
    updateAccount();
  });
});
