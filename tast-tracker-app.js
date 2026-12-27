(function () {
  "use strict";

  const STORAGE_KEY = "task-tracker.tasks.v1";
  const tasks = load();
  let filter = "all";

  const listEl = document.getElementById("list");
  const emptyEl = document.getElementById("empty");
  const countEl = document.getElementById("count");
  const remainingEl = document.getElementById("remaining");
  const formEl = document.getElementById("composer");
  const inputEl = document.getElementById("taskInput");
  const clearDoneEl = document.getElementById("clearDone");

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }

  function render() {
    listEl.innerHTML = "";

    const visible = tasks.filter(function (task) {
      if (filter === "active") return !task.done;
      if (filter === "done") return task.done;
      return true;
    });

    visible.forEach(function (task) {
      const li = document.createElement("li");
      li.className = "item" + (task.done ? " done" : "");
      li.dataset.id = task.id;

      const label = document.createElement("label");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = task.done;
      checkbox.setAttribute("aria-label", "Mark “" + task.text + "” as done");

      const span = document.createElement("span");
      span.textContent = task.text;

      label.append(checkbox, span);

      const del = document.createElement("button");
      del.type = "button";
      del.className = "delete";
      del.textContent = "×";
      del.setAttribute("aria-label", "Delete “" + task.text + "”");

      li.append(label, del);
      listEl.appendChild(li);
    });

    emptyEl.hidden = visible.length > 0;

    const remaining = tasks.filter(function (task) { return !task.done; }).length;
    countEl.textContent = tasks.length + (tasks.length === 1 ? " task" : " tasks");
    remainingEl.textContent = remaining + (remaining === 1 ? " remaining" : " remaining");
    clearDoneEl.disabled = !tasks.some(function (task) { return task.done; });
  }

  function createTask(text) {
    tasks.unshift({ id: String(Date.now()) + Math.random().toString(16).slice(2), text: text, done: false });
    save();
    render();
  }

  formEl.addEventListener("submit", function (event) {
    event.preventDefault();
    const text = inputEl.value.trim();
    if (!text) return;
    createTask(text);
    inputEl.value = "";
    inputEl.focus();
  });

  listEl.addEventListener("change", function (event) {
    if (event.target.type !== "checkbox") return;
    const id = event.target.closest("li").dataset.id;
    const task = tasks.find(function (item) { return item.id === id; });
    if (!task) return;
    task.done = event.target.checked;
    save();
    render();
  });

  listEl.addEventListener("click", function (event) {
    if (!event.target.classList.contains("delete")) return;
    const id = event.target.closest("li").dataset.id;
    const index = tasks.findIndex(function (task) { return task.id === id; });
    if (index === -1) return;
    tasks.splice(index, 1);
    save();
    render();
  });

  document.querySelectorAll(".filter").forEach(function (button) {
    button.addEventListener("click", function () {
      filter = button.dataset.filter;
      document.querySelectorAll(".filter").forEach(function (b) {
        b.classList.toggle("is-active", b === button);
      });
      render();
    });
  });

  clearDoneEl.addEventListener("click", function () {
    for (let i = tasks.length - 1; i >= 0; i--) {
      if (tasks[i].done) tasks.splice(i, 1);
    }
    save();
    render();
  });

  render();
})();