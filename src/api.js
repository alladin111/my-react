// Клиент обращается только к своему origin: /api/*.
// В development запросы проксирует Vite (см. vite.config.js),
// в production — serverless-функция Vercel. API-ключ в браузер не попадает.

const REQUEST_TIMEOUT_MS = 15000;

async function request(path, options = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(path, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
      signal: controller.signal,
    });

    const text = await response.text();
    let data = null;

    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        if (response.ok) {
          throw new Error("Сервер вернул некорректный ответ");
        }
      }
    }

    if (!response.ok) {
      throw new Error(data?.error || `Ошибка ${response.status}`);
    }

    return data;
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new Error("Сервер не ответил вовремя. Попробуйте ещё раз.");
    }

    if (error instanceof TypeError) {
      throw new Error("Не удалось связаться с сервером. Проверьте подключение.");
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function fetchTasks() {
  return request("/api/tasks");
}

export async function createTask(task) {
  return request("/api/tasks", {
    method: "POST",
    body: JSON.stringify(task),
  });
}

export async function updateTask(id, changes) {
  return request(`/api/tasks/${id}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
}

export async function deleteTask(id) {
  return request(`/api/tasks/${id}`, {
    method: "DELETE",
  });
}
