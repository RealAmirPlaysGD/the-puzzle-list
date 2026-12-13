
import { supabase } from "./supabase.js";
import { getPaymentLink } from "./payments.js";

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

// VIP members collect 5 extra points, one time each day.
async function setupVipBonus() {
  const card = document.querySelector("[data-vip-card]");
  const button = document.querySelector("[data-vip-claim]");
  const status = document.querySelector("[data-vip-status]");

  if (!card || !button || !status || !currentUser) return;

  card.classList.add("hidden");

  const { data: badges, error } = await supabase
    .from("user_badges")
    .select("badge_id")
    .eq("user_id", currentUser.id);

  if (error) {
    console.error("Badge error:", error.message);
    return;
  }

  const isVip = (badges || []).some(item => item.badge_id === "vip");

  if (!isVip) return;

  const bonusId = "vip_bonus_" + new Date().toISOString().slice(0, 10);

  function showCollected(collected) {
    button.disabled = collected;
    button.textContent = collected
      ? "✓ Collected today"
      : "✦ Collect 5 points";
    status.textContent = collected
      ? "Come back tomorrow for 5 more points."
      : "VIP members get 5 extra points each day.";
  }

  const { data: collectedToday } = await supabase
    .from("puzzle_completions")
    .select("id")
    .eq("user_id", currentUser.id)
    .eq("puzzle_id", bonusId)
    .limit(1);

  showCollected(Boolean(collectedToday && collectedToday.length));

  card.classList.remove("hidden");

  if (button.dataset.vipWired) return;

  button.dataset.vipWired = "true";

  button.addEventListener("click", async () => {
    button.disabled = true;
    status.textContent = "Collecting...";

    const { error: claimError } = await supabase.rpc(
      "claim_vip_daily_bonus"
    );

    if (claimError) {
      status.textContent = claimError.message;
      button.disabled = false;
      return;
    }

    notify("You got 5 VIP points!");
    showCollected(true);
    await updateAccount();
  });
}

