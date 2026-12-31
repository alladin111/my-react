// Serverless-слой Vercel для /api/*.
//
// 1. Если задан BACKEND_URL, запросы проксируются в развёрнутый Express-бэкенд.
//    API_KEY добавляется здесь, на сервере, и никогда не попадает в браузер.
// 2. Если BACKEND_URL не задан, функция сама выполняет CRUD над задачами
//    в памяти инстанса — этого достаточно для учебного демо на Vercel.
//    Для постоянного хранения используйте внешний бэкенд (BACKEND_URL).

const DEFAULT_TASKS = [
  { id: 1, title: "Изучить Express", completed: false },
  { id: 2, title: "Сделать TodoList", completed: true },
];

let tasks = DEFAULT_TASKS.map((task) => ({ ...task }));
let nextId = DEFAULT_TASKS.length + 1;

class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateTitle(title) {
  if (typeof title !== "string") return "Поле title должно быть строкой";
  if (!title.trim()) return "Поле title не может быть пустым";
  return null;
}

function validateCompleted(completed) {
  if (completed === undefined) return null;
  if (typeof completed !== "boolean") {
    return "Поле completed должно быть логическим (true или false)";
  }
  return null;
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
    throw new HttpError(400, "Некорректный JSON в теле запроса");
  }
}

function parseTaskId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id)) throw new HttpError(400, "Некорректный id");
  return id;
}

function handleProxy(req, res) {
  const backendUrl = process.env.BACKEND_URL;
  const apiKey = process.env.API_KEY;

  if (!apiKey) {
    return sendJson(res, 503, {
      error: "API_KEY не настроен в переменных окружения Vercel",
    });
  }

  return (async () => {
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
      return sendJson(res, 502, { error: "Не удалось обратиться к внешнему API" });
    }

    const text = await upstream.text();
    res.statusCode = upstream.status;
    res.setHeader("Cache-Control", "no-store");
    const contentType = upstream.headers.get("content-type");
    if (contentType) res.setHeader("Content-Type", contentType);
    res.end(text);
  })();
}

function handleHealth(res) {
  const backendUrl = process.env.BACKEND_URL;
  sendJson(res, 200, {
    status: "ok",
    mode: backendUrl ? "proxy" : "serverless",
    apiKeyConfigured: Boolean(process.env.API_KEY),
  });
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
    if (method === "GET") return sendJson(res, 200, tasks);

    if (method === "POST") {
      const body = await readBody(req);
      if (!isPlainObject(body)) {
        throw new HttpError(400, "Ожидается JSON-объект в теле запроса", {
          expected: { title: "string" },
        });
      }

      const titleError = validateTitle(body.title);
      if (titleError) {
        throw new HttpError(400, titleError, {
          expected: { title: "string (непустая)" },
        });
      }

      const newTask = {
        id: nextId++,
        title: body.title.trim(),
        completed: false,
      };
      tasks.push(newTask);
      return sendJson(res, 201, newTask);
    }

    return sendJson(res, 405, { error: "Метод не поддерживается" });
  }

  const match = /^\/api\/tasks\/([^/]+)$/.exec(pathname);
  if (!match) return sendJson(res, 404, { error: "Маршрут не найден" });

  const id = parseTaskId(match[1]);

  if (method === "PUT") {
    const body = await readBody(req);
    if (!isPlainObject(body)) {
      throw new HttpError(400, "Ожидается JSON-объект в теле запроса", {
        expected: { title: "string?", completed: "boolean?" },
      });
    }

    const task = tasks.find((item) => item.id === id);
    if (!task) return sendJson(res, 404, { error: "Задача не найдена" });

    const { title, completed } = body;
    if (title === undefined && completed === undefined) {
      throw new HttpError(400, "Передайте хотя бы одно поле: title или completed", {
        expected: { title: "string?", completed: "boolean?" },
      });
    }

    if (title !== undefined) {
      const titleError = validateTitle(title);
      if (titleError) throw new HttpError(400, titleError);
    }

    const completedError = validateCompleted(completed);
    if (completedError) {
      throw new HttpError(400, completedError, {
        expected: { completed: "boolean" },
      });
    }

    if (title !== undefined) task.title = title.trim();
    if (completed !== undefined) task.completed = completed;
    return sendJson(res, 200, task);
  }

  if (method === "DELETE") {
    const index = tasks.findIndex((item) => item.id === id);
    if (index === -1) return sendJson(res, 404, { error: "Задача не найдена" });
    const [removed] = tasks.splice(index, 1);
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
    if (error instanceof HttpError) {
      return sendJson(res, error.status, { error: error.message, ...error.extra });
    }

    console.error("[api] Внутренняя ошибка:", error?.message || error);
    if (!res.headersSent) {
      sendJson(res, 500, { error: "Внутренняя ошибка сервера" });
    }
  }
}
