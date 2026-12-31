# TodoList — React + Express с деплоем на Vercel

Учебный проект списка задач в клиент-серверном исполнении. Клиент написан на
React + Vite, API — на Express. Для деплоя на Vercel клиент собирается в
статику, а `/api/*` обслуживает serverless-функция, которая скрывает API-ключ
от браузера.

Подробный ход выполнения и результаты проверок — в [REPORT.md](REPORT.md).

## Структура

| Путь | Назначение |
| --- | --- |
| `src/` | React-клиент (Vite) |
| `api/index.js` | Единая serverless-функция Vercel для `/api/*` |
| `todo-backend/` | Исходный Express-сервер для локальной разработки и отдельного деплоя |
| `vercel.json` | Настройки сборки Vercel: Vite, `npm run build`, `dist` |
| `.env.example` | Шаблон переменных окружения без секретов |

Позже клиент из `todo-frontend/` перенесён в корень, чтобы Vercel мог
собирать проект со стандартными настройками (Root Directory — `.`).

## Возможности

- добавление, редактирование, удаление и отметка выполнения задач;
- баннер ошибки с кнопкой повтора последнего действия;
- сводка «всего / выполнено / осталось» с `aria-live` для доступности;
- адаптивная вёрстка и понятные состояния загрузки/пустого списка.

## Локальный запуск

Требуется Node.js 20+ и npm.

### 1. Бэкенд

```bash
cd todo-backend
npm install
copy .env.example .env
# Укажите в .env свой API_KEY, например сгенерированный:
# node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"
npm start
```

Сервер запустится на `http://localhost:3000`.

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

Браузер обращается только к `/api/*` на том же origin. В режиме разработки
Vite проксирует запросы на Express и сам добавляет заголовок `x-api-key`
(см. `vite.config.js`). В production это делает serverless-функция. Поэтому
ключ не попадает в JavaScript-бандл и не виден в DevTools.

## Проверки

```bash
npm run build   # production-сборка в dist/
npm test        # тесты Jest + Testing Library
npm run lint    # oxlint
```

## Как работает API на Vercel

Файл `api/index.js` обслуживает `/api/tasks` и `/api/tasks/:id`. Все запросы
`/api/*` направляются в него правилом из `vercel.json`:

```json
{ "source": "/api/:path*", "destination": "/api?_path=:path*" }
```

Это важно: в обычном (не Next.js) проекте Vercel файл вида `api/[...path].js`
считается динамическим сегментом **только на один уровень**. Поэтому
`/api/tasks` работал, а `/api/tasks/1` получал платформенный 404 ещё до
вызова функции. Rewrite передаёт вложенный путь в параметре `_path`, а
функция `restoreOriginalUrl()` восстанавливает из него исходный `/api/...`
перед обработкой. Так работают и `GET /api/tasks`, и `PUT`/`DELETE`
`/api/tasks/:id`.

Режимы:

1. **Внешний бэкенд.** Если заданы `BACKEND_URL` и `API_KEY`, функция
   проксирует запросы в развёрнутый Express-сервер и добавляет
   `x-api-key` только на серверной стороне.
2. **Встроенное хранилище.** Если `BACKEND_URL` не задан, функция сама
   выполняет CRUD в памяти инстанса. Это удобно для демонстрации на Vercel,
   но данные не сохраняются между холодными стартами. Для постоянного
   хранения укажите `BACKEND_URL`.

Проверка конфигурации без раскрытия секрета:
`GET /api/health` → `{ "status": "ok", "mode": "proxy" | "serverless", "apiKeyConfigured": true | false }`.

| Метод | Маршрут | Действие |
| --- | --- | --- |
| GET | `/api/tasks` | Получить список задач |
| POST | `/api/tasks` | Создать задачу (`{ "title": "..." }`) |
| PUT | `/api/tasks/:id` | Изменить `title` и/или `completed` |
| DELETE | `/api/tasks/:id` | Удалить задачу |

## Деплой на Vercel

Репозиторий: <https://github.com/alladin111/my-react> (публичный).

1. В Vercel выберите **Add New → Project → Import Git Repository** и укажите
   `alladin111/my-react`.
2. Root Directory оставьте `.`. Framework Preset — **Vite**.
3. Build Command — `npm run build`, Output Directory — `dist`.
   Эти же значения продублированы в `vercel.json`.
4. В **Settings → Environment Variables** добавьте для Production, Preview и
   Development:
   - `API_KEY` — ключ для внешнего Express-бэкенда (обязателен при использовании
     `BACKEND_URL`);
   - `BACKEND_URL` — необязательный адрес развёрнутого Express-бэкенда.
     Без него `/api` работает на встроенном хранилище.

> **Важно.** Не называйте секреты `VITE_API_KEY` / `VITE_*`: Vite встраивает
> такие переменные в клиентский бандл, и они становятся доступны любому
> посетителю. В проекте ключ читается только серверным кодом.

Vercel автоматически создаёт deployment при каждом push:
- ветка `main` — Production;
- любая другая ветка и pull request — Preview с отдельной ссылкой.

### CI/CD-сценарий

```bash
# создать ветку с изменениями (если её ещё нет)
git checkout -b feature-optimization
# ... изменить README/интерфейс ...
git add .
git commit -m "docs: обновление README и оптимизация UI"
git push -u origin feature-optimization
# Vercel создаст Preview-ссылку для ветки

git checkout main
git merge --no-ff feature-optimization
git push origin main
# Production обновится автоматически
```

Ветка `feature-optimization` уже создана и смержена в локальный `main`.
Чтобы сначала увидеть Preview, а затем обновить Production, отправьте ветки
именно в таком порядке:

```bash
git push -u origin feature-optimization   # Preview-ссылка
git push origin main                      # Production после проверки Preview
```

## Безопасность

- `.env`, `.env.local`, `.env.*` (кроме `.env.example`), `node_modules/`, `dist/`
  и `.vercel/` исключены через `.gitignore`.
- В репозитории нет реальных ключей. Ранее закоммиченный демонстрационный
  `.env` удалён из индекса; перед реальным использованием сгенерируйте новый
  ключ, так как старый остался в истории Git.
- Если настоящий секрет когда-либо попадал в публичный репозиторий, его нужно
  отозвать (ротировать), а историю — очистить (`git filter-repo`) и выполнить
  force-push. Простая замена файла в новом коммите историю не очищает.
- API-ключ сравнивается на сервере без логирования значения.
- Serverless-функция не принимает ключ от клиента и не пересылает лишние
  заголовки во внешний API.
