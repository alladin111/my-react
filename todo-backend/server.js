require("dotenv").config();
const crypto = require("crypto");
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.API_KEY;

// --- Middleware ---
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(cors({ origin: process.env.CORS_ORIGIN || "*" }));
app.use(express.json());
// --- Вспомогательные валидаторы ---

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

// Проверка title: обязателен, строка, непустой после trim
function validateTitle(title) {
  if (typeof title !== "string") {
    return "Поле title должно быть строкой";
  }
  if (!title.trim()) {
    return "Поле title не может быть пустым";
  }
  return null; // ошибок нет
}

// Проверка completed: если передан — только boolean
function validateCompleted(completed) {
  if (completed === undefined) return null; // не передан — ок
  if (typeof completed !== "boolean") {
    return "Поле completed должно быть логическим (true или false)";
  }
  return null;
}
// Middleware проверки API-ключа.
// Ключ сравнивается без утечки по времени и никогда не пишется в логи.
function checkApiKey(req, res, next) {
  if (!API_KEY) {
    return res.status(500).json({ error: "API_KEY не настроен на сервере" });
  }

  const provided = req.header("x-api-key");
  if (!provided) {
    return res.status(401).json({ error: "API-ключ отсутствует" });
  }

  const expected = Buffer.from(API_KEY);
  const actual = Buffer.from(provided);
  const matches =
    expected.length === actual.length && crypto.timingSafeEqual(expected, actual);

  if (!matches) {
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

app.post("/api/tasks", (req, res) => {
  // 1) Тело должно быть JSON-объектом
  if (!isPlainObject(req.body)) {
    return res.status(400).json({
      error: "Ожидается JSON-объект в теле запроса",
      expected: { title: "string" },
    });
  }

  const { title } = req.body;

  // 2) Валидация title
  const titleError = validateTitle(title);
  if (titleError) {
    return res.status(400).json({
      error: titleError,
      expected: { title: "string (непустая)" },
    });
  }

  const newTask = {
    id: nextId++,
    title: title.trim(),
    completed: false,
  };
  tasks.push(newTask);
  res.status(201).json(newTask);
});

app.put("/api/tasks/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Некорректный id" });
  }

  // 1) Тело должно быть JSON-объектом
  if (!isPlainObject(req.body)) {
    return res.status(400).json({
      error: "Ожидается JSON-объект в теле запроса",
      expected: { title: "string?", completed: "boolean?" },
    });
  }

  const task = tasks.find((t) => t.id === id);
  if (!task) {
    return res.status(404).json({ error: "Задача не найдена" });
  }

  const { title, completed } = req.body;

  // 2) Хотя бы одно поле должно быть передано
  if (title === undefined && completed === undefined) {
    return res.status(400).json({
      error: "Передайте хотя бы одно поле: title или completed",
      expected: { title: "string?", completed: "boolean?" },
    });
  }

  // 3) Валидация title (если передан)
  if (title !== undefined) {
    const titleError = validateTitle(title);
    if (titleError) {
      return res.status(400).json({ error: titleError });
    }
  }

  // 4) Валидация completed (если передан) — только boolean!
  if (completed !== undefined) {
    const completedError = validateCompleted(completed);
    if (completedError) {
      return res.status(400).json({
        error: completedError,
        expected: { completed: "boolean" },
      });
    }
  }

  // 5) Применяем изменения
  if (title !== undefined) task.title = title.trim();
  if (completed !== undefined) task.completed = completed;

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