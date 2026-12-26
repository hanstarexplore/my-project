// app.js 只负责“怎么运转”：数据、逻辑、把数据画到页面上。
// 这是一个最简易 App，但已经包含真实软件的四个核心部分：
// 1. 数据模型（任务长什么样）
// 2. 增删改查（添加、完成、删除、展示）
// 3. 持久化存储（刷新页面数据不丢）
// 4. 界面渲染（数据变化后重新画列表）

// ---------- 1. 数据层 ----------

// localStorage 是浏览器自带的本地存储，类似一个超小型的数据库。
// 我们把所有任务以 JSON 字符串的形式存在这个键下面。
const STORAGE_KEY = "course-reminder-tasks";

// 一个任务就是一个对象，例如：
// { id: 1735210000000, name: "实验7", deadline: "2026-12-28T13:12", done: false }
let tasks = loadTasks();

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    // 数据损坏时不要让整个 App 崩掉，退回空列表。
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// ---------- 2. 业务逻辑层 ----------

function addTask(name, deadline) {
  const task = {
    id: Date.now(), // 用当前时间戳当唯一编号，简单够用
    name: name,
    deadline: deadline, // 可能是空字符串，表示没设截止时间
    done: false,
  };
  tasks.push(task);
  saveTasks();
  render();
}

function toggleTask(id) {
  const task = tasks.find((item) => item.id === id);
  if (!task) return;
  task.done = !task.done;
  saveTasks();
  render();
}

function deleteTask(id) {
  tasks = tasks.filter((item) => item.id !== id);
  saveTasks();
  render();
}

// 排序规则：未完成的排前面；同组里截止时间早的排前面；没设截止时间的排最后。
function sortedTasks() {
  return [...tasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    if (!a.deadline && !b.deadline) return 0;
    if (!a.deadline) return 1;
    if (!b.deadline) return -1;
    return a.deadline.localeCompare(b.deadline);
  });
}

function isOverdue(task) {
  if (task.done || !task.deadline) return false;
  return new Date(task.deadline).getTime() < Date.now();
}

function formatDeadline(deadline) {
  if (!deadline) return "未设置截止时间";
  const date = new Date(deadline);
  const pad = (n) => String(n).padStart(2, "0");
  return (
    "截止：" +
    date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) +
    " " + pad(date.getHours()) + ":" + pad(date.getMinutes())
  );
}

// ---------- 3. 界面渲染层 ----------

// 拿到页面上几个固定元素。id 对应 index.html 里的 id。
const nameInput = document.getElementById("taskName");
const deadlineInput = document.getElementById("taskDeadline");
const addBtn = document.getElementById("addBtn");
const taskList = document.getElementById("taskList");
const summary = document.getElementById("summary");
const emptyTip = document.getElementById("emptyTip");

// 核心思想：界面永远根据数据重新画。
// 数据一变就调用 render()，不用手动去改页面上的每一个角落。
function render() {
  taskList.innerHTML = "";

  for (const task of sortedTasks()) {
    const li = document.createElement("li");
    li.className = "task-item";
    if (task.done) li.classList.add("done");
    if (isOverdue(task)) li.classList.add("overdue");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.done;
    checkbox.addEventListener("change", () => toggleTask(task.id));

    const main = document.createElement("div");
    main.className = "task-main";

    const nameEl = document.createElement("div");
    nameEl.className = "task-name";
    // 用 textContent 而不是 innerHTML 填用户输入，能防止把输入当代码执行。
    nameEl.textContent = task.name;

    const deadlineEl = document.createElement("div");
    deadlineEl.className = "task-deadline";
    deadlineEl.textContent = formatDeadline(task.deadline) + (isOverdue(task) ? "（已逾期）" : "");

    main.appendChild(nameEl);
    main.appendChild(deadlineEl);

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.type = "button";
    deleteBtn.textContent = "删除";
    deleteBtn.addEventListener("click", () => deleteTask(task.id));

    li.appendChild(checkbox);
    li.appendChild(main);
    li.appendChild(deleteBtn);
    taskList.appendChild(li);
  }

  const doneCount = tasks.filter((task) => task.done).length;
  summary.textContent = tasks.length === 0
    ? ""
    : "共 " + tasks.length + " 个任务，已完成 " + doneCount + " 个，还剩 " + (tasks.length - doneCount) + " 个。";

  emptyTip.style.display = tasks.length === 0 ? "block" : "none";
}

// ---------- 4. 事件绑定：把用户操作接到逻辑上 ----------

function handleAdd() {
  const name = nameInput.value.trim();
  if (!name) {
    alert("先写一下任务名称吧。");
    nameInput.focus();
    return;
  }
  addTask(name, deadlineInput.value);
  nameInput.value = "";
  deadlineInput.value = "";
  nameInput.focus();
}

addBtn.addEventListener("click", handleAdd);

// 在任务名输入框里按回车，也能添加。
nameInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") handleAdd();
});

// 页面打开时先画一次，把之前保存的任务显示出来。
render();
