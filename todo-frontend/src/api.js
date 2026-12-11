// src/api.js
const API_URL = import.meta.env.VITE_API_URL;
const API_KEY = import.meta.env.VITE_API_KEY;

const headers = {
  "Content-Type": "application/json",
  "x-api-key": API_KEY,
};

// GET /api/tasks
export async function fetchTasks() {
  const res = await fetch(`${API_URL}/api/tasks`, { headers });
  if (!res.ok) throw new Error(`Ошибка загрузки: ${res.status}`);
  return res.json();
}

// POST /api/tasks
export async function createTask(title) {
  const res = await fetch(`${API_URL}/api/tasks`, {
    method: "POST",
    headers,
    body: JSON.stringify({ title }),
  });
  if (!res.ok) throw new Error(`Ошибка создания: ${res.status}`);
  return res.json();
}

// PUT /api/tasks/:id
export async function updateTask(id, data) {
  const res = await fetch(`${API_URL}/api/tasks/${id}`, {
    method: "PUT",
    headers,
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Ошибка обновления: ${res.status}`);
  return res.json();
}
async function handleResponse(res) {
  if (!res.ok) {
    let message = `Ошибка ${res.status}`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch { /* тело не JSON */ }
    throw new Error(message);
  }
  return res.json();
}
// DELETE /api/tasks/:id
export async function deleteTask(id) {
  const res = await fetch(`${API_URL}/api/tasks/${id}`, {
    method: "DELETE",
    headers,
  });
  if (!res.ok) throw new Error(`Ошибка удаления: ${res.status}`);
  return res.json();
}