import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { jest } from "@jest/globals";

jest.unstable_mockModule("../api", () => ({
  fetchTasks: jest.fn(),
  createTask: jest.fn(),
  updateTask: jest.fn(),
  deleteTask: jest.fn(),
}));

const { default: App } = await import("../App");
const { fetchTasks, createTask, updateTask, deleteTask } = await import("../api");

const initialTasks = [
  {
    id: 1,
    title: "Купить хлеб",
    completed: false,
    priority: "high",
    dueDate: null,
    createdAt: "2027-01-01T10:00:00.000Z",
  },
  {
    id: 2,
    title: "Позвонить маме",
    completed: true,
    priority: "low",
    dueDate: null,
    createdAt: "2027-01-01T09:00:00.000Z",
  },
];

describe("App component", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    fetchTasks.mockResolvedValue(initialTasks);
  });

  test("загружает задачи и показывает статистику", async () => {
    render(<App />);

    expect(await screen.findByText("Купить хлеб")).toBeInTheDocument();
    expect(fetchTasks).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("group", { name: "Всего задач: 2" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: "Завершённых задач: 1" })
    ).toBeInTheDocument();
  });

  test("добавляет задачу через форму", async () => {
    createTask.mockResolvedValue({
      id: 3,
      title: "Новая задача",
      completed: false,
      priority: "medium",
      dueDate: null,
      createdAt: "2027-01-01T11:00:00.000Z",
    });

    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Купить хлеб");

    await user.type(
      screen.getByPlaceholderText(/новая задача/i),
      "Новая задача"
    );
    await user.click(
      screen.getByRole("button", { name: /добавить задачу/i })
    );

    expect(createTask).toHaveBeenCalledWith({
      title: "Новая задача",
      priority: "medium",
      dueDate: null,
    });
    expect(await screen.findByText("Новая задача")).toBeInTheDocument();
  });

  test("фильтрует задачи по статусу", async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Купить хлеб");

    await user.click(screen.getByRole("button", { name: /Активные/ }));
    expect(screen.getByText("Купить хлеб")).toBeInTheDocument();
    expect(screen.queryByText("Позвонить маме")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Завершённые/ }));
    expect(screen.queryByText("Купить хлеб")).not.toBeInTheDocument();
    expect(screen.getByText("Позвонить маме")).toBeInTheDocument();
  });

  test("ищет задачи по названию", async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Купить хлеб");

    await user.type(screen.getByLabelText("Поиск по задачам"), "хлеб");

    expect(screen.getByText("Купить хлеб")).toBeInTheDocument();
    expect(screen.queryByText("Позвонить маме")).not.toBeInTheDocument();
  });

  test("отмечает задачу выполненной", async () => {
    updateTask.mockResolvedValue({ ...initialTasks[0], completed: true });

    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Купить хлеб");

    await user.click(
      screen.getByRole("checkbox", {
        name: /Отметить задачу «Купить хлеб» как выполненную/i,
      })
    );

    await waitFor(() => {
      expect(updateTask).toHaveBeenCalledWith(1, { completed: true });
    });
  });

  test("удаляет задачу", async () => {
    deleteTask.mockResolvedValue({ message: "Удалено" });

    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Купить хлеб");

    await user.click(
      screen.getByRole("button", {
        name: /Удалить задачу «Купить хлеб»/i,
      })
    );

    await waitFor(() => {
      expect(deleteTask).toHaveBeenCalledWith(1);
    });
    expect(screen.queryByText("Купить хлеб")).not.toBeInTheDocument();
  });

  test("показывает ошибку загрузки и позволяет повторить запрос", async () => {
    fetchTasks.mockRejectedValueOnce(new Error("Сеть недоступна"));

    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText("Сеть недоступна")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Повторить/i }));

    expect(await screen.findByText("Купить хлеб")).toBeInTheDocument();
    expect(fetchTasks).toHaveBeenCalledTimes(2);
  });
});
