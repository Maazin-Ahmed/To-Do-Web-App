/**
 * app.js — Main dashboard logic for TaskFlow
 */

// ─── State ───
let currentUser = null;
let allCategories = [];
let taskToDelete = null;
let searchTimeout = null;

// ─── Init ───
(async () => {
  const res = await apiFetch("/auth/me");
  if (!res || !res.ok) {
    window.location.href = "/";
    return;
  }
  currentUser = res.data.user;
  renderUserInfo();
  await Promise.all([loadCategories(), loadTasks(), loadStats()]);
})();

// ─── User Info ───
function renderUserInfo() {
  const initials = currentUser.username.slice(0, 2).toUpperCase();
  document.getElementById("user-avatar-initials").textContent = initials;
  document.getElementById("sidebar-username").textContent = currentUser.username;
  document.getElementById("sidebar-email").textContent = currentUser.email;
}

async function logout() {
  await apiFetch("/auth/logout", { method: "POST" });
  window.location.href = "/";
}

// ─── Section Navigation ───
function showSection(name) {
  document.querySelectorAll(".content-area").forEach(s => s.classList.add("hidden"));
  document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));

  document.getElementById(`section-${name}`).classList.remove("hidden");
  document.getElementById(`nav-${name}`).classList.add("active");
  document.getElementById("topbar-title").textContent = name === "tasks" ? "My Tasks" : "Categories";
  document.getElementById("search-bar-wrap") // search only relevant for tasks
  document.getElementById("add-task-btn").classList.toggle("hidden", name !== "tasks");

  if (name === "categories") loadCategoryGrid();
}

// ─── Stats ───
async function loadStats() {
  const res = await apiFetch("/tasks/stats");
  if (!res || !res.ok) return;
  const s = res.data;

  animateCounter("stat-total", s.total);
  animateCounter("stat-completed", s.completed);
  animateCounter("stat-progress", s.in_progress);
  animateCounter("stat-overdue", s.overdue);

  const pct = s.total > 0 ? (s.completed / s.total * 100) : 0;
  const inPct = s.total > 0 ? (s.in_progress / s.total * 100) : 0;
  const ovPct = s.total > 0 ? (s.overdue / s.total * 100) : 0;

  setTimeout(() => {
    document.getElementById("stat-completed-bar").style.width = `${pct}%`;
    document.getElementById("stat-progress-bar").style.width = `${inPct}%`;
    document.getElementById("stat-overdue-bar").style.width = `${ovPct}%`;
  }, 100);

  document.getElementById("nav-total-badge").textContent = s.total;
}

function animateCounter(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  let current = 0;
  const step = Math.ceil(target / 30);
  const interval = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = current;
    if (current >= target) clearInterval(interval);
  }, 30);
}

// ─── Categories ───
async function loadCategories() {
  const res = await apiFetch("/categories/");
  if (!res || !res.ok) return;
  allCategories = res.data.categories || [];
  renderCategoryNav();
  populateCategoryDropdowns();
}

function renderCategoryNav() {
  const list = document.getElementById("category-nav-list");
  list.innerHTML = "";
  allCategories.forEach(cat => {
    const item = document.createElement("div");
    item.className = "category-nav-item";
    item.onclick = () => filterByCategory(cat.id);
    item.innerHTML = `
      <span>${cat.icon}</span>
      <span style="flex:1;">${cat.name}</span>
      <span style="font-size:11px;color:var(--text-muted);">${cat.task_count || 0}</span>
    `;
    list.appendChild(item);
  });
}

function populateCategoryDropdowns() {
  const taskCatSel = document.getElementById("task-category");
  const filterCatSel = document.getElementById("filter-category");

  taskCatSel.innerHTML = '<option value="">No Category</option>';
  filterCatSel.innerHTML = '<option value="">All Categories</option>';

  allCategories.forEach(cat => {
    const opt1 = new Option(`${cat.icon} ${cat.name}`, cat.id);
    const opt2 = new Option(`${cat.icon} ${cat.name}`, cat.id);
    taskCatSel.appendChild(opt1);
    filterCatSel.appendChild(opt2);
  });
}

