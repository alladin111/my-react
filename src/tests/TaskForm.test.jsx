import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { jest } from "@jest/globals";
import TaskForm from "../components/TaskForm";

describe("TaskForm component", () => {
  test("отображает поля формы и кнопку добавления", () => {
    render(<TaskForm onAdd={jest.fn()} />);

    expect(screen.getByPlaceholderText(/новая задача/i)).toBeInTheDocument();
    expect(screen.getByLabelText("Приоритет")).toBeInTheDocument();
    expect(screen.getByLabelText("Срок")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /добавить задачу/i })
    ).toBeInTheDocument();
  });

  test("передаёт в onAdd данные задачи и очищает форму", async () => {
    const onAdd = jest.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<TaskForm onAdd={onAdd} />);

    const title = screen.getByPlaceholderText(/новая задача/i);
    const priority = screen.getByLabelText("Приоритет");
    const dueDate = screen.getByLabelText("Срок");

    await user.type(title, "  Подготовить отчёт  ");
    await user.selectOptions(priority, "high");
    fireEvent.change(dueDate, { target: { value: "2027-02-10" } });
    await user.click(
      screen.getByRole("button", { name: /добавить задачу/i })
    );

    await waitFor(() => {
      expect(onAdd).toHaveBeenCalledWith({
        title: "Подготовить отчёт",
        priority: "high",
        dueDate: "2027-02-10",
      });
    });

    expect(title).toHaveValue("");
    expect(priority).toHaveValue("medium");
    expect(dueDate).toHaveValue("");
  });

  test("не отправляет пустую задачу и показывает ошибку", async () => {
    const onAdd = jest.fn();
    const user = userEvent.setup();
    render(<TaskForm onAdd={onAdd} />);

    await user.click(
      screen.getByRole("button", { name: /добавить задачу/i })
    );

    expect(onAdd).not.toHaveBeenCalled();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Введите название задачи"
    );
  });

  test("сохраняет введённый текст, если сервер вернул ошибку", async () => {
    const onAdd = jest.fn().mockRejectedValue(new Error("network"));
    const user = userEvent.setup();
    render(<TaskForm onAdd={onAdd} />);

    const title = screen.getByPlaceholderText(/новая задача/i);
    await user.type(title, "Задача, которую нельзя потерять");
    await user.click(
      screen.getByRole("button", { name: /добавить задачу/i })
    );

    await waitFor(() => {
      expect(onAdd).toHaveBeenCalledTimes(1);
    });
    expect(title).toHaveValue("Задача, которую нельзя потерять");
  });
});
