# Task Tracker

A small, complete task manager built with plain HTML, CSS, and JavaScript. No build step, no dependencies. Tasks are saved in the browser with `localStorage`, so they survive a refresh.

## Run it

Open `index.html` directly in a browser, or serve the folder:

```bash
cd starter-kit/task-tracker
python3 -m http.server 8000
```

Then visit http://localhost:8000

## Features

- Add tasks from the input field
- Mark tasks complete with a checkbox
- Filter: All / Active / Done
- Delete a task with the × button
- Clear all completed tasks
- Count of total tasks and remaining tasks
- Persists across page reloads

## How it works

- `app.js` keeps an in-memory array of task objects: `{ id, text, done }`.
- Every change calls `save()`, which writes the array to `localStorage` under `task-tracker.tasks.v1`.
- `render()` rebuilds the visible list from the current filter. Event listeners on the list use delegation, so newly added tasks stay interactive.
- The empty state is shown when the filtered list is empty.

## Ideas to extend it

1. Add due dates and sort by nearest deadline.
2. Add priorities (high / medium / low) with colour coding.
3. Drag to reorder tasks.
4. Export tasks as JSON or CSV.
5. Add a dark/light theme toggle.

## Files

- `index.html` — structure
- `style.css` — layout and styling
- `app.js` — state, rendering, persistence