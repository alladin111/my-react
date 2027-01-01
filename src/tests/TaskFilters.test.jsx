import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { jest } from "@jest/globals";
import TaskFilters from "../components/TaskFilters";

function renderFilters(overrides = {}) {
  const props = {
    filter: "all",
    onFilterChange: jest.fn(),
    counts: { all: 5, active: 3, completed: 2 },
    query: "",
    onQueryChange: jest.fn(),
    sort: "smart",
    onSortChange: jest.fn(),
    ...overrides,
  };

  render(<TaskFilters {...props} />);
  return props;
}

describe("TaskFilters component", () => {
  test("показывает фильтры и счётчики задач", () => {
    renderFilters();

    const allButton = screen.getByRole("button", { name: /Все/ });
    expect(allButton).toHaveAttribute("aria-pressed", "true");
    expect(allButton).toHaveTextContent("5");
    expect(screen.getByRole("button", { name: /Активные/ })).toHaveTextContent(
      "3"
    );
    expect(
      screen.getByRole("button", { name: /Завершённые/ })
    ).toHaveTextContent("2");
  });

  test("передаёт выбранный фильтр", async () => {
    const props = renderFilters();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /Активные/ }));

    expect(props.onFilterChange).toHaveBeenCalledWith("active");
  });

  test("передаёт строку поиска и умеет её очистить", async () => {
    const props = renderFilters({ query: "отчёт" });
    const user = userEvent.setup();

    const search = screen.getByLabelText("Поиск по задачам");
    expect(search).toHaveValue("отчёт");

    fireEvent.change(search, { target: { value: "отчёт завтра" } });
    expect(props.onQueryChange).toHaveBeenLastCalledWith("отчёт завтра");

    await user.click(screen.getByRole("button", { name: /Очистить поиск/i }));
    expect(props.onQueryChange).toHaveBeenLastCalledWith("");
  });

  test("передаёт выбранную сортировку", async () => {
    const props = renderFilters();
    const user = userEvent.setup();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Сортировка задач" }),
      "dueDate"
    );

    expect(props.onSortChange).toHaveBeenCalledWith("dueDate");
  });
});
