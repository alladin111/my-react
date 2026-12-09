require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.API_KEY;

// --- Middleware ---
app.use(cors()); // разрешаем кросс-доменные запросы с клиента
app.use(express.json()); // парсинг JSON-тела

// Middleware проверки API-ключа
function checkApiKey(req, res, next) {
  const provided = req.header("x-api-key");
  if (!provided) {
    return res.status(401).json({ error: "API-ключ отсутствует" });
  }
  if (provided !== API_KEY) {
    return res.status(403).json({ error: "Неверный API-ключ" });
  }
  next();
}

// --- In-memory хранилище задач ---
let tasks = [
  { id: 1, title: "Изучить Express", completed: false },
  { id: 2, title: "Сделать TodoList", completed: true },
];
let nextId = 3;

// Применяем проверку ключа ко всем /api маршрутам
app.use("/api", checkApiKey);

// --- CRUD ---

// GET /api/tasks — получить все задачи
app.get("/api/tasks", (req, res) => {
  res.json(tasks);
});

// POST /api/tasks — добавить задачу
app.post("/api/tasks", (req, res) => {
  const { title } = req.body;
  if (!title || typeof title !== "string" || !title.trim()) {
    return res.status(400).json({ error: "Поле title обязательно" });
  }
  const newTask = {
    id: nextId++,
    title: title.trim(),
    completed: false,
  };
  tasks.push(newTask);
  res.status(201).json(newTask);
});

// PUT /api/tasks/:id — обновить задачу
app.put("/api/tasks/:id", (req, res) => {
  const id = Number(req.params.id);
  const task = tasks.find((t) => t.id === id);
  if (!task) {
    return res.status(404).json({ error: "Задача не найдена" });
  }
  const { title, completed } = req.body;
  if (title !== undefined) {
    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({ error: "Некорректный title" });
    }
    task.title = title.trim();
  }
  if (completed !== undefined) {
    task.completed = Boolean(completed);
  }
  res.json(task);
});

// DELETE /api/tasks/:id — удалить задачу
app.delete("/api/tasks/:id", (req, res) => {
  const id = Number(req.params.id);
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Задача не найдена" });
  }
  const [removed] = tasks.splice(index, 1);
  res.json({ message: "Удалено", task: removed });
});

// --- Запуск ---
app.listen(PORT, () => {
  console.log(`Сервер запущен: http://localhost:${PORT}`);
});