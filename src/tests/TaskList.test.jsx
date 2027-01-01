import { render, screen } from "@testing-library/react";
import { jest } from "@jest/globals";
import TaskList from "../components/TaskList";

const tasks = [
  {
    id: 1,
    title: "Первая задача",
    completed: false,
    priority: "high",
    dueDate: "2027-01-10",
  },
  {
    id: 2,
    title: "Вторая задача",
    completed: true,
    priority: "low",
    dueDate: null,
  },
];

describe("TaskList component", () => {
  test("рендерит все переданные задачи", () => {
    render(
      <TaskList
        tasks={tasks}
        onUpdate={jest.fn()}
        onDelete={jest.fn()}
        emptyMessage="Нет задач"
      />
    );

    expect(screen.getByText("Первая задача")).toBeInTheDocument();
    expect(screen.getByText("Вторая задача")).toBeInTheDocument();
    expect(screen.getAllByRole("checkbox")).toHaveLength(2);
  });

  test("показывает сообщение для пустого списка", () => {
    render(
      <TaskList
        tasks={[]}
        onUpdate={jest.fn()}
        onDelete={jest.fn()}
        emptyMessage="Ничего не найдено"
      />
    );

    expect(screen.getByText("Ничего не найдено")).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });
});
