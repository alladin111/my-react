import { render, screen } from "@testing-library/react";
import StatsPanel from "../components/StatsPanel";

describe("StatsPanel component", () => {
  const stats = {
    total: 5,
    active: 2,
    completed: 3,
    overdue: 1,
    progress: 60,
  };

  test("показывает статистику и прогресс", () => {
    render(<StatsPanel stats={stats} />);

    expect(
      screen.getByRole("group", { name: "Всего задач: 5" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: "Активных задач: 2" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: "Завершённых задач: 3" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: "Просроченных задач: 1" })
    ).toBeInTheDocument();
  });

  test("передаёт процент выполнения в progressbar", () => {
    render(<StatsPanel stats={stats} />);

    const progressbar = screen.getByRole("progressbar", {
      name: "Выполнено задач",
    });
    expect(progressbar).toHaveAttribute("aria-valuenow", "60");
  });
});
