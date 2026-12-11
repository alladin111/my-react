import { render, screen, fireEvent } from "@testing-library/react";
import App from "../App";

describe("App component", () => {
  test("добавляет новую задачу и отображает ее в списке", () => {
    render(<App />);
    const input = screen.getByPlaceholderText(/введите задачу/i);
    const button = screen.getByText(/добавить/i);

    fireEvent.change(input, { target: { value: "Проверить тест" } });
    fireEvent.click(button);

    // toBeInTheDocument – проверяет, что элемент присутствует в DOM
    expect(screen.getByText("Проверить тест")).toBeInTheDocument();
    // toBeInTheDocument – проверяет, что счётчик задач отображается
    expect(screen.getByText(/Задачи: 1/i)).toBeInTheDocument();
  });

  test("удаляет задачу при клике", () => {
    render(<App />);
    const input = screen.getByPlaceholderText(/Введите задачу.../i);
    const button = screen.getByText(/добавить/i);

    // Сохраняем текст в переменную, чтобы использовать одинаково при вводе и поиске
    const taskText = "Удалить задачу";

    fireEvent.change(input, { target: { value: taskText } });
    fireEvent.click(button);

    // toBeInTheDocument – проверяет, что задача действительно появилась в списке ДО удаления
    expect(screen.getByText(taskText)).toBeInTheDocument();

    const deleteButton = screen.getByRole("button", { name: /удалить/i });
    fireEvent.click(deleteButton);

    // not.toBeInTheDocument – проверяет, что после удаления задача больше не отображается
    expect(screen.queryByText(taskText)).not.toBeInTheDocument();
  });
});