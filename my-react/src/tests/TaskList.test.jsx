import { render, screen } from "@testing-library/react";
import TaskList from "../TaskList";

describe("Tasklist component", () => {
  test("рендерит список задач", () => {
    const tasks = [
      { id: 1, text: "first" },
      { id: 2, text: "second" },
    ];

    render(<TaskList tasks={tasks} onDeleteTask={() => {}} />);
    // toBeInTheDocument – проверяет, что первая задача отображается в списке
    expect(screen.getByText("first")).toBeInTheDocument();
    // toBeInTheDocument – проверяет, что вторая задача отображается в списке
    expect(screen.getByText("second")).toBeInTheDocument();
  });
});