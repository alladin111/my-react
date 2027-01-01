# Умный список задач — Smart TodoList

**Production:** <https://my-react-cme5.vercel.app>  
**Ветка разработки:** `feature/smart-todolist`

Учебное веб-приложение для управления задачами: приоритеты, сроки, фильтры,
поиск, умная сортировка и наглядный прогресс. Клиент — React + Vite, API —
Express.js, для Vercel — единая serverless-функция `/api`.

Подробный отчёт: [SMART_TODO_REPORT.md](SMART_TODO_REPORT.md).

## Возможности

- добавление, редактирование и удаление задач;
- отметка выполнения через чекбокс;
- фильтры **Все / Активные / Завершённые** со счётчиками;
- поиск по названию;
- сортировка: умная, по приоритету, по сроку, сначала новые;
- приоритеты «Низкий / Средний / Высокий»;
- сроки выполнения и подсветка просроченных задач;
- сводка: всего, активные, завершённые, просроченные и процент прогресса;
- тёмная и светлая темы через `prefers-color-scheme`;
- адаптивная вёрстка для телефона, планшета и десктопа;
- ошибки сети/сервера, баннер ошибки и кнопка повтора;
- serverless-режим Vercel и проксирование на внешний Express-бэкенд.

## Структура

| Путь | Назначение |
| --- | --- |
| `src/App.jsx` | Состояние приложения, загрузка задач, фильтры и статистика |
| `src/components/TaskForm.jsx` | Форма добавления задачи |
| `src/components/TaskFilters.jsx` | Фильтры, поиск и сортировка |
| `src/components/TaskList.jsx` | Список задач и пустое состояние |
| `src/components/TaskItem.jsx` | Карточка задачи, чекбокс, редактирование, удаление |
| `src/components/StatsPanel.jsx` | Статистика и прогресс-бар |
| `src/lib/taskUtils.js` | Фильтрация, сортировка, сроки и статистика |
| `src/api.js` | Обёртка над `fetch`, обработка ошибок и таймаута |
| `lib/tasks.js` | Общая модель задач, валидация и in-memory `TaskStore` |
| `api/index.js` | Serverless-функция Vercel для `/api/*` |
| `todo-backend/app.js` | Express-приложение, middleware и REST-маршруты |
| `todo-backend/server.js` | Запуск Express-сервера |
| `todo-backend/app.test.js` | Интеграционные тесты API (Node Test Runner) |
| `vercel.json` | Vite, `npm run build`, `dist` и rewrite для `/api/*` |

## Локальный запуск

Требуется Node.js 20.19+ или 22.12+.

### 1. Бэкенд

```bash
cd todo-backend
npm install
copy .env.example .env
# В .env укажите API_KEY, например:
# node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"
npm start
```

API будет доступен на `http://localhost:3000`.

### 2. Клиент

В корне репозитория:

```bash
copy .env.example .env.local
# В .env.local:
# BACKEND_URL=http://localhost:3000
# API_KEY=<тот же ключ, что в todo-backend/.env>
npm install
npm run dev
```

Откройте `http://localhost:5173`.

Браузер обращается только к `/api/*` на своём origin. В development запросы
проксирует Vite и сам добавляет `x-api-key`; в production это делает
serverless-функция Vercel. Ключ не попадает в клиентский JavaScript.

## API

Все маршруты, кроме `GET /api/health`, требуют заголовок `x-api-key`.

| Метод | Маршрут | Действие |
| --- | --- | --- |
| GET | `/api/health` | Проверка сервиса и наличия ключа |
| GET | `/api/tasks` | Список задач |
| GET | `/api/tasks/:id` | Одна задача |
| POST | `/api/tasks` | Создать задачу |
| PUT / PATCH | `/api/tasks/:id` | Обновить поля задачи |
| DELETE | `/api/tasks/:id` | Удалить задачу |

Модель задачи:

