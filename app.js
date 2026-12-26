const STORAGE_KEY = "tasks";

// Single source of truth for application state
let tasks = [];
let currentFilter = "all";
let storageAvailable = true;

// DOM references
const form = document.getElementById("todo-form");
const taskInput = document.getElementById("task-input");
const formFeedback = document.getElementById("form-feedback");
const taskList = document.getElementById("task-list");
const taskCount = document.getElementById("task-count");
const filterGroup = document.getElementById("filter-group");
const emptyState = document.getElementById("empty-state");
const emptyTitle = document.getElementById("empty-title");
const emptySubtitle = document.getElementById("empty-subtitle");
const completedSummary = document.getElementById("completed-summary");
const clearCompletedBtn = document.getElementById("clear-completed-btn");
const storageStatus = document.getElementById("storage-status");

/**
 * Generates a unique numeric ID even if two tasks are added in the same millisecond.
 */
function createTaskId() {
  let id = Date.now();
  while (tasks.some((task) => task.id === id)) {
    id += 1;
  }
  return id;
}

/**
 * Loads tasks safely from localStorage.
 * Corrupted JSON or unexpected shapes fall back to an empty array.
 */
function load() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .filter(
        (item) =>
          item &&
          typeof item === "object" &&
          typeof item.text === "string" &&
          item.text.trim().length > 0
      )
      .map((item, index) => ({
        id: typeof item.id === "number" && Number.isFinite(item.id) ? item.id : Date.now() + index,
        text: item.text.trim(),
        done: Boolean(item.done),
      }));
  } catch (error) {
    storageAvailable = false;
    updateStorageBadge();
    return [];
  }
}

/**
 * Persists the current tasks array to localStorage as a JSON string.
 */
function save() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    storageAvailable = true;
  } catch (error) {
    storageAvailable = false;
  }
  updateStorageBadge();
}

function updateStorageBadge() {
  if (!storageStatus) return;
  if (storageAvailable) {
    storageStatus.textContent = "Saved locally";
    storageStatus.classList.remove("is-warning");
  } else {
    storageStatus.textContent = "Session only";
    storageStatus.classList.add("is-warning");
  }
}

function getFilteredTasks() {
  if (currentFilter === "active") {
    return tasks.filter((task) => !task.done);
  }
  if (currentFilter === "done") {
    return tasks.filter((task) => task.done);
  }
  return tasks;
}

function setFeedback(message) {
  formFeedback.textContent = message;
  taskInput.classList.toggle("is-invalid", Boolean(message));
}

/**
 * Rebuilds the task list and counters from the tasks array.
 * Uses textContent for user input to prevent HTML/script injection.
 */
function render() {
  taskList.textContent = "";

  const visibleTasks = getFilteredTasks();
  const fragment = document.createDocumentFragment();

  visibleTasks.forEach((task) => {
    const li = document.createElement("li");
    li.className = task.done ? "task-item done" : "task-item";
    li.dataset.id = String(task.id);

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = task.done;
    checkbox.dataset.action = "toggle";
    checkbox.setAttribute("aria-label", `Mark "${task.text}" as ${task.done ? "active" : "completed"}`);

    const label = document.createElement("span");
    label.className = "task-text";
    label.dataset.action = "toggle";
    label.textContent = task.text; // Safe against injected HTML

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "delete-btn";
    deleteBtn.dataset.action = "delete";
    deleteBtn.textContent = "Delete";
    deleteBtn.setAttribute("aria-label", `Delete "${task.text}"`);

    li.append(checkbox, label, deleteBtn);
    fragment.appendChild(li);
  });

  taskList.appendChild(fragment);

  // Update remaining and completed counters
  const remainingCount = tasks.filter((task) => !task.done).length;
  const completedCount = tasks.length - remainingCount;

  taskCount.textContent = `${remainingCount} ${remainingCount === 1 ? "task" : "tasks"} left`;
  completedSummary.textContent = `${completedCount} completed`;
  clearCompletedBtn.disabled = completedCount === 0;

  // Update active filter button states
  const filterButtons = filterGroup.querySelectorAll(".filter-btn");
  filterButtons.forEach((btn) => {
    const isActive = btn.dataset.filter === currentFilter;
    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-selected", String(isActive));
  });

  // Update empty state message
  if (visibleTasks.length === 0) {
    emptyState.hidden = false;
    if (tasks.length === 0) {
      emptyTitle.textContent = "No tasks yet";
      emptySubtitle.textContent = "Type a task above and press Enter or click Add.";
    } else if (currentFilter === "active") {
      emptyTitle.textContent = "All caught up";
      emptySubtitle.textContent = "Every task on your list is completed.";
    } else {
      emptyTitle.textContent = "No completed tasks";
      emptySubtitle.textContent = "Check off a task to see it here.";
    }
  } else {
    emptyState.hidden = true;
  }
}

// Add task on form submit (handles both Add button click and Enter key)
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = taskInput.value.trim();

  if (!text) {
    setFeedback("Please enter a task before adding.");
    taskInput.focus();
    return;
  }

  tasks.push({
    id: createTaskId(),
    text,
    done: false,
  });

  taskInput.value = "";
  setFeedback("");
  save();
  render();
  taskInput.focus();
});

// Clear validation message once the user starts typing
taskInput.addEventListener("input", () => {
  if (formFeedback.textContent) {
    setFeedback("");
  }
});

// Event delegation for toggling completion and deleting tasks
taskList.addEventListener("click", (event) => {
  const target = event.target.closest("[data-action]");
  if (!target) return;

  const listItem = target.closest("li");
  if (!listItem) return;

  const id = Number(listItem.dataset.id);
  const action = target.dataset.action;

  if (action === "delete") {
    tasks = tasks.filter((task) => task.id !== id);
    save();
    render();
  } else if (action === "toggle") {
    tasks = tasks.map((task) =>
      task.id === id ? { ...task, done: !task.done } : task
    );
    save();
    render();
  }
});

// Filter selection via event delegation
filterGroup.addEventListener("click", (event) => {
  const button = event.target.closest(".filter-btn");
  if (!button) return;

  const nextFilter = button.dataset.filter;
  if (nextFilter && nextFilter !== currentFilter) {
    currentFilter = nextFilter;
    render();
  }
});

// Clear all completed tasks
clearCompletedBtn.addEventListener("click", () => {
  const hasCompleted = tasks.some((task) => task.done);
  if (!hasCompleted) return;

  tasks = tasks.filter((task) => !task.done);
  save();
  render();
});

// Initialize on startup
tasks = load();
render();
