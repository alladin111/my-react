# TodoList App (React + Express + API-ключ)

## Структура
- `todo-frontend/` — клиент на React (Vite)
- `todo-backend/` — сервер на Express

## Запуск сервера

```bash
cd todo-backend
npm install
# создайте .env:
# PORT=3000
# API_KEY=super-secret-api-key-12345
node server.js
```

## Запуск клиента

```bash
cd todo-frontend
npm install
# создайте .env:
# VITE_API_URL=http://localhost:3000
# VITE_API_KEY=super-secret-api-key-12345
npm run dev
```

Откройте http://localhost:5173

## API

| Метод | Маршрут | Описание |
|-------|---------|----------|
| GET | /api/tasks | Все задачи |
| POST | /api/tasks | Добавить задачу |
| PUT | /api/tasks/:id | Обновить задачу |
| DELETE | /api/tasks/:id | Удалить задачу |

Все маршруты `/api/*` требуют заголовок `x-api-key`.