// Общая модель задач для Express-бэкенда и Vercel-функции.
// Не содержит Node-специфичных API, поэтому может использоваться в обоих слоях.

export const PRIORITIES = ["low", "medium", "high"];
export const DEFAULT_PRIORITY = "medium";
export const MAX_TITLE_LENGTH = 200;

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export class TaskError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.name = "TaskError";
    this.status = status;
    this.extra = extra;
  }
}

export function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function getDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateWithOffset(days, base = new Date()) {
  const date = new Date(base);
  date.setDate(date.getDate() + days);
  return getDateString(date);
}

export function createSeedTasks(now = new Date()) {
  const createdAt = now.toISOString();

  return [
    {
      id: 1,
      title: "Изучить Express",
      completed: false,
      priority: "high",
      dueDate: dateWithOffset(1, now),
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: 2,
      title: "Сделать Smart TodoList",
      completed: true,
      priority: "medium",
      dueDate: dateWithOffset(-1, now),
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: 3,
      title: "Написать тесты для компонентов",
      completed: false,
      priority: "medium",
      dueDate: dateWithOffset(2, now),
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: 4,
      title: "Проверить деплой на Vercel",
      completed: false,
      priority: "low",
      dueDate: dateWithOffset(5, now),
      createdAt,
      updatedAt: createdAt,
    },
  ];
}

export function validateTitle(title) {
  if (typeof title !== "string") return "Поле title должно быть строкой";
  if (!title.trim()) return "Поле title не может быть пустым";
  if (title.trim().length > MAX_TITLE_LENGTH) {
    return `Поле title не должно быть длиннее ${MAX_TITLE_LENGTH} символов`;
  }
  return null;
}

export function validateCompleted(completed) {
  if (completed === undefined) return null;
  if (typeof completed !== "boolean") {
    return "Поле completed должно быть логическим (true или false)";
  }
  return null;
}

export function validatePriority(priority) {
  if (!PRIORITIES.includes(priority)) {
    return `Поле priority должно быть одним из: ${PRIORITIES.join(", ")}`;
  }
  return null;
}

export function validateDueDate(dueDate) {
  if (dueDate === null) return null;
  if (typeof dueDate !== "string" || !DATE_ONLY.test(dueDate)) {
    return "Поле dueDate должно быть в формате YYYY-MM-DD или null";
  }

  const parsed = new Date(`${dueDate}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== dueDate) {
    return "Поле dueDate содержит несуществующую дату";
  }

  return null;
}

function normalizeDueDate(value) {
  if (value === undefined || value === null || value === "") return null;
  return value;
}

export function normalizeCreateInput(payload) {
  if (!isPlainObject(payload)) {
    throw new TaskError(400, "Ожидается JSON-объект в теле запроса", {
      expected: { title: "string", priority: "low|medium|high?", dueDate: "YYYY-MM-DD?|null" },
    });
  }

  const titleError = validateTitle(payload.title);
  if (titleError) {
    throw new TaskError(400, titleError, {
      expected: { title: "string (непустая, до 200 символов)" },
    });
  }

  const priority = payload.priority === undefined ? DEFAULT_PRIORITY : payload.priority;
  const priorityError = validatePriority(priority);
  if (priorityError) {
    throw new TaskError(400, priorityError, {
      expected: { priority: "low | medium | high" },
    });
  }

  const dueDate = normalizeDueDate(payload.dueDate);
  const dueDateError = validateDueDate(dueDate);
  if (dueDateError) {
    throw new TaskError(400, dueDateError, {
      expected: { dueDate: "YYYY-MM-DD | null" },
    });
  }

  return { title: payload.title.trim(), priority, dueDate };
}

export function normalizeUpdateInput(payload) {
  if (!isPlainObject(payload)) {
    throw new TaskError(400, "Ожидается JSON-объект в теле запроса", {
      expected: {
        title: "string?",
        completed: "boolean?",
        priority: "low|medium|high?",
        dueDate: "YYYY-MM-DD?|null",
      },
    });
  }

  const { title, completed, priority, dueDate } = payload;

  if (
    title === undefined &&
    completed === undefined &&
    priority === undefined &&
    dueDate === undefined
  ) {
    throw new TaskError(
      400,
      "Передайте хотя бы одно поле: title, completed, priority или dueDate",
      {
        expected: {
          title: "string?",
          completed: "boolean?",
          priority: "low|medium|high?",
          dueDate: "YYYY-MM-DD?|null",
        },
      }
    );
  }

  const changes = {};

  if (title !== undefined) {
    const titleError = validateTitle(title);
    if (titleError) throw new TaskError(400, titleError);
    changes.title = title.trim();
  }

  if (completed !== undefined) {
    const completedError = validateCompleted(completed);
    if (completedError) throw new TaskError(400, completedError);
    changes.completed = completed;
  }

  if (priority !== undefined) {
    const priorityError = validatePriority(priority);
    if (priorityError) throw new TaskError(400, priorityError);
    changes.priority = priority;
  }

  if (dueDate !== undefined) {
    const normalizedDueDate = normalizeDueDate(dueDate);
    const dueDateError = validateDueDate(normalizedDueDate);
    if (dueDateError) throw new TaskError(400, dueDateError);
    changes.dueDate = normalizedDueDate;
  }

  return changes;
}

export function parseTaskId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new TaskError(400, "Некорректный id");
  }
  return id;
}

export class TaskStore {
  constructor(seed = []) {
    const now = new Date().toISOString();

    this.tasks = seed.map((task) => ({
      ...task,
      completed: Boolean(task.completed),
      priority: PRIORITIES.includes(task.priority) ? task.priority : DEFAULT_PRIORITY,
      dueDate: task.dueDate ?? null,
      createdAt: task.createdAt ?? now,
      updatedAt: task.updatedAt ?? task.createdAt ?? now,
    }));

    this.nextId =
      this.tasks.reduce((maxId, task) => Math.max(maxId, task.id), 0) + 1;
  }

  list() {
    return this.tasks.map((task) => ({ ...task }));
  }

  get(id) {
    const task = this.tasks.find((item) => item.id === id);
    return task ? { ...task } : null;
  }

  create(payload) {
    const input = normalizeCreateInput(payload);
    const now = new Date().toISOString();

    const task = {
      id: this.nextId++,
      title: input.title,
      completed: false,
      priority: input.priority,
      dueDate: input.dueDate,
      createdAt: now,
      updatedAt: now,
    };

    this.tasks.push(task);
    return { ...task };
  }

  update(id, payload) {
    const task = this.tasks.find((item) => item.id === id);
    if (!task) throw new TaskError(404, "Задача не найдена");

    const changes = normalizeUpdateInput(payload);
    Object.assign(task, changes, { updatedAt: new Date().toISOString() });
    return { ...task };
  }

  remove(id) {
    const index = this.tasks.findIndex((task) => task.id === id);
    if (index === -1) throw new TaskError(404, "Задача не найдена");

    const [removed] = this.tasks.splice(index, 1);
    return { ...removed };
  }
}
