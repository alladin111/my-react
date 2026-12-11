import { fireEvent, render, screen } from "@testing-library/react";
import TaskInput from "../TaskInput";

describe("TaskInput component", () => {
  test("Отображение инпут и кнопки", () => {
    render(
      <TaskInput inputValue="" setInputValue={() => {}} onAddTask={() => {}} />
    );
    // toBeInTheDocument – проверяет, что поле ввода присутствует в DOM
    expect(screen.getByPlaceholderText(/введите задачу/i)).toBeInTheDocument();
    // toBeInTheDocument – проверяет, что кнопка «Добавить» присутствует в DOM
    expect(screen.getByText("Добавить")).toBeInTheDocument();
  });

  test("изменяет значение при вводе текста", () => {
    const setInputValue = jest.fn();
    render(
      <TaskInput
        inputValue=""
        setInputValue={setInputValue}
        onAddTask={() => {}}
      />
    );
    fireEvent.change(screen.getByPlaceholderText(/введите задачу/i), {
      target: { value: "Купить хлеб" },
    });
    // toHaveBeenCalledWith – проверяет, что setInputValue вызван с введённым текстом
    expect(setInputValue).toHaveBeenCalledWith("Купить хлеб");
  });

  test("вызывается onAddTask при клике на кнопку", () => {
    const onAddTask = jest.fn();
    render(
      <TaskInput
        inputValue="Задача"
        setInputValue={() => {}}
        onAddTask={onAddTask}
      />
    );
    fireEvent.click(screen.getByText("Добавить"));
    // toHaveBeenCalledTimes – проверяет, что onAddTask вызван ровно один раз
    expect(onAddTask).toHaveBeenCalledTimes(1);
  });
});