import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { jest } from "@jest/globals";
import TaskItem from "../components/TaskItem";

const baseTask = {
  id: 1,
  title: "Подготовить отчёт",
  completed: false,
  priority: "high",
  dueDate: "2027-01-10",
};

function renderItem(overrides = {}) {
  const props = {
    task: baseTask,
    onUpdate: jest.fn().mockResolvedValue(undefined),
    onDelete: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  };

  render(<TaskItem {...props} />);
  return props;
}

describe("TaskItem component", () => {
  test("рендерит название, приоритет и срок", () => {
    renderItem();

    expect(screen.getByText("Подготовить отчёт")).toBeInTheDocument();
    expect(screen.getByText("Высокий")).toBeInTheDocument();
    expect(screen.getByText(/Срок:/)).toBeInTheDocument();
  });

  test("переключает статус выполнения", async () => {
    const props = renderItem();
    const user = userEvent.setup();

    await user.click(screen.getByRole("checkbox"));

    await waitFor(() => {
      expect(props.onUpdate).toHaveBeenCalledWith(1, { completed: true });
    });
  });

  test("удаляет задачу", async () => {
    const props = renderItem();
    const user = userEvent.setup();

    await user.click(
      screen.getByRole("button", { name: /Удалить задачу/ })
    );

    await waitFor(() => {
      expect(props.onDelete).toHaveBeenCalledWith(1);
    });
  });

  test("редактирует название, приоритет и срок", async () => {
    const props = renderItem();
    const user = userEvent.setup();

    await user.click(
      screen.getByRole("button", { name: /Изменить задачу/ })
    );

    const title = screen.getByLabelText("Название задачи");
    await user.clear(title);
    await user.type(title, "Новое название");
    await user.selectOptions(screen.getByLabelText("Приоритет"), "low");
    fireEvent.change(screen.getByLabelText("Срок"), {
      target: { value: "2027-03-01" },
    });

    await user.click(screen.getByRole("button", { name: /Сохранить/ }));

    await waitFor(() => {
      expect(props.onUpdate).toHaveBeenCalledWith(1, {
        title: "Новое название",
        priority: "low",
        dueDate: "2027-03-01",
      });
    });
  });

  test("не сохраняет пустое название", async () => {
    const props = renderItem();
    const user = userEvent.setup();

    await user.click(
      screen.getByRole("button", { name: /Изменить задачу/ })
    );
    await user.clear(screen.getByLabelText("Название задачи"));
    await user.click(screen.getByRole("button", { name: /Сохранить/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Введите название задачи"
    );
    expect(props.onUpdate).not.toHaveBeenCalled();
  });

  test("показывает просроченный срок", () => {
    renderItem({
      task: { ...baseTask, dueDate: "2020-01-01" },
    });

    expect(screen.getByText(/Просрочено:/)).toBeInTheDocument();
  });
});
