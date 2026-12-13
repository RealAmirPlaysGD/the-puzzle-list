const puzzleData = {
  daily: {
    title: "The daily brain teaser",
    category: "DAILY CHALLENGE",
    question: "What has keys but cannot open locks?",
    answers: ["piano", "a piano"],
    hint: "You might find one in a music room.",
    points: 20
  },
  logic: {
    title: "Think it through",
    category: "LOGIC PUZZLE",
    question: "A farmer has 17 sheep. All but 9 run away. How many are left?",
    answers: ["9", "nine"],
    hint: "All but 9 means every sheep except nine.",
    points: 10
  },
  math: {
    title: "Complete the sequence",
    category: "NUMBER PUZZLE",
    question: "2, 4, 8, 16, __",
    answers: ["32"],
    hint: "Each number is multiplied by the same amount.",
    points: 10
  },
  word: {
    title: "A curious word",
    category: "WORD PUZZLE",
    question: "What five-letter word becomes shorter when you add two letters to it?",
    answers: ["short"],
    hint: "It describes length.",
    points: 10
  },
  mystery: {
    title: "The missing page",
    category: "MYSTERY FILE",
    question: "In a book, what number comes immediately after page 9?",
    answers: ["10", "ten"],
    hint: "Count forward normally. Don't overthink it.",
    points: 10
  },
  visual: {
    title: "Spot the pattern",
    category: "PATTERN LAB",
    question: "▲ ● ▲ ● ▲ ?",
    answers: ["circle", "●", "dot"],
    hint: "The two shapes take turns.",
    points: 10
  },
  secret: {
    title: "You found the hidden puzzle",
    category: "CLASSIFIED",
    question: "I am always in front of you, but can never be seen. What am I?",
    answers: ["future", "the future"],
    hint: "It has not happened yet.",
    points: 50
  }
};

function getSaved(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

let score = getSaved("puzzleLabScore", 0);
let solved = getSaved("puzzleLabSolved", []);
let difficulty = getSaved("puzzleLabDifficulty", "Easy");
let currentPuzzle = null;
let hintUsed = false;

function saveProgress() {
  localStorage.setItem("puzzleLabScore", JSON.stringify(score));
  localStorage.setItem("puzzleLabSolved", JSON.stringify(solved));
  localStorage.setItem("puzzleLabDifficulty", JSON.stringify(difficulty));
}

function updateStats() {
  document.querySelectorAll("[data-score]").forEach(el => el.textContent = score);
  document.querySelectorAll("[data-solved]").forEach(el => el.textContent = solved.length);
  document.querySelectorAll("[data-difficulty]").forEach(el => el.textContent = difficulty);
}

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

function startPuzzle(key) {
  const puzzle = puzzleData[key];
  if (!puzzle) return;

  currentPuzzle = key;
  hintUsed = false;

  const panel = document.querySelector("#puzzlePanel");
  if (!panel) return;

  panel.innerHTML = `
    <div class="eyebrow">${puzzle.category}</div>
    <h2>${puzzle.title}</h2>
    <div class="puzzle-question">${puzzle.question}</div>
    <input id="puzzleAnswer" type="text" placeholder="Type your answer..." autocomplete="off">
    <button class="button" id="submitAnswer">Submit answer</button>
    <button class="button secondary" id="showHint">Get a hint</button>
    <div class="feedback" id="feedback"></div>
  `;

  document.querySelector("#submitAnswer").addEventListener("click", checkAnswer);
  document.querySelector("#showHint").addEventListener("click", showHint);
  document.querySelector("#puzzleAnswer").addEventListener("keydown", event => {
    if (event.key === "Enter") checkAnswer();
  });

  document.querySelector("#puzzleAnswer").focus();
}

function checkAnswer() {
  if (!currentPuzzle) return;

  const answer = document.querySelector("#puzzleAnswer").value.trim().toLowerCase();
  const puzzle = puzzleData[currentPuzzle];
  const feedback = document.querySelector("#feedback");

  if (!answer) {
    feedback.textContent = "Enter an answer first.";
    feedback.style.color = "#ffbd70";
    return;
  }

  if (puzzle.answers.includes(answer)) {
    if (!solved.includes(currentPuzzle)) {
      const multiplier = difficulty === "Hard" ? 2 : difficulty === "Medium" ? 1.5 : 1;
      score += Math.round(puzzle.points * multiplier);
      solved.push(currentPuzzle);
      saveProgress();
      updateStats();
      feedback.textContent = "Correct! You earned points.";
    } else {
      feedback.textContent = "Correct! You've already completed this puzzle.";
    }

    feedback.style.color = "#65e6a5";
    notify("Puzzle completed!");
  } else {
    feedback.textContent = "Not quite. Try again!";
    feedback.style.color = "#ff8d9b";
  }
}

function showHint() {
  if (!currentPuzzle) return;
  document.querySelector("#feedback").textContent = "Hint: " + puzzleData[currentPuzzle].hint;
  document.querySelector("#feedback").style.color = "#6de4e0";
}

document.addEventListener("DOMContentLoaded", () => {
  updateStats();

  document.querySelectorAll("[data-start-puzzle]").forEach(button => {
    button.addEventListener("click", () => startPuzzle(button.dataset.startPuzzle));
  });

  document.querySelectorAll("[data-difficulty-choice]").forEach(button => {
    button.classList.toggle("selected", button.dataset.difficultyChoice === difficulty);

    button.addEventListener("click", () => {
      difficulty = button.dataset.difficultyChoice;
      saveProgress();

      document.querySelectorAll("[data-difficulty-choice]").forEach(option => {
        option.classList.toggle("selected", option === button);
      });

      updateStats();
      notify("Difficulty set to " + difficulty);
    });
  });
});