```json
{
  "id": 1,
  "title": "Подготовить отчёт",
  "completed": false,
  "priority": "high",
  "dueDate": "2027-01-15",
  "createdAt": "2027-01-01T10:00:00.000Z",
  "updatedAt": "2027-01-01T10:00:00.000Z"
}
```

- `title` — непустая строка до 200 символов;
- `priority` — `low`, `medium` или `high` (по умолчанию `medium`);
- `dueDate` — `YYYY-MM-DD` или `null`;
- `completed` — только `boolean`.

Пример запроса:

```bash
curl -X POST http://localhost:3000/api/tasks \
  -H "Content-Type: application/json" \
  -H "x-api-key: <ваш API_KEY>" \
  -d '{"title":"Подготовить отчёт","priority":"high","dueDate":"2027-01-15"}'
```

## Проверки

```bash
npm run lint    # oxlint
npm test        # Jest: компоненты, утилиты и API-клиент
npm run build   # production-сборка в dist/
```

В текущей версии — **35 Jest-тестов** (8 наборов) и **8 интеграционных
тестов API**. Запуск тестов бэкенда:

```bash
cd todo-backend
npm test
```

## Как работает API на Vercel

`api/index.js` обслуживает `/api/*`. В `vercel.json` используется rewrite:

```json
{ "source": "/api/:path*", "destination": "/api?_path=:path*" }
```

В обычных (не Next.js) Vercel-функциях `api/[...path].js` захватывает только
один сегмент пути. Поэтому путь передаётся через `_path`, а функция
`restoreOriginalUrl()` восстанавливает исходный `/api/...` перед обработкой.

Режимы:

1. **Внешний Express-бэкенд.** Если заданы `BACKEND_URL` и `API_KEY`,
   запросы проксируются во внешний Express, а `x-api-key` добавляется на
   серверной стороне.
2. **Встроенное хранилище.** Если `BACKEND_URL` не задан, функция выполняет
   CRUD в памяти инстанса. Этого достаточно для демо, но данные не
   сохраняются между холодными стартами и могут быть не видны разным
   инстансам. Для постоянного хранения укажите `BACKEND_URL`.

Проверка конфигурации:
`GET /api/health` → `{ "status": "ok", "mode": "...", "apiKeyConfigured": true, "tasks": 4 }`
(поле `tasks` возвращается только во встроенном serverless-режиме).

## Деплой на Vercel

Репозиторий: <https://github.com/alladin111/my-react> (публичный).

1. В Vercel выберите **Add New → Project → Import Git Repository** и укажите
   `alladin111/my-react`.
2. Root Directory — `.`, Framework Preset — **Vite**.
3. Build Command — `npm run build`, Output Directory — `dist`.
4. В **Settings → Environment Variables** для Production, Preview и
   Development задайте:
   - `API_KEY` — ключ для внешнего Express-бэкенда (обязателен в режиме
     прокси);
   - `BACKEND_URL` — необязательный адрес развёрнутого Express-бэкенда.

> Не используйте префикс `VITE_` для секретов: такие переменные Vite
> встраивает в клиентский бандл.

Vercel автоматически создаёт deployment при push:
- `main` — Production;
- `feature/smart-todolist` и другие ветки — Preview с отдельной ссылкой.

```bash
git push -u origin feature/smart-todolist   # Preview
# проверить Preview-ссылку
git checkout main
git merge --no-ff feature/smart-todolist
git push origin main                        # Production
```

## CI

GitHub Actions запускает lint, Jest-тесты, сборку и тесты Express API:
`.github/workflows/ci.yml`. Проверка секретов: `.env`-файлы не должны
попадать в индекс Git.

## Безопасность

- `.env`, `.env.local`, `.env.*` (кроме `.env.example`), `node_modules/`,
  `dist/` и `.vercel/` исключены из Git.
- В репозитории нет реальных ключей.
- Express проверяет `x-api-key` для всех `/api/*` (кроме health) через
  middleware; ключ сравнивается через `crypto.timingSafeEqual` и не пишется
  в логи.
- Внешний API получает ключ только от серверной функции Vercel.
