
import { supabase } from "./supabase.js";

const form = document.getElementById("authForm");
const loginTab = document.getElementById("loginTab");
const registerTab = document.getElementById("registerTab");
const usernameGroup = document.getElementById("usernameGroup");
const usernameInput = document.getElementById("username");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const feedback = document.getElementById("authFeedback");
const submitButton = document.getElementById("authSubmit");

let mode = "login";

function setMode(newMode) {
  mode = newMode;

  const registering = mode === "register";

  usernameGroup.classList.toggle("hidden", !registering);
  usernameInput.required = registering;

  document.getElementById("authTitle").textContent =
    registering ? "Create account" : "Sign in";

  document.getElementById("authDescription").textContent =
    registering
      ? "Create your Puzzle Lab player account."
      : "Sign in to access your player account.";

  submitButton.textContent =
    registering ? "Create account" : "Sign in";

  loginTab.classList.toggle("active", !registering);
  registerTab.classList.toggle("active", registering);

  feedback.textContent = "";
}

loginTab.addEventListener("click", () => setMode("login"));
registerTab.addEventListener("click", () => setMode("register"));

form.addEventListener("submit", async event => {
  event.preventDefault();

  submitButton.disabled = true;
  feedback.textContent = "Please wait...";

  const email = emailInput.value.trim();
  const password = passwordInput.value;
  const username = usernameInput.value.trim().toLowerCase();

  try {
    if (mode === "register") {
      if (!/^[a-z0-9_]{3,20}$/.test(username)) {
        throw new Error(
          "Username must be 3–20 characters using letters, numbers or underscores."
        );
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { username }
        }
      });

      if (error) throw error;

      if (data.session) {
        feedback.textContent = "Account created! Redirecting...";
        window.location.href = "index.html";
      } else {
        feedback.textContent =
          "Account created! Check your email to confirm your account.";
      }

    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      window.location.href = "index.html";
    }

  } catch (error) {
    feedback.textContent = error.message;
  } finally {
    submitButton.disabled = false;
  }
});

const { data } = await supabase.auth.getSession();

if (data.session) {
  window.location.href = "index.html";
}
