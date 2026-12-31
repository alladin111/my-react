# Отчёт по практической работе

## «Развёртывание React-приложения на Vercel, автоматический деплой из GitHub и безопасное хранение секретных данных»

**Проект:** TodoList (React + Vite + Express)  
**Репозиторий:** <https://github.com/alladin111/my-react> (публичный)  
**Дата:** 31.12.2026

---

## 1. Цель работы

Развернуть React-приложение списка задач на Vercel, настроить автоматический
деплой из GitHub и организовать безопасное хранение API-ключа.

## 2. Исходные данные

В репозитории находилось клиент-серверное приложение TodoList:

- `todo-frontend/` — React-клиент на Vite;
- `todo-backend/` — Express API с проверкой ключа `x-api-key`.

В исходном состоянии в Git были закоммичены `todo-backend/.env` и
`todo-backend/node_modules/`, а ключ клиента имел префикс `VITE_API_KEY`.
Такой ключ Vite встраивает в клиентский бандл, поэтому он не мог считаться
секретным.

## 3. Выполненные действия

### 3.1. Подготовка проекта

- Клиент `todo-frontend/` перенесён в корень репозитория: теперь Vercel
  собирает проект со стандартными настройками (Root Directory — `.`).
- Создан `vercel.json` с настройками:
  - Framework — **Vite**;
  - Build Command — **`npm run build`**;
  - Output Directory — **`dist`**.
- В корне создана единая serverless-функция `api/index.js` для `/api/*`.
  Она выполняет CRUD задач, а при заданных `BACKEND_URL` и `API_KEY`
  проксирует запросы во внешний Express-бэкенд, добавляя `x-api-key` только
  на серверной стороне.
- В `vercel.json` добавлен rewrite `/api/:path*` → `/api?_path=:path*`:
  в обычных (не Next.js) Vercel-функциях `[...path]` захватывает только один
  сегмент, из-за чего `PUT`/`DELETE` `/api/tasks/:id` получали платформенный
  404. Вложенный путь передаётся через параметр `_path`, а функция
  `restoreOriginalUrl()` восстанавливает исходный `req.url` перед обработкой.
- Настроен Vite dev-proxy: браузер обращается к `/api`, а ключ добавляет
  dev-сервер. В production это делает serverless-функция.
- `.gitignore` дополнен: игнорируются `node_modules/`, `dist/`, `.env`,
  `.env.*` (кроме `.env.example`), `.vercel/`, `.npm-cache/`, логи и
  редакторские файлы.
- Из индекса Git удалены `todo-backend/.env`, `todo-backend/node_modules/`
  и служебная папка `.qwen/`. Добавлены шаблоны `.env.example` и
  `todo-backend/.env.example` без секретов.
- `todo-backend/server.js`: убрано логирование ключа, исправлена проверка
  ключа (сравнение через `crypto.timingSafeEqual`), добавлено доверенное
  проксирование и настраиваемый CORS.
- Локальный демонстрационный ключ заменён на новый случайный ключ длиной
  64 hex-символа. Он хранится только в игнорируемых `.env`-файлах.
- Добавлен workflow `.github/workflows/ci.yml`: lint, тесты, проверка
  отсутствия `.env` в индексе и сборка при push/PR.

### 3.2. GitHub

- Проверено, что репозиторий `alladin111/my-react` публичный.
- В Git добавлены коммиты с подготовленным проектом, ветка
  `feature-optimization` и её слияние в `main`:
  - `b9fa38c` — подготовка TodoList к деплою;
  - `52016d3` — сводка по задачам и обновление README (ветка
    `feature-optimization`);
  - `4143fa0` — merge `feature-optimization` в `main`;
  - `71634fe` — уточнение порядка публикации и `.vercelignore`.
- Проверено, что в текущем дереве нет реальных ключей: `git grep` не
  находит значение ключа ни в одном отслеживаемом файле, а `dist/` не
  содержит ключ.
- Ветка `feature-optimization` сохранена после слияния — её можно
  отправить в GitHub для получения Preview-ссылки.

