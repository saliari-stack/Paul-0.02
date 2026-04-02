const KEY = "task_bubbles_v7";

let today = load("today");
let later = load("later");
let completed = load("completed");

let activeTab = "today";
let completedOpen = false; // ⭐ NEW: simple reliable state

const tabs = document.querySelectorAll(".tab");
const todayListEl = document.getElementById("today-list");
const laterListEl = document.getElementById("later-list");
const completedListEl = document.getElementById("completed-list");
const completedHeaderEl = document.getElementById("completed-header");

const newTaskInput = document.getElementById("new-task-text");
const recurringCheckbox = document.getElementById("recurring-checkbox");
const addTaskBtn = document.getElementById("add-task-btn");

function load(type) {
  try {
    return JSON.parse(localStorage.getItem(KEY + "_" + type)) || [];
  } catch {
    return [];
  }
}

function save() {
  localStorage.setItem(KEY + "_today", JSON.stringify(today));
  localStorage.setItem(KEY + "_later", JSON.stringify(later));
  localStorage.setItem(KEY + "_completed", JSON.stringify(completed));
}

function addTask(text, recurring) {
  if (!text.trim()) return;
  const list = activeTab === "today" ? today : later;
  list.push({
    id: Date.now(),
    text: text.trim(),
    recurring: recurring,
  });
  save();
  render();
}

function markDone(task, listName) {
  const list = listName === "today" ? today : later;
  const bubble = document.querySelector(`[data-id="${task.id}"]`);
  if (!bubble) return;

  bubble.classList.add("shrinking");

  setTimeout(() => {
    const idx = list.findIndex((t) => t.id === task.id);
    if (idx !== -1) list.splice(idx, 1);

    completed.push({ text: task.text });
    save();
    render();

    if (task.recurring) {
      setTimeout(() => {
        today.push({
          id: Date.now(),
          text: task.text,
          recurring: true,
        });
        save();
        render(true);
      }, 600);
    }
  }, 300);
}

function moveTask(task, from, to) {
  const fromList = from === "today" ? today : later;
  const toList = to === "today" ? today : later;

  const idx = fromList.findIndex((t) => t.id === task.id);
  if (idx !== -1) {
    fromList.splice(idx, 1);
    toList.push(task);
  }
  save();
  render();
}

function render(recurringNew = false) {
  todayListEl.innerHTML = "";
  laterListEl.innerHTML = "";
  completedListEl.innerHTML = "";

  renderList(today, todayListEl, "today", recurringNew);
  renderList(later, laterListEl, "later");

  // ⭐ ALWAYS render completed list
  completed.forEach((item) => {
    const line = document.createElement("div");
    line.className = "completed-item";
    line.textContent = item.text;
    completedListEl.appendChild(line);
  });

  if (completed.length > 0) {
    const clearBtn = document.createElement("button");
    clearBtn.id = "clear-completed-btn";
    clearBtn.textContent = "Clear Completed";
    clearBtn.addEventListener("click", () => {
      completed = [];
      save();
      render();
    });
    completedListEl.appendChild(clearBtn);
  }

  // ⭐ Apply open/closed state
  completedListEl.style.display = completedOpen ? "block" : "none";
  completedHeaderEl.textContent =
    (completedOpen ? "▼" : "▶") + ` Completed (${completed.length})`;
}

function renderList(list, container, listName, recurringNew = false) {
  list.forEach((task, index) => {
    const bubble = document.createElement("div");
    bubble.className = "task-bubble";
    bubble.dataset.id = task.id;

    if (recurringNew && index === list.length - 1 && listName === "today") {
      bubble.classList.add("recurring-new");
    }

    const dragHandle = document.createElement("div");
    dragHandle.className = "drag-handle";
    dragHandle.textContent = "≡";

    const main = document.createElement("div");
    main.className = "task-main";

    const textSpan = document.createElement("div");
    textSpan.className = "task-text";
    textSpan.textContent = task.text;

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const doneBtn = document.createElement("button");
    doneBtn.className = "pill-btn primary";
    doneBtn.textContent = "Done";
    doneBtn.addEventListener("click", () => markDone(task, listName));

    const editBtn = document.createElement("button");
    editBtn.className = "pill-btn";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => enterEditMode(task, listName));

    actions.appendChild(doneBtn);
    actions.appendChild(editBtn);

    main.appendChild(textSpan);

    bubble.appendChild(dragHandle);
    bubble.appendChild(main);
    bubble.appendChild(actions);

    container.appendChild(bubble);
  });
}

