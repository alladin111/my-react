import {
  filterTasks,
  getTaskStats,
  isTaskOverdue,
  sortTasks,
} from "../lib/taskUtils";

const tasks = [
  {
    id: 1,
    title: "Купить хлеб",
    completed: false,
    priority: "low",
    dueDate: "2027-01-10",
    createdAt: "2027-01-01T10:00:00.000Z",
  },
  {
    id: 2,
    title: "Сдать отчёт",
    completed: false,
    priority: "high",
    dueDate: "2027-01-05",
    createdAt: "2027-01-02T10:00:00.000Z",
  },
  {
    id: 3,
    title: "Позвонить другу",
    completed: true,
    priority: "medium",
    dueDate: "2027-01-03",
    createdAt: "2027-01-03T10:00:00.000Z",
  },
  {
    id: 4,
    title: "Разобрать документы",
    completed: false,
    priority: "medium",
    dueDate: null,
    createdAt: "2026-12-31T10:00:00.000Z",
  },
];

describe("taskUtils", () => {
  test("фильтрует по статусу и поисковой строке", () => {
    expect(filterTasks(tasks, { filter: "all" })).toHaveLength(4);
    expect(filterTasks(tasks, { filter: "active" })).toHaveLength(3);
    expect(filterTasks(tasks, { filter: "completed" })).toHaveLength(1);
    expect(
      filterTasks(tasks, { filter: "all", query: "ОТЧЁТ" }).map((task) => task.id)
    ).toEqual([2]);
  });

  test("умная сортировка ставит активные задачи выше, затем по приоритету", () => {
    const sorted = sortTasks(tasks, "smart");
    expect(sorted.at(-1).id).toBe(3);
    expect(sorted[0].id).toBe(2);
  });

  test("сортировка по сроку ставит задачи без срока в конец", () => {
    const sorted = sortTasks(tasks, "dueDate");
    expect(sorted.at(-1).id).toBe(4);
    expect(sorted[0].id).toBe(3);
  });

  test("считает статистику и просроченные задачи", () => {
    const stats = getTaskStats(tasks, "2027-01-11");
    expect(stats).toEqual({
      total: 4,
      active: 3,
      completed: 1,
      overdue: 2,
      progress: 25,
    });
  });

  test("завершённая задача не считается просроченной", () => {
    expect(isTaskOverdue(tasks[2], "2027-01-06")).toBe(false);
    expect(isTaskOverdue(tasks[1], "2027-01-06")).toBe(true);
  });
});