// The shop: the VIP title opens the VIP menu, and each plan picks a price.
function setupVipMenu() {
  const banner = document.querySelector("[data-vip-open]");
  const menu = document.querySelector("[data-vip-menu]");

  if (!banner || !menu) return;

  banner.addEventListener("click", () => {
    const open = menu.classList.contains("hidden");

    menu.classList.toggle("hidden", !open);
    banner.setAttribute("aria-expanded", String(open));

    if (open) menu.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  document.querySelectorAll("[data-vip-plan-options]").forEach(options => {
    options.querySelectorAll("[data-vip-price]").forEach(button => {
      button.addEventListener("click", () => {
        options.querySelectorAll("[data-vip-price]").forEach(item => {
          item.classList.toggle("selected", item === button);
        });
      });
    });
  });

  document.querySelectorAll("[data-vip-buy]").forEach(button => {
    button.addEventListener("click", () => {
      const plan = button.closest(".vip-plan");
      const chosen = plan?.querySelector("[data-vip-price].selected");
      const link = getPaymentLink(
        plan?.dataset.vipPlan,
        chosen?.dataset.vipPrice
      );

      if (!link) {
        notify("Payment links are not set up yet.");
        return;
      }

      if (!currentUser) {
        notify("Sign in first. Then your VIP goes to your account.");
        window.location.href = "auth.html";
        return;
      }

      const url = new URL(link);

      if (currentUser.email) {
        url.searchParams.set("prefilled_email", currentUser.email);
      }

      url.searchParams.set("client_reference_id", currentUser.id);

      window.location.href = url.toString();
    });
  });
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
    document.querySelectorAll("[data-solved]").forEach(el => {
      el.textContent = "0";
    });
    document.querySelectorAll("[data-account-card]").forEach(el => {
      el.classList.add("hidden");
    });
    document.querySelectorAll("[data-vip-card]").forEach(el => {
      el.classList.add("hidden");
    });
    document.querySelectorAll("[data-username]").forEach(el => {
      el.textContent = "player";
    });

    return;
  }

  document.querySelectorAll("[data-account-card]").forEach(el => {
    el.classList.remove("hidden");
  });

  await setupVipBonus();

  const [profileResult, solvedResult] = await Promise.all([
    supabase.from("profiles").select("username").eq("id", currentUser.id).maybeSingle(),
    supabase.from("puzzle_completions").select("*", { count: "exact", head: true }).eq("user_id", currentUser.id).not("puzzle_id", "like", "vip_bonus_%")
  ]);
  if (profileResult.error) console.error("Profile error:", profileResult.error.message);
  if (solvedResult.error) console.error("Puzzle count error:", solvedResult.error.message);
  document.querySelectorAll("[data-username]").forEach(el => {
    el.textContent = profileResult.data?.username || currentUser.user_metadata?.username || "player";
  });
  document.querySelectorAll("[data-solved]").forEach(el => {
    el.textContent = solvedResult.count ?? 0;
  });

  const { data: points, error } = await supabase.rpc("get_my_points");

  if (error) {
    console.error("Points error:", error.message);
    return;
  }

  document.querySelectorAll("[data-score]").forEach(el => {
    el.textContent = points ?? 0;
  });
}

function startPuzzle(key, categoryLabel) {
  const puzzle = puzzleData[key];
  const panel = document.querySelector("#puzzlePanel");

  if (!puzzle || !panel) return;

  currentPuzzle = key;

  panel.innerHTML = `
    <div class="eyebrow">${categoryLabel || puzzle.category}</div>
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
  setupVipMenu();

  if (new URLSearchParams(window.location.search).get("vip") === "success") {
    notify("Thank you! Stripe will confirm your payment.");
  }

  const pagePuzzle = document.body.dataset.puzzle;

  if (pagePuzzle === "daily") {
    setupDaily();
  } else if (pagePuzzle) {
    startPuzzle(pagePuzzle);
  }

  await updateAccount();

  const savedDifficulty = getSavedDifficulty();
  document.querySelectorAll("[data-difficulty]").forEach(el => el.textContent = savedDifficulty);
  document.querySelectorAll("[data-difficulty-choice]").forEach(button => {
    const selected = button.dataset.difficultyChoice === savedDifficulty;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
    button.addEventListener("click", () => {
      const difficulty = button.dataset.difficultyChoice;
      if (!DIFFICULTIES.includes(difficulty)) return;
      localStorage.setItem(DIFFICULTY_STORAGE_KEY, difficulty);
      document.querySelectorAll("[data-difficulty]").forEach(el => el.textContent = difficulty);
      document.querySelectorAll("[data-difficulty-choice]").forEach(option => {
        const isSelected = option === button;
        option.classList.toggle("selected", isSelected);
        option.setAttribute("aria-pressed", String(isSelected));
      });
    });
  });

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

const DAILY_HISTORY_DAYS = 7;

const DIFFICULTY_STORAGE_KEY = "puzzleLabDifficulty";
const DIFFICULTIES = ["Easy", "Medium", "Hard"];

// One puzzle per day, in this order. The same order gives the same
// puzzle to every player on the same day.
const DAILY_ROTATION = [
  "daily",
  "logic",
  "math",
  "word",
  "mystery",
  "visual",
  "secret"
];

function getDailyKey(now = new Date()) {
  const firstDay = Date.UTC(2026, 0, 1);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.floor((today - firstDay) / 86400000);
  const index =
    ((days % DAILY_ROTATION.length) + DAILY_ROTATION.length) % DAILY_ROTATION.length;

  return DAILY_ROTATION[index];
}

function formatToday(now = new Date()) {
  return now.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

function formatShortDay(date) {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function dayKey(date) {
  return date.getFullYear() + "-" + (date.getMonth() + 1) + "-" + date.getDate();
}

function addDays(date, days) {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() + days);
  return copy;
}

// The daily page: show today's puzzle and a small list of past days.
function setupDaily() {
  const today = new Date();
  const list = document.querySelector("[data-daily-history-list]");
  const toggle = document.querySelector("[data-daily-history]");

  function show(date) {
    const key = getDailyKey(date);

    startPuzzle(key, "DAILY CHALLENGE · " + puzzleData[key].category);

    document.querySelectorAll("[data-daily-date]").forEach(el => {
      el.textContent =
        "" + formatToday(date) + " · " + puzzleData[key].category.toLowerCase();
    });

    document.querySelectorAll("[data-daily-day]").forEach(button => {
      const active = button.dataset.dailyDay === dayKey(date);
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  if (toggle && list) {
    for (let offset = 0; offset <= DAILY_HISTORY_DAYS; offset += 1) {
      const date = addDays(today, -offset);
      const key = getDailyKey(date);
      const button = document.createElement("button");

      button.type = "button";
      button.className = "daily-history-item";
      button.dataset.dailyDay = dayKey(date);
      button.textContent =
        (offset === 0 ? "Today" : formatShortDay(date)) +
        " · " + puzzleData[key].category.toLowerCase();
      button.addEventListener("click", () => show(date));

      list.appendChild(button);
    }

    toggle.addEventListener("click", () => {
      const hidden = list.classList.toggle("hidden");
      toggle.setAttribute("aria-expanded", String(!hidden));
    });
  }

  show(today);
}

function getSavedDifficulty() {
  const saved = localStorage.getItem(DIFFICULTY_STORAGE_KEY);
  return DIFFICULTIES.includes(saved) ? saved : "Easy";
}
