import { render, screen } from "@testing-library/react";
import { jest } from "@jest/globals";  // ← добавлен импорт
import TaskList from "../components/TaskList";

describe("TaskList component", () => {
  test("рендерит все задачи", () => {
    const tasks = [
      { id: 1, title: "first", completed: false },
      { id: 2, title: "second", completed: true },
    ];

    render(
      <TaskList tasks={tasks} onUpdate={jest.fn()} onDelete={jest.fn()} />
    );

    expect(screen.getByText("first")).toBeInTheDocument();
    expect(screen.getByText("second")).toBeInTheDocument();
  });

  test("показывает заглушку при пустом списке", () => {
    render(<TaskList tasks={[]} onUpdate={jest.fn()} onDelete={jest.fn()} />);
    expect(screen.getByText(/задач пока нет/i)).toBeInTheDocument();
  });
});