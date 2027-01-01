// Serverless-слой Vercel для /api/*.
//
// 1. Если задан BACKEND_URL, запросы проксируются в развёрнутый Express-бэкенд.
//    API_KEY добавляется здесь, на сервере, и никогда не попадает в браузер.
// 2. Если BACKEND_URL не задан, функция сама выполняет CRUD над задачами
//    в памяти инстанса — этого достаточно для учебного демо на Vercel.
//    Для постоянного хранения используйте внешний бэкенд (BACKEND_URL).

import {
  TaskError,
  TaskStore,
  createSeedTasks,
  parseTaskId,
} from "../lib/tasks.js";

const store = new TaskStore(createSeedTasks());

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

async function readBody(req) {
  let body = req.body;

  if (body === undefined || body === null) {
    const chunks = [];
    for await (const chunk of req) {
      chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
    }
    if (!chunks.length) return undefined;
    body = Buffer.concat(chunks).toString("utf8");
  }

  if (Buffer.isBuffer(body)) body = body.toString("utf8");
  if (typeof body !== "string") return body;
  if (!body.trim()) return undefined;

  try {
    return JSON.parse(body);
  } catch {
    throw new TaskError(400, "Некорректный JSON в теле запроса");
  }
}

async function handleProxy(req, res) {
  const backendUrl = process.env.BACKEND_URL;
  const apiKey = process.env.API_KEY;

  if (!apiKey) {
    throw new TaskError(503, "API_KEY не настроен в переменных окружения Vercel");
  }

  const method = (req.method || "GET").toUpperCase();
  const body = ["GET", "HEAD"].includes(method) ? undefined : await readBody(req);
  const target = `${backendUrl.replace(/\/+$/, "")}${req.url}`;
  const headers = { "x-api-key": apiKey };
  const init = { method, headers };

  if (body !== undefined && method !== "GET" && method !== "HEAD") {
    headers["content-type"] = "application/json";
    init.body = JSON.stringify(body);
  }

  let upstream;
  try {
    upstream = await fetch(target, init);
  } catch {
    throw new TaskError(502, "Не удалось обратиться к внешнему API");
  }

  const text = await upstream.text();
  res.statusCode = upstream.status;
  res.setHeader("Cache-Control", "no-store");
  const contentType = upstream.headers.get("content-type");
  if (contentType) res.setHeader("Content-Type", contentType);
  res.end(text);
}

function handleHealth(res) {
  const backendUrl = process.env.BACKEND_URL;
  const payload = {
    status: "ok",
    mode: backendUrl ? "proxy" : "serverless",
    apiKeyConfigured: Boolean(process.env.API_KEY),
  };

  if (!backendUrl) payload.tasks = store.list().length;

  sendJson(res, 200, payload);
}

// В обычных (не Next.js) Vercel-функциях нет многосегментного catch-all.
// Поэтому vercel.json переписывает /api/<path> в /api?_path=<path>.
// Здесь восстанавливаем исходный путь, чтобы код работал и локально,
// и после платформенного rewrite.
function restoreOriginalUrl(req) {
  if (!req.url) return;

  const host = req.headers?.host || "localhost";
  const url = new URL(req.url, `http://${host}`);
  const originalPath = url.searchParams.get("_path");
  if (!originalPath) return;

  url.searchParams.delete("_path");
  const query = url.searchParams.toString();
  req.url = `/api/${originalPath.replace(/^\/+/, "")}${query ? `?${query}` : ""}`;
}

async function handleLocal(req, res) {
  const method = (req.method || "GET").toUpperCase();
  const pathname = new URL(req.url || "/", "http://localhost").pathname;

  if (pathname === "/api/tasks") {
    if (method === "GET") return sendJson(res, 200, store.list());

    if (method === "POST") {
      const body = await readBody(req);
      return sendJson(res, 201, store.create(body));
    }

    return sendJson(res, 405, { error: "Метод не поддерживается" });
  }

  const match = /^\/api\/tasks\/([^/]+)$/.exec(pathname);
  if (!match) return sendJson(res, 404, { error: "Маршрут не найден" });

  const id = parseTaskId(match[1]);

  if (method === "GET") {
    const task = store.get(id);
    if (!task) return sendJson(res, 404, { error: "Задача не найдена" });
    return sendJson(res, 200, task);
  }

  if (method === "PUT" || method === "PATCH") {
    const body = await readBody(req);
    return sendJson(res, 200, store.update(id, body));
  }

  if (method === "DELETE") {
    const removed = store.remove(id);
    return sendJson(res, 200, { message: "Удалено", task: removed });
  }

  return sendJson(res, 405, { error: "Метод не поддерживается" });
}

export default async function handler(req, res) {
  try {
    restoreOriginalUrl(req);
    const pathname = new URL(req.url || "/", "http://localhost").pathname;

    if (pathname === "/api/health") return handleHealth(res);
    if (process.env.BACKEND_URL) return await handleProxy(req, res);
    return await handleLocal(req, res);
  } catch (error) {
    if (error instanceof TaskError) {
      return sendJson(res, error.status, { error: error.message, ...error.extra });
    }

    console.error("[api] Внутренняя ошибка:", error?.message || error);
    if (!res.headersSent) {
      sendJson(res, 500, { error: "Внутренняя ошибка сервера" });
    }
  }
}
