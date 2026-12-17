// src/api.js
// Локальная разработка: VITE_API_URL=http://localhost:3000, VITE_API_KEY=super-secret-api-key-12345
// Production: будет загрузка API ключа из URL как window.location.searchParams.get('api-key')
const API_URL = import.meta.env.VITE_API_URL || "https://my-react.chi-eight.vercel.app/api";
const API_KEY = import.meta.env.VITE_API_KEY || "";

if (!API_KEY && import.meta.env.PROD) {
  // Для production можно добавить загрузку API ключа из URL: ?api-key=super-secret-api-key-12345
  const urlKey = window.location.searchParams.get('api-key');
  if (urlKey) {
    console.log('[Production API] Using key from URL:', urlKey.substring(0, 8) + '...');
  }
}

console.log('[API] API_URL:', API_URL);
console.log('[API] API_KEY (первые 8 символов):', API_KEY.substring(0, 8) + '...');

console.log('[API] API_URL:', API_URL);
console.log('[API] API_KEY (первые 8 символов):', API_KEY.substring(0, 8) + '...');

async function handleResponse(res) {
  if (!res.ok) {
    let message = `Ошибка ${res.status}`;
    console.error('[API] Статус не OK:', res.status, res.statusText);
    try {
      const data = await res.json();
      console.error('[API] Ответ сервера:', data);
      if (data?.error) message = data.error;
    } catch (e) { console.error('[API] Не удалось прочитать ответ:', e); }
    throw new Error(message);
  }
  return res.json();
}

const headers = { "Content-Type": "application/json", "x-api-key": API_KEY };
console.log('[API] Заголовки запроса:', headers);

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