async function loadCategoryGrid() {
  const res = await apiFetch("/categories/");
  if (!res || !res.ok) return;
  allCategories = res.data.categories || [];
  const grid = document.getElementById("category-grid");
  grid.innerHTML = "";

  if (allCategories.length === 0) {
    grid.innerHTML = `<div class="empty-state"><div class="empty-state-icon">🏷️</div><h3>No categories yet</h3><p>Create your first category.</p></div>`;
    return;
  }

  allCategories.forEach(cat => {
    const card = document.createElement("div");
    card.className = "category-card glass animate-fadeInUp";
    card.innerHTML = `
      <div class="category-emoji">${cat.icon}</div>
      <div class="category-info">
        <div class="category-name">${cat.name}</div>
        <div class="category-count">${cat.task_count || 0} tasks</div>
      </div>
      <button class="btn-icon" onclick="deleteCategory(${cat.id}, '${cat.name}')" title="Delete category" style="color:var(--accent-red);opacity:0.6;">🗑️</button>
    `;
    const dot = document.createElement("div");
    dot.style.cssText = `width:12px;height:12px;border-radius:50%;background:${cat.color};flex-shrink:0;`;
    card.querySelector(".category-info").before(dot);
    grid.appendChild(card);
  });
}

function filterByCategory(catId) {
  document.getElementById("filter-category").value = catId;
  showSection("tasks");
  applyFilters();
}

// Category modal
function openCategoryModal() {
  document.getElementById("cat-name").value = "";
  document.getElementById("cat-icon").value = "📁";
  document.getElementById("cat-color").value = "#8b5cf6";
  document.getElementById("cat-general-error").classList.remove("visible");
  document.getElementById("cat-modal-overlay").classList.remove("hidden");
}

function closeCategoryModal(e) {
  if (!e || e.target === document.getElementById("cat-modal-overlay") || !e.target) {
    document.getElementById("cat-modal-overlay").classList.add("hidden");
  }
}

async function submitCategory() {
  const name = document.getElementById("cat-name").value.trim();
  const icon = document.getElementById("cat-icon").value.trim() || "📁";
  const color = document.getElementById("cat-color").value;

  if (!name) {
    const err = document.getElementById("cat-name-error");
    err.textContent = "Name is required";
    err.classList.add("visible");
    return;
  }

  const res = await apiFetch("/categories/", {
    method: "POST",
    body: JSON.stringify({ name, icon, color }),
  });

  if (!res) return;
  if (res.ok) {
    closeCategoryModal();
    showToast(`Category "${name}" created!`, "success");
    await loadCategories();
    loadCategoryGrid();
  } else {
    const err = document.getElementById("cat-general-error");
    err.textContent = res.data.error || "Failed to create category";
    err.classList.add("visible");
  }
}

async function deleteCategory(id, name) {
  if (!confirm(`Delete category "${name}"? Tasks in it will be uncategorized.`)) return;
  const res = await apiFetch(`/categories/${id}`, { method: "DELETE" });
  if (res && res.ok) {
    showToast(`Category deleted`, "success");
    await loadCategories();
    loadCategoryGrid();
    loadTasks();
  } else {
    showToast("Failed to delete category", "error");
  }
}

// ─── Tasks ───
async function loadTasks() {
  const params = buildFilterParams();
  const res = await apiFetch(`/tasks/?${params}`);
  if (!res || !res.ok) return;
  renderTasks(res.data.tasks || []);
}

function buildFilterParams() {
  const status = document.getElementById("filter-status").value;
  const priority = document.getElementById("filter-priority").value;
  const category = document.getElementById("filter-category").value;
  const sort = document.getElementById("filter-sort").value;
  const search = document.getElementById("search-input").value.trim();

  const p = new URLSearchParams();
  if (status) p.set("status", status);
  if (priority) p.set("priority", priority);
  if (category) p.set("category_id", category);
  if (sort) p.set("sort", sort);
  if (search) p.set("search", search);
  return p.toString();
}

function applyFilters() {
  loadTasks();
}

function clearFilters() {
  document.getElementById("filter-status").value = "";
  document.getElementById("filter-priority").value = "";
  document.getElementById("filter-category").value = "";
  document.getElementById("filter-sort").value = "created_at_desc";
  document.getElementById("search-input").value = "";
  loadTasks();
}

// Search with debounce
document.getElementById("search-input").addEventListener("input", () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(loadTasks, 350);
});

