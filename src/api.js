// Клиент обращается только к своему origin: /api/*.
// В development запросы проксирует Vite (см. vite.config.js),
// в production — serverless-функция Vercel. API-ключ в браузер не попадает.

async function handleResponse(res) {
  if (!res.ok) {
    let message = `Ошибка ${res.status}`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      // тело ответа не JSON
    }
    throw new Error(message);
  }
  return res.json();
}

async function request(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  return handleResponse(res);
}

export async function fetchTasks() {
  return request("/api/tasks");
}

export async function createTask(title) {
  return request("/api/tasks", {
    method: "POST",
    body: JSON.stringify({ title }),
  });
}

export async function updateTask(id, data) {
  return request(`/api/tasks/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteTask(id) {
  return request(`/api/tasks/${id}`, {
    method: "DELETE",
  });
}
