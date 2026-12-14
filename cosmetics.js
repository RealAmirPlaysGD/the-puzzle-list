// Shared shop cosmetics, profile themes and the helper classes for them.

import { supabase } from "./supabase.js";

export const THEMES = [
  { id: "dark", name: "Midnight", dot: "#0b0b12" },
  { id: "violet", name: "Violet", dot: "#b17bff" },
  { id: "sunset", name: "Sunset", dot: "#ff7a59" },
  { id: "forest", name: "Forest", dot: "#45d19a" },
  { id: "ocean", name: "Ocean", dot: "#48b3ff" }
];

export const COSMETICS = [
  {
    id: "bg_grid",
    type: "background",
    name: "Grid Background",
    cost: 25,
    note: "A soft grid behind your profile."
  },
  {
    id: "bg_stars",
    type: "background",
    name: "Starfield",
    cost: 40,
    note: "A quiet sky of stars."
  },
  {
    id: "bg_aurora",
    type: "background",
    name: "Aurora",
    cost: 100,
    note: "Green and purple light over your profile."
  },
  {
    id: "frame_gold",
    type: "frame",
    name: "Gold Frame",
    cost: 60,
    note: "A gold ring around your picture."
  },
  {
    id: "frame_neon",
    type: "frame",
    name: "Neon Frame",
    cost: 90,
    note: "A bright neon glow."
  },
  {
    id: "frame_fire",
    type: "frame",
    name: "Ember Frame",
    cost: 120,
    note: "A warm ring of embers."
  }
];

const THEME_KEY = "puzzleLabTheme";

export function itemById(id) {
  return COSMETICS.find(item => item.id === id) || null;
}

export function applyTheme(id) {
  const theme = THEMES.some(entry => entry.id === id) ? id : "dark";
  document.documentElement.setAttribute("data-theme", theme);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (error) {
    // A browser with no storage still gets the theme for this page.
  }
  return theme;
}

export function currentTheme() {
  const saved = document.documentElement.getAttribute("data-theme");
  return THEMES.some(entry => entry.id === saved) ? saved : "dark";
}

export function frameClass(id) {
  return id ? "cos-" + id.replace(/_/g, "-") : "";
}

export function backgroundClass(id) {
  return id ? "cos-" + id.replace(/_/g, "-") : "";
}

// Show the display name when there is one, and the username otherwise.
export function nameOf(profile) {
  if (!profile) return "Player";
  return profile.display_name?.trim() || profile.username || "Player";
}

/* ---------- The shop section ---------- */

const shopRoot = document.querySelector("[data-cosmetics-shop]");

function statusLine(message, isError) {
  if (!shopRoot) return;
  const line = shopRoot.querySelector("[data-cosmetics-status]");
  if (!line) return;
  line.textContent = message;
  line.style.color = isError ? "#ff8d9b" : "#65e6a5";
}

async function loadCosmeticShop() {
  const grid = shopRoot.querySelector("[data-cosmetics-grid]");
  grid.replaceChildren();

  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData.session?.user || null;

  let owned = new Set();
  let balance = 0;

  if (user) {
    const [ownedResult, balanceResult] = await Promise.all([
      supabase.from("cosmetic_purchases").select("item_id"),
      supabase.rpc("get_my_balance")
    ]);

    if (ownedResult.error) {
      statusLine("Could not load your cosmetics: " + ownedResult.error.message, true);
    } else {
      owned = new Set((ownedResult.data || []).map(row => row.item_id));
    }

    if (!balanceResult.error) {
      balance = Number(balanceResult.data || 0);
    } else {
      const { data: earned } = await supabase.rpc("get_my_points");
      balance = Number(earned || 0);
    }
  }

  COSMETICS.forEach(item => {
    const card = document.createElement("article");
    card.className = "cos-card";

    const preview = document.createElement("div");
    preview.className = "cos-preview " + backgroundClass(item.id);
    if (item.type === "frame") {
      preview.classList.add("cos-preview-frame");
      preview.innerHTML = '<span class="cos-preview-face ' + frameClass(item.id) + '">◉</span>';
    }

    const eyebrow = document.createElement("div");
    eyebrow.className = "eyebrow";
    eyebrow.textContent = item.type === "frame" ? "PROFILE FRAME" : "PROFILE BACKGROUND";

    const title = document.createElement("h3");
    title.textContent = item.name;

    const note = document.createElement("p");
    note.textContent = item.note;

    const price = document.createElement("div");
    price.className = "cos-price";
    price.textContent = item.cost + " points";

    const button = document.createElement("button");
    button.type = "button";
    button.className = "button";

    if (owned.has(item.id)) {
      button.textContent = "Owned";
      button.disabled = true;
    } else if (!user) {
      button.textContent = "Sign in to buy";
      button.disabled = true;
    } else {
      button.textContent = "Buy";
      button.addEventListener("click", async () => {
        button.disabled = true;
        button.textContent = "Buying...";

        const { data, error } = await supabase.rpc("buy_cosmetic", {
          p_item_id: item.id,
          p_cost: item.cost
        });

        if (error) {
          statusLine("Could not buy this item: " + error.message, true);
          button.textContent = "Buy";
          button.disabled = false;
          return;
        }

        if (data === "ok") {
          statusLine(item.name + " is yours. Put it on in My profile.", false);
          document.querySelectorAll("[data-score]").forEach(el => {
            el.textContent = String(Math.max(balance - item.cost, 0));
          });
          await loadCosmeticShop();
        } else if (data === "not_enough_points") {
          statusLine("You do not have enough points yet.", true);
          button.textContent = "Buy";
          button.disabled = false;
        } else if (data === "owned") {
          statusLine("You already own this item.", true);
          await loadCosmeticShop();
        } else {
          statusLine("Could not buy this item.", true);
          button.textContent = "Buy";
          button.disabled = false;
        }
      });
    }

    card.append(preview, eyebrow, title, note, price, button);
    grid.appendChild(card);
  });

  if (user) {
    statusLine("You have " + balance + " points to spend.", false);
  } else {
    statusLine("Sign in to buy cosmetics with your points.", false);
  }
}

if (shopRoot) {
  loadCosmeticShop();
}
