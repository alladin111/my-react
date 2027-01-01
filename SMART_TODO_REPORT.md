# Отчёт по практической работе

## «Умный список задач» (Smart TodoList)

**Ветка:** `feature/smart-todolist`  
**Стек:** React 19, Vite 8, Express 5, Jest, Testing Library  
**Production-ссылка:** <https://my-react-cme5.vercel.app> (обновляется после
merge ветки в `main`)

---

## 1. Цель

На основе существующего клиент-серверного TodoList разработать
веб-приложение «Умный список задач» с адаптивным интерфейсом, фильтрами,
приоритетами, сроками, поиском, REST API и unit-тестами React-компонентов.

## 2. Frontend

Реализованы компоненты:

| Компонент | Ответственность |
| --- | --- |
| `TaskForm` | Форма добавления: название, приоритет, срок |
| `TaskFilters` | Фильтры «Все / Активные / Завершённые», поиск, сортировка |
| `TaskList` | Список задач и пустое состояние |
| `TaskItem` | Чекбокс, карточка задачи, редактирование, удаление |
| `StatsPanel` | Всего, активные, завершённые, просроченные, прогресс-бар |

Интерфейс:

- адаптивная вёрстка на HTML5/CSS3: CSS Grid, Flexbox, CSS-переменные,
  media queries; поддерживаются светлая и тёмная темы через
  `prefers-color-scheme`;
- интерактивные формы, кнопки и кастомные чекбоксы;
- семантические элементы `header`, `main`, `section`, `form`, `ul`, `dl`;
- доступность: `label`, `aria-pressed`, `aria-live`, `role="progressbar"`,
  `role="alert"`, видимый фокус;
- поиск по названию и четыре режима сортировки, включая умную (активные
  задачи, приоритет, срок).

## 3. Backend

- Express.js, ESM-модули.
- Модель задачи: `id`, `title`, `completed`, `priority`, `dueDate`,
  `createdAt`, `updatedAt`.
- REST-маршруты:
  - `GET /api/tasks`, `GET /api/tasks/:id`;
  - `POST /api/tasks`;
  - `PUT`/`PATCH /api/tasks/:id`;
  - `DELETE /api/tasks/:id`;
  - `GET /api/health`.
- Middleware:
  - `checkApiKey` — проверка `x-api-key` через `crypto.timingSafeEqual`;
  - `validateCreate` / `validateUpdate` — валидация полей и типов;
  - централизованный обработчик ошибок JSON и запросов.
- Хранилище — массив объектов в памяти (`TaskStore`), общий для Express и
  serverless-функции Vercel.
- Для Vercel сохранён rewrite `/api/:path*` → `/api?_path=:path*`, поэтому
  вложенные маршруты `/api/tasks/:id` доходят до функции.

## 4. Взаимодействие с API

- ES6+: `async/await`, `fetch`, модули.
- `src/api.js`:
  - загрузка, создание, обновление (PATCH), удаление;
  - таймаут запроса через `AbortController`;
  - обработка сетевых ошибок, ошибок сервера и некорректного JSON;
  - понятные сообщения на русском языке.
- Ошибка отображается в баннере с кнопками «Повторить» и «Закрыть».
- При ошибке добавления введённые данные остаются в форме.

## 5. Тестирование

Jest + Testing Library, 8 наборов и **35 тестов**:

- `App.test.jsx` — загрузка, добавление, фильтры, поиск, смена статуса,
  удаление, ошибка сети и повтор;
- `TaskForm.test.jsx` — валидация, отправка, очистка, сохранение при ошибке;
- `TaskFilters.test.jsx` — фильтры, поиск, сортировка;
- `TaskItem.test.jsx` — чекбокс, удаление, редактирование, просроченный срок;
- `TaskList.test.jsx` — список и пустое состояние;
- `StatsPanel.test.jsx` — статистика и progressbar;
- `taskUtils.test.js` — фильтрация, сортировка, статистика;
- `api.test.jsx` — методы HTTP-клиента и обработка ошибок.

Дополнительно Express API покрыт 8 интеграционными тестами
(`todo-backend/app.test.js`, Node Test Runner): проверка ключа, CRUD,
валидация, некорректный id.

## 6. Деплой и CI/CD

- `vercel.json`: framework Vite, `npm run build`, output `dist`.
- `/api/*` обслуживает `api/index.js`.
- GitHub Actions (`.github/workflows/ci.yml`) выполняет:
  - `npm ci` для клиента и бэкенда;
  - проверку отсутствия `.env` в индексе;
  - lint, Jest-тесты, тесты API и production-сборку.
- Vercel автоматически создаёт Preview для ветки и Production для `main`.

Команды публикации:

```bash
git push -u origin feature/smart-todolist   # Preview-ссылка
# проверить Preview
git checkout main
git merge --no-ff feature/smart-todolist
git push origin main                        # Production
```

## 7. Безопасность

- Секреты не попадают в Git: `.env`, `.env.local`, `.env.*` (кроме
  `.env.example`) игнорируются.
- Клиент не содержит API-ключ.
- Express требует заголовок `x-api-key` для всех `/api/*`, кроме health.
- Внешний API получает ключ только от serverless-функции Vercel.
- Ключ не пишется в логи и сравнивается без утечки по времени.

## 8. Проверки

| Проверка | Результат |
| --- | --- |
| `npm test -- --runInBand` | 8 наборов, 35 тестов, все пройдены |
| `npm run lint` | 0 ошибок, 0 предупреждений |
| `npm run build` | успешно, Vite 8.4.6 |
| `node app.test.js` (backend) | 8 тестов, все пройдены |
| E2E через Vite-прокси | GET/POST/PATCH/DELETE работают |
| Serverless API | CRUD с новыми полями и вложенными путями проверен |
