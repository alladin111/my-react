import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { jest } from "@jest/globals";  // ← добавлен импорт
import TaskInput from "../components/TaskInput";

describe("TaskInput component", () => {
  test("отображает поле ввода и кнопку", () => {
    render(<TaskInput onAdd={jest.fn()} />);

    expect(screen.getByPlaceholderText(/новая задача/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /добавить/i })).toBeInTheDocument();
  });

  test("вызывает onAdd с обрезанным текстом и очищает поле", async () => {
    const user = userEvent.setup();
    const onAdd = jest.fn().mockResolvedValue(undefined);
    render(<TaskInput onAdd={onAdd} />);

    const input = screen.getByPlaceholderText(/новая задача/i);
    await user.type(input, "  Купить хлеб  ");
    await user.click(screen.getByRole("button", { name: /добавить/i }));

    expect(onAdd).toHaveBeenCalledWith("Купить хлеб");
    expect(input).toHaveValue("");
  });

  test("не вызывает onAdd при пустом вводе", async () => {
    const user = userEvent.setup();
    const onAdd = jest.fn();
    render(<TaskInput onAdd={onAdd} />);

    await user.type(screen.getByPlaceholderText(/новая задача/i), "   ");
    await user.click(screen.getByRole("button", { name: /добавить/i }));

    expect(onAdd).not.toHaveBeenCalled();
  });

  test("сохраняет введённый текст, если onAdd завершился ошибкой", async () => {
    const user = userEvent.setup();
    const onAdd = jest.fn().mockRejectedValue(new Error("network"));
    render(<TaskInput onAdd={onAdd} />);

    const input = screen.getByPlaceholderText(/новая задача/i);
    await user.type(input, "задача");
    await user.click(screen.getByRole("button", { name: /добавить/i }));

    expect(input).toHaveValue("задача");
  });
});