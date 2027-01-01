import { jest } from "@jest/globals";
import { createTask, fetchTasks, updateTask } from "../api";

const originalFetch = global.fetch;

function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => (data === undefined ? "" : JSON.stringify(data)),
  };
}

afterEach(() => {
  global.fetch = originalFetch;
});

describe("api client", () => {
  test("fetchTasks выполняет GET и возвращает JSON", async () => {
    global.fetch = jest.fn().mockResolvedValue(jsonResponse([{ id: 1 }]));

    await expect(fetchTasks()).resolves.toEqual([{ id: 1 }]);
    expect(global.fetch).toHaveBeenCalledWith(
      "/api/tasks",
      expect.objectContaining({
        headers: expect.objectContaining({
          "Content-Type": "application/json",
        }),
      })
    );
  });

  test("createTask отправляет POST с JSON-телом", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue(jsonResponse({ id: 2, title: "Новая" }, 201));

    const payload = { title: "Новая", priority: "high", dueDate: null };
    await createTask(payload);

    expect(global.fetch).toHaveBeenCalledWith(
      "/api/tasks",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify(payload),
      })
    );
  });

  test("updateTask отправляет PATCH", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue(jsonResponse({ id: 1, completed: true }));

    await updateTask(1, { completed: true });

    expect(global.fetch).toHaveBeenCalledWith(
      "/api/tasks/1",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ completed: true }),
      })
    );
  });

  test("показывает сообщение сервера при ошибке", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue(jsonResponse({ error: "Некорректный запрос" }, 400));

    await expect(fetchTasks()).rejects.toThrow("Некорректный запрос");
  });

  test("обрабатывает сетевую ошибку", async () => {
    global.fetch = jest.fn().mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(fetchTasks()).rejects.toThrow(
      "Не удалось связаться с сервером"
    );
  });
});
