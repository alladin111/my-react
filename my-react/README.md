# Todo List — React + Jest

Простое приложение для управления списком задач на React.
Проект демонстрирует юнит- и интеграционные тесты с помощью Jest и React Testing Library.

 Функциональность

- Добавление задачи через поле ввода и кнопку «Добавить»
- Отображение списка задач
- Удаление задачи по кнопке «Удалить»
- Счётчик текущего количества задач

 Стек

- React (JSX)
- Jest — среда тестирования
- @testing-library/react — тестирование компонентов
- @testing-library/jest-dom — дополнительные матчеры (`toBeInTheDocument`)
- jest-environment-jsdom — эмуляция браузерного окружения
- Babel — трансформация JSX и ES-модулей
- Vite — сборка и dev-сервер

 Структура проекта
my-react/
├── my-react/ 
│ ├── babel.config.cjs
│ ├── jest.config.cjs
│ ├── setupTests.js
│ ├── vite.config.js
│ ├── package.json
│ ├── src/
│ │ ├── App.jsx
│ │ ├── TaskInput.jsx
│ │ ├── TaskItem.jsx
│ │ ├── TaskList.jsx
│ │ ├── index.jsx
│ │ └── ...
│ └── src/tests/
│ ├── TaskInput.test.jsx
│ ├── TaskItem.test.jsx
│ ├── TaskList.test.jsx
│ └── App.test.jsx


 Установка и запуск

 1. Клонирование репозитория

git clone https://github.com/alladin111/my-react.git
cd my-react/my-react

npm install

npm run dev

Запуск тестов

npm test
Ожидаемый результат:

PASS  src/tests/TaskInput.test.jsx
PASS  src/tests/TaskItem.test.jsx
PASS  src/tests/TaskList.test.jsx
PASS  src/tests/App.test.jsx

Test Suites: 4 passed, 4 total
Tests:       8 passed, 8 total
Запуск в режиме наблюдения:


npm test -- --watch
Запуск с отчётом о покрытии:


npm test -- --coverage
Описание тестов
Файл				Что проверяется
TaskInput.test.jsx	Рендер input и кнопки; вызов setInputValue при вводе; вызов onAddTask при клике
TaskItem.test.jsx	Рендер текста задачи; вызов onDelete с task.id при клике
TaskList.test.jsx	Рендер всех элементов списка
App.test.jsx		Добавление задачи и её отображение; удаление задачи (с проверкой до и после)
Конфигурация
setupTests.js — подключает дополнительные матчеры:


import '@testing-library/jest-dom';
babel.config.cjs — трансформация JSX и ESM:


module.exports = {
  presets: [
    ["@babel/preset-env", { targets: { node: "current" } }],
    ["@babel/preset-react", { runtime: "automatic" }],
  ],
};
jest.config.cjs — действующая конфигурация Jest:


module.exports = {
  testEnvironment: "jsdom",
  moduleNameMapper: {
    "\\.(css|less|scss|sass)$": "identity-obj-proxy",
  },
  transform: {
    "^.+\\.(t|j)sx?$": "babel-jest",
  },
  setupFilesAfterEnv: ["<rootDir>/setupTests.js"],
};