> В окружении подготовки отчёта не было авторизованного доступа к GitHub
> и Vercel, поэтому push и создание Vercel-проекта не выполнялись. Команды
> для завершения приведены в разделе 6.

### 3.3. Vercel

Настройки проекта заданы в `vercel.json`:

```json
{
  "framework": "vite",
  "buildCommand": "npm run build",
  "outputDirectory": "dist"
}
```

В настройках Vercel (Production, Preview, Development) необходимо задать:

| Переменная | Назначение | Обязательность |
| --- | --- | --- |
| `API_KEY` | Ключ для внешнего Express-бэкенда; читается только serverless-функцией | При использовании `BACKEND_URL` |
| `BACKEND_URL` | Адрес развёрнутого Express-бэкенда | Необязательно |

Если `BACKEND_URL` не задан, функция `/api` работает на встроенном
in-memory-хранилище — этого достаточно для учебной демонстрации. Для
постоянного хранения нужно указать `BACKEND_URL`.

Ключ не передаётся из браузера: `src/api.js` не содержит `API_KEY`, а
`vite.config.js` добавляет `x-api-key` только в dev-proxy. Проверка
`/api/health` возвращает `apiKeyConfigured` без раскрытия значения ключа.

### 3.4. CI/CD

- Ветка `feature-optimization` создана, в неё добавлены изменение интерфейса
  (сводка «всего / выполнено / осталось») и обновление README.
- Ветка смержена в `main` merge-коммитом.
- При push в Vercel:
  - push ветки `feature-optimization` → Preview deployment;
  - push `main` → Production deployment.
- Дополнительно добавлен GitHub Actions workflow для CI-проверок.

## 4. Проверки

| Проверка | Команда | Результат |
| --- | --- | --- |
| Production-сборка | `npm run build` | успешно, Vite 8.4.6, `dist/` |
| Тесты | `npm test -- --runInBand` | 4 suite, 14 тестов, все пройдены |
| Линтер | `npm run lint` | 0 warnings, 0 errors |
| Serverless API | локальный тест handler | CRUD, валидация, proxy-режим и передача `x-api-key` — успешно |
| Dev-proxy | Express + Vite | CRUD через `/api` без ключа в браузере — успешно |
| Секреты | `git grep`, поиск в `dist/` | ключ отсутствует |
| Индекс Git | `git ls-files` | только `.env.example` |

## 5. Безопасность

- Секреты не входят в Git: `.env`-файлы и `node_modules/` игнорируются.
- Ключ не имеет префикса `VITE_` и не попадает в клиентский JavaScript.
- API-ключ используется только в серверном коде: Express-бэкенд и
  Vercel-функция.
- Ключ сравнивается на сервере без записи значения в логи.
- Ранее закоммиченный `.env` удалён из индекса, а локальный ключ заменён на
  новый. Старый ключ остаётся в истории Git — если он когда-либо был
  настоящим, его нужно отозвать, а историю очистить через `git filter-repo`
  и force-push.
- Для учётной записи Vercel рекомендуется включить защиту Production от
  несанкционированных доступов на уровне команды и не выдавать
  `API_KEY` в клиентский код.

## 6. Оставшиеся шаги

1. Отправить ветки и проверить Preview до Production:

```bash
git push -u origin feature-optimization
git push origin main
```

2. В Vercel импортировать репозиторий `alladin111/my-react`:
   - Root Directory — `.`;
   - Framework — Vite;
   - Build Command — `npm run build`;
   - Output Directory — `dist`.
3. Добавить `API_KEY` (и при необходимости `BACKEND_URL`) в настройки
   окружения проекта для Production, Preview и Development.
4. Открыть Preview-ссылку ветки `feature-optimization`, затем убедиться, что
   после push в `main` обновился Production-домен.

## 7. Вывод

Проект подготовлен к автоматическому деплою на Vercel: сборка воспроизводима,
API-ключ вынесен на серверную сторону, секреты исключены из Git, а ветвление
и merge-коммиты демонстрируют CI/CD-сценарий с Preview и Production.
Фактическое создание Vercel-проекта и push требуют входа в учётные записи
GitHub и Vercel.
