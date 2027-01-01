import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, test } from "node:test";
import { createApp } from "./app.js";
import { TaskStore, createSeedTasks } from "../lib/tasks.js";

const API_KEY = "test-secret-key";
const store = new TaskStore(createSeedTasks(new Date("2027-01-01T10:00:00.000Z")));

let server;
let baseUrl;

before(async () => {
  const app = createApp({ store, apiKey: API_KEY });
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  if (!server) return;
  await new Promise((resolve) => server.close(resolve));
});

async function request(path, { method = "GET", key = API_KEY, body } = {}) {
  const headers = {};
  if (key !== null) headers["x-api-key"] = key;
  if (body !== undefined) headers["content-type"] = "application/json";

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }

  return { status: response.status, data };
}

test("health доступен без ключа", async () => {
  const response = await request("/api/health", { key: null });
  assert.equal(response.status, 200);
  assert.equal(response.data.status, "ok");
  assert.equal(response.data.apiKeyConfigured, true);
});

test("запрос без API-ключа отклоняется", async () => {
  const response = await request("/api/tasks", { key: null });
  assert.equal(response.status, 401);
  assert.match(response.data.error, /API-ключ/i);
});

test("неверный API-ключ отклоняется", async () => {
  const response = await request("/api/tasks", { key: "wrong-key" });
  assert.equal(response.status, 403);
  assert.match(response.data.error, /Неверный API-ключ/i);
});

test("GET /api/tasks возвращает задачи с новыми полями", async () => {
  const response = await request("/api/tasks");
  assert.equal(response.status, 200);
  assert.equal(response.data.length, 4);
  assert.ok(response.data.every((task) => "priority" in task));
  assert.ok(response.data.every((task) => "dueDate" in task));
});

test("POST /api/tasks валидирует и создаёт задачу", async () => {
  const invalid = await request("/api/tasks", {
    method: "POST",
    body: { title: "   " },
  });
  assert.equal(invalid.status, 400);

  const invalidPriority = await request("/api/tasks", {
    method: "POST",
    body: { title: "Задача", priority: "urgent" },
  });
  assert.equal(invalidPriority.status, 400);

  const created = await request("/api/tasks", {
    method: "POST",
    body: { title: "  Новая задача  ", priority: "high", dueDate: "2027-01-10" },
  });

  assert.equal(created.status, 201);
  assert.equal(created.data.title, "Новая задача");
  assert.equal(created.data.priority, "high");
  assert.equal(created.data.dueDate, "2027-01-10");
  assert.equal(created.data.completed, false);
});

test("PATCH /api/tasks/:id обновляет статус и другие поля", async () => {
  const created = await request("/api/tasks", {
    method: "POST",
    body: { title: "Задача для обновления" },
  });
  assert.equal(created.status, 201);

  const toggled = await request(`/api/tasks/${created.data.id}`, {
    method: "PATCH",
    body: { completed: true },
  });
  assert.equal(toggled.status, 200);
  assert.equal(toggled.data.completed, true);

  const updated = await request(`/api/tasks/${created.data.id}`, {
    method: "PATCH",
    body: { priority: "low", dueDate: null },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.data.priority, "low");
  assert.equal(updated.data.dueDate, null);

  const invalid = await request(`/api/tasks/${created.data.id}`, {
    method: "PATCH",
    body: { completed: "false" },
  });
  assert.equal(invalid.status, 400);
});

test("GET и DELETE /api/tasks/:id работают, удалённая задача возвращает 404", async () => {
  const created = await request("/api/tasks", {
    method: "POST",
    body: { title: "Удаляемая задача" },
  });
  assert.equal(created.status, 201);

  const fetched = await request(`/api/tasks/${created.data.id}`);
  assert.equal(fetched.status, 200);
  assert.equal(fetched.data.title, "Удаляемая задача");

  const removed = await request(`/api/tasks/${created.data.id}`, {
    method: "DELETE",
  });
  assert.equal(removed.status, 200);
  assert.equal(removed.data.message, "Удалено");

  const missing = await request(`/api/tasks/${created.data.id}`);
  assert.equal(missing.status, 404);
});

test("некорректный id возвращает 400", async () => {
  const response = await request("/api/tasks/not-a-number");
  assert.equal(response.status, 400);
});
