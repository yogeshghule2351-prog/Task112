# Interactive To-Do List with LocalStorage (Project 02)

A dynamic task manager built with semantic HTML, responsive CSS, and vanilla JavaScript. Tasks can be added, completed, filtered, cleared, and deleted, with automatic browser persistence via `localStorage`.

## Features
- **Add tasks** via the Add button or pressing `Enter` (empty/whitespace-only inputs are rejected).
- **Complete & delete tasks** using event delegation on the task list (`<ul>`).
- **Live remaining-tasks counter** that stays accurate across all views.
- **Filters** for **All**, **Active**, and **Done**, plus a **Clear completed** button.
- **XSS-safe rendering** using `textContent` instead of `innerHTML` for all user-entered text.
- **Persistent storage** using `localStorage` with `try/catch` protection against corrupted data.

## How Data Is Saved and Loaded
All tasks live in a single JavaScript array (`tasks`), where each task is an object with the shape `{ id, text, done }`.

- **Saving (`save()`):** Whenever a task is added, toggled, deleted, or cleared, `save()` converts the `tasks` array into a JSON string with `JSON.stringify(tasks)` and writes it to `window.localStorage` under the `"tasks"` key inside a `try/catch` block.
- **Loading (`load()`):** On page startup, `load()` reads `localStorage.getItem("tasks")` and parses it back into an array with `JSON.parse()` inside a `try/catch` block. It also verifies that the parsed value is an array of valid task objects—so if storage is empty (such as for a first-time visitor) or corrupted, the app safely falls back to an empty array `[]` without breaking.

## Running Locally
1. Open this folder in VS Code.
2. Start **Live Server** on `index.html` (or open `index.html` directly in your browser).
3. Inspect stored tasks anytime in Browser DevTools → **Application** → **Local Storage**.
