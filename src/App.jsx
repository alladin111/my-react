import { useCallback, useEffect, useMemo, useState } from "react";
import StatsPanel from "./components/StatsPanel";
import TaskFilters from "./components/TaskFilters";
import TaskForm from "./components/TaskForm";
import TaskList from "./components/TaskList";
import { createTask, deleteTask, fetchTasks, updateTask } from "./api";
import {
  filterTasks,
  formatTodayLabel,
  getTaskStats,
  sortTasks,
} from "./lib/taskUtils";

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryAction, setRetryAction] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("smart");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const data = await fetchTasks();
        if (!cancelled) setTasks(Array.isArray(data) ? data : []);
      } catch (error) {
        if (!cancelled) setError(error.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const runAction = useCallback(
    async (action, { retryable = true } = {}) => {
      setError(null);
      setRetryAction(null);

      try {
        await action();
      } catch (error) {
        setError(error.message);
        if (retryable) setRetryAction({ action });
        throw error;
      }
    },
    []
  );

  const handleAddTask = useCallback(
    async (task) => {
      await runAction(
        async () => {
          const created = await createTask(task);
          setTasks((previous) => [...previous, created]);
        },
        { retryable: false }
      );
    },
    [runAction]
  );

  const handleUpdateTask = useCallback(
    async (id, changes) => {
      await runAction(async () => {
        const updated = await updateTask(id, changes);
        setTasks((previous) =>
          previous.map((task) => (task.id === id ? updated : task))
        );
      }).catch(() => {});
    },
    [runAction]
  );

  const handleDeleteTask = useCallback(
    async (id) => {
      await runAction(async () => {
        await deleteTask(id);
        setTasks((previous) => previous.filter((task) => task.id !== id));
      }).catch(() => {});
    },
    [runAction]
  );

  const handleRetry = useCallback(() => {
    if (retryAction) {
      runAction(retryAction.action).catch(() => {});
      return;
    }

    setError(null);
    setRetryAction(null);
    setLoading(true);
    setReloadKey((key) => key + 1);
  }, [retryAction, runAction]);

  const counts = useMemo(
    () => ({
      all: tasks.length,
      active: tasks.filter((task) => !task.completed).length,
      completed: tasks.filter((task) => task.completed).length,
    }),
    [tasks]
  );

  const stats = useMemo(() => getTaskStats(tasks), [tasks]);
  const visibleTasks = useMemo(
    () => sortTasks(filterTasks(tasks, { filter, query }), sort),
    [tasks, filter, query, sort]
  );

  let emptyMessage = "Список пуст — добавьте первую задачу";
  if (tasks.length > 0 && visibleTasks.length === 0) {
    if (query.trim()) {
      emptyMessage = "По вашему запросу ничего не найдено";
    } else if (filter === "active") {
      emptyMessage = "Активных задач нет";
    } else if (filter === "completed") {
      emptyMessage = "Завершённых задач пока нет";
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <span className="brand__mark" aria-hidden="true">
            ✓
          </span>
          <div>
            <p className="eyebrow">Smart TodoList</p>
            <h1>Умный список задач</h1>
            <p className="app-header__subtitle">
              Расставляйте приоритеты, следите за сроками и держите фокус на
              важном.
            </p>
          </div>
        </div>

        <div className="today-card">
          <span>Сегодня</span>
          <strong>{formatTodayLabel()}</strong>
        </div>
      </header>

      <main className="app-main">
        <StatsPanel stats={stats} />

        {error && (
          <div className="error-banner" role="alert">
            <div>
              <strong>Что-то пошло не так</strong>
              <p>{error}</p>
            </div>
            <div className="error-banner__actions">
              <button
                type="button"
                className="button button--small button--primary"
                onClick={handleRetry}
              >
                Повторить
              </button>
              <button
                type="button"
                className="button button--small"
                onClick={() => {
                  setError(null);
                  setRetryAction(null);
                }}
              >
                Закрыть
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="loading-state" role="status">
            <span className="spinner" aria-hidden="true" />
            <span>Загружаем задачи...</span>
          </div>
        ) : (
          <>
            <TaskForm onAdd={handleAddTask} />

            <section className="tasks-section" aria-labelledby="tasks-heading">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Список</p>
                  <h2 id="tasks-heading">Задачи</h2>
                </div>
                <span className="section-count" aria-live="polite">
                  Показано {visibleTasks.length} из {tasks.length}
                </span>
              </div>

              <TaskFilters
                filter={filter}
                onFilterChange={setFilter}
                counts={counts}
                query={query}
                onQueryChange={setQuery}
                sort={sort}
                onSortChange={setSort}
              />

              <TaskList
                tasks={visibleTasks}
                onUpdate={handleUpdateTask}
                onDelete={handleDeleteTask}
                emptyMessage={emptyMessage}
              />
            </section>
          </>
        )}
      </main>

      <footer className="app-footer">
        <span>Smart TodoList</span>
        <span>React · Vite · Express · Vercel</span>
      </footer>
    </div>
  );
}
