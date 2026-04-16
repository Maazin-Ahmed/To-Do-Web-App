/**
 * api.js — Centralized API fetch wrapper for TaskFlow
 */

const API_BASE = "/api";

/**
 * Core fetch wrapper — includes credentials (cookies) on every request
 */
async function apiFetch(endpoint, options = {}) {
  const defaults = {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  };

  const config = { ...defaults, ...options, headers: { ...defaults.headers, ...(options.headers || {}) } };

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, config);

    // Redirect to login on 401 (unauthorized)
    if (res.status === 401) {
      const onDashboard = window.location.pathname.includes("dashboard");
      if (onDashboard) {
        showToast("Session expired. Please sign in again.", "error");
        setTimeout(() => { window.location.href = "/"; }, 1500);
      }
      return null;
    }

    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    console.error("API error:", err);
    return { ok: false, status: 0, data: { error: "Network error. Please try again." } };
  }
}

/* ─── Toast helper (used everywhere) ─── */
function showToast(message, type = "info", duration = 3500) {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  const icons = { success: "✅", error: "❌", info: "ℹ️" };
  toast.innerHTML = `<span>${icons[type] || "ℹ️"}</span><span>${message}</span>`;
  toast.onclick = () => toast.remove();
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(100%)";
    toast.style.transition = "all 0.3s ease";
    setTimeout(() => toast.remove(), 300);
  }, duration);
}
