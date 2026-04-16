/**
 * auth.js — Authentication logic for TaskFlow login/register page
 */

// ─── Redirect to dashboard if already authenticated ───
(async () => {
  const res = await apiFetch("/auth/me");
  if (res && res.ok) {
    window.location.href = "/dashboard";
  }
})();

// ─── Tab Switching ───
function switchTab(tab) {
  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");
  const tabLogin = document.getElementById("tab-login");
  const tabRegister = document.getElementById("tab-register");

  clearAllErrors();

  if (tab === "login") {
    loginForm.classList.remove("hidden");
    registerForm.classList.add("hidden");
    tabLogin.classList.add("active");
    tabRegister.classList.remove("active");
    tabLogin.setAttribute("aria-selected", "true");
    tabRegister.setAttribute("aria-selected", "false");
  } else {
    loginForm.classList.add("hidden");
    registerForm.classList.remove("hidden");
    tabLogin.classList.remove("active");
    tabRegister.classList.add("active");
    tabLogin.setAttribute("aria-selected", "false");
    tabRegister.setAttribute("aria-selected", "true");
  }
}

function clearAllErrors() {
  document.querySelectorAll(".form-error").forEach(el => {
    el.textContent = "";
    el.classList.remove("visible");
  });
}

function showError(id, msg) {
  const el = document.getElementById(id);
  if (el) { el.textContent = msg; el.classList.add("visible"); }
}

function setLoading(formType, loading) {
  const btn = document.getElementById(`${formType}-submit-btn`);
  const text = document.getElementById(`${formType}-btn-text`);
  const spinner = document.getElementById(`${formType}-spinner`);
  if (!btn) return;
  btn.disabled = loading;
  text.textContent = loading ? (formType === "login" ? "Signing in…" : "Creating account…") : (formType === "login" ? "Sign In" : "Create Account");
  spinner.classList.toggle("hidden", !loading);
}

// ─── Login ───
document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  clearAllErrors();

  const identifier = document.getElementById("login-identifier").value.trim();
  const password = document.getElementById("login-password").value;

  let valid = true;
  if (!identifier) { showError("login-identifier-error", "Email or username is required"); valid = false; }
  if (!password) { showError("login-password-error", "Password is required"); valid = false; }
  if (!valid) return;

  setLoading("login", true);
  const res = await apiFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify({ identifier, password }),
  });
  setLoading("login", false);

  if (!res) return;
  if (res.ok) {
    showToast("Welcome back! Redirecting…", "success");
    setTimeout(() => { window.location.href = "/dashboard"; }, 700);
  } else {
    showError("login-general-error", res.data.error || "Login failed. Please try again.");
  }
});

// ─── Register ───
document.getElementById("register-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  clearAllErrors();

  const username = document.getElementById("reg-username").value.trim();
  const email = document.getElementById("reg-email").value.trim();
  const password = document.getElementById("reg-password").value;
  const confirm = document.getElementById("reg-confirm").value;

  let valid = true;
  if (!username) { showError("reg-username-error", "Username is required"); valid = false; }
  if (!email || !email.includes("@")) { showError("reg-email-error", "Valid email is required"); valid = false; }
  if (password.length < 6) { showError("reg-password-error", "Password must be at least 6 characters"); valid = false; }
  if (password !== confirm) { showError("reg-confirm-error", "Passwords do not match"); valid = false; }
  if (!valid) return;

  setLoading("register", true);
  const res = await apiFetch("/auth/register", {
    method: "POST",
    body: JSON.stringify({ username, email, password }),
  });
  setLoading("register", false);

  if (!res) return;
  if (res.ok) {
    showToast("Account created! Welcome to TaskFlow 🎉", "success");
    setTimeout(() => { window.location.href = "/dashboard"; }, 700);
  } else {
    showError("reg-general-error", res.data.error || "Registration failed. Please try again.");
  }
});
