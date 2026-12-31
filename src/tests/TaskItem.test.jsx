import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { jest } from "@jest/globals";  // ← добавлен импорт
import TaskItem from "../components/TaskItem";

const baseTask = { id: 1, title: "Выучить Jest", completed: false };

describe("TaskItem component", () => {
  test("рендерит текст задачи", () => {
    render(
      <TaskItem task={baseTask} onUpdate={jest.fn()} onDelete={jest.fn()} />
    );
    expect(screen.getByText("Выучить Jest")).toBeInTheDocument();
  });

  test("вызывает onDelete с id при клике на «Удалить»", async () => {
    const user = userEvent.setup();
    const onDelete = jest.fn();
    render(
      <TaskItem task={baseTask} onUpdate={jest.fn()} onDelete={onDelete} />
    );

    await user.click(screen.getByRole("button", { name: /удалить/i }));
    expect(onDelete).toHaveBeenCalledWith(1);
  });

  test("переключение чекбокса вызывает onUpdate с completed: true", async () => {
    const user = userEvent.setup();
    const onUpdate = jest.fn().mockResolvedValue(undefined);
    render(
      <TaskItem task={baseTask} onUpdate={onUpdate} onDelete={jest.fn()} />
    );

    await user.click(screen.getByRole("checkbox"));
    expect(onUpdate).toHaveBeenCalledWith(1, {
      title: "Выучить Jest",
      completed: true,
    });
  });

  test("редактирование и сохранение вызывают onUpdate с новым title", async () => {
    const user = userEvent.setup();
    const onUpdate = jest.fn().mockResolvedValue(undefined);
    render(
      <TaskItem task={baseTask} onUpdate={onUpdate} onDelete={jest.fn()} />
    );

    await user.click(screen.getByRole("button", { name: /изменить/i }));
    const input = screen.getByDisplayValue("Выучить Jest");
    await user.clear(input);
    await user.type(input, "Обновлённая задача");
    await user.click(screen.getByRole("button", { name: /сохранить/i }));

    expect(onUpdate).toHaveBeenCalledWith(1, {
      title: "Обновлённая задача",
      completed: false,
    });
  });
});