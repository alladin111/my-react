import crypto from "node:crypto";
import cors from "cors";
import express from "express";
import {
  TaskError,
  TaskStore,
  createSeedTasks,
  normalizeCreateInput,
  normalizeUpdateInput,
  parseTaskId,
} from "../lib/tasks.js";

function checkApiKey(apiKey) {
  return (req, res, next) => {
    if (!apiKey) {
      return res.status(500).json({ error: "API_KEY не настроен на сервере" });
    }

    const provided = req.header("x-api-key");
    if (!provided) {
      return res.status(401).json({ error: "API-ключ отсутствует" });
    }

    const expected = Buffer.from(apiKey);
    const actual = Buffer.from(provided);
    const matches =
      expected.length === actual.length && crypto.timingSafeEqual(expected, actual);

    if (!matches) {
      return res.status(403).json({ error: "Неверный API-ключ" });
    }

    next();
  };
}

function validateCreate(req, res, next) {
  try {
    req.taskInput = normalizeCreateInput(req.body);
    next();
  } catch (error) {
    next(error);
  }
}

function validateUpdate(req, res, next) {
  try {
    req.taskInput = normalizeUpdateInput(req.body);
    next();
  } catch (error) {
    next(error);
  }
}

function parseId(req, res, next) {
  try {
    req.taskId = parseTaskId(req.params.id);
    next();
  } catch (error) {
    next(error);
  }
}

export function createApp({
  store = new TaskStore(createSeedTasks()),
  apiKey = process.env.API_KEY,
} = {}) {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(cors({ origin: process.env.CORS_ORIGIN || "*" }));
  app.use(express.json({ limit: "100kb" }));

  // Публичная проверка работоспособности сервиса.
  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      mode: "express",
      apiKeyConfigured: Boolean(apiKey),
      tasks: store.list().length,
    });
  });

  // Все остальные /api-маршруты защищены ключом.
  app.use("/api", checkApiKey(apiKey));

  app.get("/api/tasks", (req, res) => {
    res.json(store.list());
  });

  app.get("/api/tasks/:id", parseId, (req, res) => {
    const task = store.get(req.taskId);
    if (!task) return res.status(404).json({ error: "Задача не найдена" });
    return res.json(task);
  });

  app.post("/api/tasks", validateCreate, (req, res) => {
    const task = store.create(req.taskInput);
    res.status(201).json(task);
  });

  app.put("/api/tasks/:id", parseId, validateUpdate, (req, res) => {
    res.json(store.update(req.taskId, req.taskInput));
  });

  app.patch("/api/tasks/:id", parseId, validateUpdate, (req, res) => {
    res.json(store.update(req.taskId, req.taskInput));
  });

  app.delete("/api/tasks/:id", parseId, (req, res) => {
    const removed = store.remove(req.taskId);
    res.json({ message: "Удалено", task: removed });
  });

  app.use("/api", (req, res) => {
    res.status(404).json({ error: "Маршрут не найден" });
  });

  // Централизованная обработка ошибок.
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);

    if (error instanceof TaskError) {
      return res.status(error.status).json({ error: error.message, ...error.extra });
    }

    if (error?.type === "entity.parse.failed") {
      return res.status(400).json({ error: "Некорректный JSON в теле запроса" });
    }

    if (error?.type === "entity.too.large") {
      return res.status(413).json({ error: "Слишком большой запрос" });
    }

    console.error("[api] Внутренняя ошибка:", error?.message || error);
    return res.status(500).json({ error: "Внутренняя ошибка сервера" });
  });

  return app;
}

export default createApp;
