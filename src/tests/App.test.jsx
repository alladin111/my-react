import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { jest } from "@jest/globals";

// 1. Регистрируем мок ДО импорта App
jest.unstable_mockModule("../api", () => ({
  fetchTasks: jest.fn(),
  createTask: jest.fn(),
  updateTask: jest.fn(),
  deleteTask: jest.fn(),
}));

// 2. Динамически импортируем App и мокнутый api
const { default: App } = await import("../App");
const { fetchTasks, createTask, deleteTask } = await import("../api");

describe("App component", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    fetchTasks.mockResolvedValue([
      { id: 1, title: "Задача 1", completed: false },
    ]);
  });

  test("загружает задачи при монтировании", async () => {
    render(<App />);

    expect(await screen.findByText("Задача 1")).toBeInTheDocument();
    expect(fetchTasks).toHaveBeenCalledTimes(1);
  });

  test("добавляет задачу", async () => {
    createTask.mockResolvedValue({ id: 2, title: "Новая", completed: false });

    const user = userEvent.setup();
    render(<App />);

    // дождаться загрузки исходного списка
    await screen.findByText("Задача 1");

    await user.type(screen.getByPlaceholderText(/новая задача/i), "Новая");
    await user.click(screen.getByRole("button", { name: /добавить/i }));

    expect(createTask).toHaveBeenCalledWith("Новая");
    expect(await screen.findByText("Новая")).toBeInTheDocument();
  });

  test("показывает сводку по задачам", async () => {
    fetchTasks.mockResolvedValue([
      { id: 1, title: "Задача 1", completed: false },
      { id: 2, title: "Задача 2", completed: true },
    ]);

    render(<App />);

    expect(
      await screen.findByText(
        /Всего задач: 2 · выполнено: 1 · осталось: 1/i
      )
    ).toBeInTheDocument();
  });

  test("удаляет задачу", async () => {
    deleteTask.mockResolvedValue({ message: "ok" });

    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Задача 1");

    await user.click(screen.getByRole("button", { name: /удалить/i }));

    expect(deleteTask).toHaveBeenCalledWith(1);
    expect(screen.queryByText("Задача 1")).not.toBeInTheDocument();
  });
});