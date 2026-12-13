// src/api.js
const API_URL = import.meta.env.VITE_API_URL || "";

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

const headers = { "Content-Type": "application/json" };

export async function fetchTasks() {
  const res = await fetch(`${API_URL}/api/tasks`, { headers });
  return handleResponse(res);
}

export async function createTask(title) {
  const res = await fetch(`${API_URL}/api/tasks`, {
    method: "POST",
    headers,
    body: JSON.stringify({ title }),
  });
  return handleResponse(res);
}

export async function updateTask(id, data) {
  const res = await fetch(`${API_URL}/api/tasks/${id}`, {
    method: "PUT",
    headers,
    body: JSON.stringify(data),
  });
  return handleResponse(res);
}

export async function deleteTask(id) {
  const res = await fetch(`${API_URL}/api/tasks/${id}`, {
    method: "DELETE",
    headers,
  });
  return handleResponse(res);
}