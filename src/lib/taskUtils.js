export const FILTER_OPTIONS = [
  { value: "all", label: "Все" },
  { value: "active", label: "Активные" },
  { value: "completed", label: "Завершённые" },
];

export const PRIORITY_OPTIONS = [
  { value: "low", label: "Низкий" },
  { value: "medium", label: "Средний" },
  { value: "high", label: "Высокий" },
];

export const PRIORITY_LABELS = Object.fromEntries(
  PRIORITY_OPTIONS.map((option) => [option.value, option.label])
);

export const SORT_OPTIONS = [
  { value: "smart", label: "Умная сортировка" },
  { value: "priority", label: "По приоритету" },
  { value: "dueDate", label: "По сроку" },
  { value: "newest", label: "Сначала новые" },
];

const PRIORITY_RANK = { low: 1, medium: 2, high: 3 };

export function getTodayDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatTodayLabel(date = new Date()) {
  const label = new Intl.DateTimeFormat("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function formatDueDate(dueDate) {
  if (!dueDate) return "";

  const parsed = new Date(`${dueDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dueDate;

  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "short",
  }).format(parsed);
}

export function getPriorityLabel(priority) {
  return PRIORITY_LABELS[priority] || PRIORITY_LABELS.medium;
}

export function isTaskOverdue(task, today = getTodayDateString()) {
  return Boolean(task?.dueDate && !task.completed && task.dueDate < today);
}

export function filterTasks(tasks, { filter = "all", query = "" } = {}) {
  const normalizedQuery = query.trim().toLowerCase();

  return tasks.filter((task) => {
    if (filter === "active" && task.completed) return false;
    if (filter === "completed" && !task.completed) return false;
    if (!normalizedQuery) return true;
    return String(task.title || "").toLowerCase().includes(normalizedQuery);
  });
}

function compareByDueDate(left, right) {
  if (!left.dueDate && !right.dueDate) return 0;
  if (!left.dueDate) return 1;
  if (!right.dueDate) return -1;
  return left.dueDate.localeCompare(right.dueDate);
}

function compareByPriority(left, right) {
  const leftRank = PRIORITY_RANK[left.priority] || PRIORITY_RANK.medium;
  const rightRank = PRIORITY_RANK[right.priority] || PRIORITY_RANK.medium;
  return rightRank - leftRank;
}

function compareByCreatedAt(left, right) {
  const leftTime = Date.parse(left.createdAt || "") || 0;
  const rightTime = Date.parse(right.createdAt || "") || 0;
  return rightTime - leftTime;
}

export function sortTasks(tasks, sort = "smart") {
  const sorted = [...tasks];

  sorted.sort((left, right) => {
    if (sort === "newest") {
      return compareByCreatedAt(left, right) || right.id - left.id;
    }

    if (sort === "dueDate") {
      return (
        compareByDueDate(left, right) ||
        compareByPriority(left, right) ||
        right.id - left.id
      );
    }

    if (sort === "priority") {
      return (
        compareByPriority(left, right) ||
        compareByDueDate(left, right) ||
        right.id - left.id
      );
    }

    // Умная сортировка: активные выше завершённых, затем приоритет и срок.
    return (
      Number(left.completed) - Number(right.completed) ||
      compareByPriority(left, right) ||
      compareByDueDate(left, right) ||
      right.id - left.id
    );
  });

  return sorted;
}

export function getTaskStats(tasks, today = getTodayDateString()) {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const active = total - completed;
  const overdue = tasks.filter((task) => isTaskOverdue(task, today)).length;

  return {
    total,
    completed,
    active,
    overdue,
    progress: total ? Math.round((completed / total) * 100) : 0,
  };
}