function renderTasks(tasks) {
  const list = document.getElementById("task-list");
  const empty = document.getElementById("empty-state");
  const count = document.getElementById("task-count-display");

  list.innerHTML = "";
  count.textContent = `${tasks.length} task${tasks.length !== 1 ? "s" : ""}`;

  if (tasks.length === 0) {
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const soon = new Date(today); soon.setDate(soon.getDate() + 2);

  tasks.forEach((task, idx) => {
    const card = document.createElement("div");
    card.className = `task-card${task.status === "completed" ? " completed-task" : ""}`;
    card.id = `task-card-${task.id}`;
    card.style.animationDelay = `${idx * 0.04}s`;

    // Due date logic
    let dueHtml = "";
    if (task.due_date) {
      const due = new Date(task.due_date + "T00:00:00");
      const isOverdue = due < today && task.status !== "completed";
      const isSoon = due <= soon && due >= today && task.status !== "completed";
      const label = isOverdue ? "⚠️ Overdue" : `📅 ${formatDate(due)}`;
      const cls = isOverdue ? "task-due overdue" : isSoon ? "task-due due-soon" : "task-due";
      dueHtml = `<span class="${cls}">${label}</span>`;
    }

    const catHtml = task.category
      ? `<span class="task-category-tag" style="border-left:3px solid ${task.category.color};">${task.category.icon} ${task.category.name}</span>`
      : "";

    card.innerHTML = `
      <div class="priority-stripe stripe-${task.priority}"></div>
      <button class="task-check" onclick="toggleComplete(${task.id}, '${task.status}')" title="Mark complete" aria-label="Toggle completion">
        ${task.status === "completed" ? "✓" : ""}
      </button>
      <div class="task-body">
        <div class="task-title">${escHtml(task.title)}</div>
        ${task.description ? `<div class="task-description">${escHtml(task.description)}</div>` : ""}
        <div class="task-meta">
          <span class="badge badge-${task.priority}">${task.priority}</span>
          <span class="badge badge-${task.status}">${formatStatus(task.status)}</span>
          ${dueHtml}
          ${catHtml}
        </div>
      </div>
      <div class="task-actions">
        <button class="btn-icon" onclick="openTaskModal(${task.id})" title="Edit task">✏️</button>
        <button class="btn-icon" onclick="openDeleteModal(${task.id}, '${escHtml(task.title)}')" title="Delete task" style="color:var(--accent-red)">🗑️</button>
      </div>
    `;
    list.appendChild(card);
  });
}

async function toggleComplete(taskId, currentStatus) {
  const newStatus = currentStatus === "completed" ? "pending" : "completed";
  const card = document.getElementById(`task-card-${taskId}`);

  if (newStatus === "completed") {
    card.classList.add("completing");
    setTimeout(() => card.classList.remove("completing"), 400);
    launchConfetti(card);
  }

  const res = await apiFetch(`/tasks/${taskId}`, {
    method: "PUT",
    body: JSON.stringify({ status: newStatus }),
  });

  if (res && res.ok) {
    await Promise.all([loadTasks(), loadStats()]);
    if (newStatus === "completed") showToast("Task completed! 🎉", "success");
  } else {
    showToast("Failed to update task", "error");
  }
}

// ─── Task Modal ───
function openTaskModal(taskId = null) {
  const overlay = document.getElementById("task-modal-overlay");
  const titleEl = document.getElementById("modal-title-text");
  const submitText = document.getElementById("task-submit-text");
  const errEl = document.getElementById("task-general-error");

  document.getElementById("task-id").value = taskId || "";
  document.getElementById("task-title").value = "";
  document.getElementById("task-description").value = "";
  document.getElementById("task-priority").value = "medium";
  document.getElementById("task-status").value = "pending";
  document.getElementById("task-category").value = "";
  document.getElementById("task-due-date").value = "";
  document.getElementById("task-title-error").textContent = "";
  document.getElementById("task-title-error").classList.remove("visible");
  errEl.textContent = ""; errEl.classList.remove("visible");

  if (taskId) {
    titleEl.textContent = "Edit Task";
    submitText.textContent = "Save Changes";
    // Fetch task data to pre-fill
    apiFetch(`/tasks/?sort=created_at_desc`).then(res => {
      if (!res || !res.ok) return;
      const task = res.data.tasks.find(t => t.id === taskId);
      if (!task) return;
      document.getElementById("task-title").value = task.title;
      document.getElementById("task-description").value = task.description || "";
      document.getElementById("task-priority").value = task.priority;
      document.getElementById("task-status").value = task.status;
      document.getElementById("task-category").value = task.category_id || "";
      document.getElementById("task-due-date").value = task.due_date || "";
    });
  } else {
    titleEl.textContent = "New Task";
    submitText.textContent = "Create Task";
  }

  overlay.classList.remove("hidden");
  setTimeout(() => document.getElementById("task-title").focus(), 100);
}

function closeTaskModal(e) {
  if (!e || e.target === document.getElementById("task-modal-overlay") || !e.target.closest) {
    document.getElementById("task-modal-overlay").classList.add("hidden");
  }
}

async function submitTask() {
  const taskId = document.getElementById("task-id").value;
  const title = document.getElementById("task-title").value.trim();
  const errEl = document.getElementById("task-title-error");
  const genErr = document.getElementById("task-general-error");

  errEl.textContent = ""; errEl.classList.remove("visible");
  genErr.textContent = ""; genErr.classList.remove("visible");

  if (!title) {
    errEl.textContent = "Title is required";
    errEl.classList.add("visible");
    document.getElementById("task-title").focus();
    return;
  }

  const payload = {
    title,
    description: document.getElementById("task-description").value.trim(),
    priority: document.getElementById("task-priority").value,
    status: document.getElementById("task-status").value,
    category_id: document.getElementById("task-category").value ? parseInt(document.getElementById("task-category").value) : null,
    due_date: document.getElementById("task-due-date").value || null,
  };

  const btn = document.getElementById("task-submit-btn");
  const spinner = document.getElementById("task-submit-spinner");
  const text = document.getElementById("task-submit-text");
  btn.disabled = true; spinner.classList.remove("hidden"); text.classList.add("hidden");

  let res;
  if (taskId) {
    res = await apiFetch(`/tasks/${taskId}`, { method: "PUT", body: JSON.stringify(payload) });
  } else {
    res = await apiFetch("/tasks/", { method: "POST", body: JSON.stringify(payload) });
  }

  btn.disabled = false; spinner.classList.add("hidden"); text.classList.remove("hidden");

  if (!res) return;
  if (res.ok) {
    document.getElementById("task-modal-overlay").classList.add("hidden");
    showToast(taskId ? "Task updated!" : "Task created! 🚀", "success");
    await Promise.all([loadTasks(), loadStats(), loadCategories()]);
  } else {
    genErr.textContent = res.data.error || "Failed to save task";
    genErr.classList.add("visible");
  }
}

// ─── Delete Modal ───
function openDeleteModal(taskId, taskName) {
  taskToDelete = taskId;
  document.getElementById("delete-task-name").textContent = taskName;
  document.getElementById("delete-modal-overlay").classList.remove("hidden");
}

function closeDeleteModal(e) {
  if (!e || e.target === document.getElementById("delete-modal-overlay") || !e.target.closest) {
    document.getElementById("delete-modal-overlay").classList.add("hidden");
    taskToDelete = null;
  }
}

async function confirmDelete() {
  if (!taskToDelete) return;
  const res = await apiFetch(`/tasks/${taskToDelete}`, { method: "DELETE" });
  document.getElementById("delete-modal-overlay").classList.add("hidden");
  taskToDelete = null;

  if (res && res.ok) {
    showToast("Task deleted", "info");
    await Promise.all([loadTasks(), loadStats()]);
  } else {
    showToast("Failed to delete task", "error");
  }
}

// ─── Confetti ───
function launchConfetti(anchorEl) {
  const rect = anchorEl.getBoundingClientRect();
  const colors = ["#8b5cf6", "#ec4899", "#10b981", "#f59e0b", "#06b6d4", "#f97316"];
  for (let i = 0; i < 30; i++) {
    const piece = document.createElement("div");
    piece.className = "confetti-piece";
    const color = colors[Math.floor(Math.random() * colors.length)];
    const x = rect.left + Math.random() * rect.width;
    const dur = 1.2 + Math.random() * 1.2;
    piece.style.cssText = `
      left: ${x}px; top: ${rect.top}px;
      background: ${color};
      --dur: ${dur}s;
      width: ${6 + Math.random() * 8}px;
      height: ${6 + Math.random() * 8}px;
      transform-origin: center;
      animation-delay: ${Math.random() * 0.3}s;
    `;
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), (dur + 0.5) * 1000);
  }
}

// ─── Helpers ───
function escHtml(str) {
  if (!str) return "";
  return str.replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
}

function formatDate(date) {
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function formatStatus(status) {
  return { pending: "Pending", in_progress: "In Progress", completed: "Completed" }[status] || status;
}

// Keyboard shortcut: N = new task
document.addEventListener("keydown", (e) => {
  if (e.key === "n" && !e.ctrlKey && !e.metaKey && document.activeElement.tagName !== "INPUT" && document.activeElement.tagName !== "TEXTAREA") {
    openTaskModal();
  }
  if (e.key === "Escape") {
    document.getElementById("task-modal-overlay").classList.add("hidden");
    document.getElementById("cat-modal-overlay").classList.add("hidden");
    document.getElementById("delete-modal-overlay").classList.add("hidden");
  }
});