function enterEditMode(task, listName) {
  const bubble = document.querySelector(`[data-id="${task.id}"]`);
  if (!bubble) return;

  const main = bubble.querySelector(".task-main");
  const actions = bubble.querySelector(".task-actions");

  main.innerHTML = "";
  actions.innerHTML = "";

  const input = document.createElement("input");
  input.type = "text";
  input.value = task.text;
  input.className = "task-text-input";

  const recLabel = document.createElement("label");
  recLabel.style.fontSize = "0.75rem";
  recLabel.style.display = "flex";
  recLabel.style.alignItems = "center";
  recLabel.style.gap = "4px";

  const recCheck = document.createElement("input");
  recCheck.type = "checkbox";
  recCheck.checked = task.recurring;
  recCheck.style.accentColor = "#4f46e5";

  recLabel.appendChild(recCheck);
  recLabel.appendChild(document.createTextNode("Recurring"));

  const moveBtn = document.createElement("button");
  moveBtn.className = "pill-btn";
  if (listName === "today") {
    moveBtn.textContent = "Move to Later";
    moveBtn.addEventListener("click", () => moveTask(task, "today", "later"));
  } else {
    moveBtn.textContent = "Move to Today";
    moveBtn.addEventListener("click", () => moveTask(task, "later", "today"));
  }

  const saveBtn = document.createElement("button");
  saveBtn.className = "pill-btn primary";
  saveBtn.textContent = "Save";
  saveBtn.addEventListener("click", () => {
    task.text = input.value.trim() || task.text;
    task.recurring = recCheck.checked;
    save();
    render();
  });

  main.appendChild(input);
  actions.appendChild(recLabel);
  actions.appendChild(moveBtn);
  actions.appendChild(saveBtn);
}

/* ⭐ COMPLETED TOGGLE — now perfect */
completedHeaderEl.addEventListener("click", () => {
  completedOpen = !completedOpen;
  render();
});

/* Add Task */
addTaskBtn.addEventListener("click", () => {
  addTask(newTaskInput.value, recurringCheckbox.checked);
  newTaskInput.value = "";
  recurringCheckbox.checked = false;
});

newTaskInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    addTask(newTaskInput.value, recurringCheckbox.checked);
    newTaskInput.value = "";
    recurringCheckbox.checked = false;
  }
});

/* Tabs */
tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");

    activeTab = tab.dataset.tab;

    if (activeTab === "today") {
      todayListEl.classList.remove("hidden");
      laterListEl.classList.add("hidden");
    } else {
      laterListEl.classList.remove("hidden");
      todayListEl.classList.add("hidden");
    }
  });
});

/* ⭐ MOBILE-FRIENDLY SORTABLE */
new Sortable(todayListEl, {
  animation: 120,
  handle: ".drag-handle",
  forceFallback: true,
  fallbackTolerance: 3,
  onEnd: () => {
    const newOrder = [];
    todayListEl.querySelectorAll(".task-bubble").forEach((el) => {
      const id = Number(el.dataset.id);
      const t = today.find((x) => x.id === id);
      if (t) newOrder.push(t);
    });
    today = newOrder;
    save();
  },
});

new Sortable(laterListEl, {
  animation: 120,
  handle: ".drag-handle",
  forceFallback: true,
  fallbackTolerance: 3,
  onEnd: () => {
    const newOrder = [];
    laterListEl.querySelectorAll(".task-bubble").forEach((el) => {
      const id = Number(el.dataset.id);
      const t = later.find((x) => x.id === id);
      if (t) newOrder.push(t);
    });
    later = newOrder;
    save();
  },
});

render();