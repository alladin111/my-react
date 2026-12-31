import { useEffect, useState, useCallback } from "react";
import TaskInput from "./components/TaskInput";
import TaskList from "./components/TaskList";
import { fetchTasks, createTask, updateTask, deleteTask } from "./api";

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);        // текст ошибки (баннер)
  const [retryAction, setRetryAction] = useState(null); // последнее неудачное действие

  // Загрузка при монтировании
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchTasks();
        if (!cancelled) setTasks(data);
      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Универсальный помощник: выполняет действие, при ошибке сохраняет retry
  const runAction = useCallback(async (action, onSuccess) => {
    setError(null);
    setRetryAction(null);
    try {
      await action();
      if (onSuccess) onSuccess();
    } catch (e) {
      setError(e.message);
      // сохраняем действие, чтобы пользователь мог повторить его без ссылки
      // на сам runAction внутри его же useCallback
      setRetryAction({ action, onSuccess });
      throw e; // пробрасываем, чтобы TaskInput не очистил поле
    }
  }, []);

  // Добавление: TaskInput ждёт промис, чтобы очистить поле только при успехе
  const handleAddTask = useCallback(async (title) => {
    await runAction(
      async () => {
        const newTask = await createTask(title);
        setTasks((prev) => [...prev, newTask]);
      }
    );
  }, [runAction]);

  const handleDeleteTask = useCallback(async (id) => {
    await runAction(async () => {
      await deleteTask(id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
    }).catch(() => {});
  }, [runAction]);

  const handleUpdateTask = useCallback(async (id, data) => {
    await runAction(async () => {
      const updated = await updateTask(id, data);
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
    }).catch(() => {});
  }, [runAction]);

  if (loading) return <p>Загрузка...</p>;

  const completedCount = tasks.filter((task) => task.completed).length;

  return (
    <div style={{ maxWidth: 600, margin: "40px auto", fontFamily: "sans-serif" }}>
      <h1>TodoList</h1>

      <p
        aria-live="polite"
        style={{ color: "#555", marginTop: -8, marginBottom: 16 }}
      >
        Всего задач: {tasks.length} · выполнено: {completedCount} · осталось:{" "}
        {tasks.length - completedCount}
      </p>

      {/* Баннер ошибки — не заменяет список */}
      {error && (
        <div
          style={{
            background: "#fdecea",
            border: "1px solid #f5c6cb",
            color: "#721c24",
            padding: 8,
            borderRadius: 4,
            marginBottom: 12,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span>Ошибка: {error}</span>
          <span style={{ display: "flex", gap: 8 }}>
            {retryAction && (
              <button
                onClick={() =>
                  runAction(retryAction.action, retryAction.onSuccess).catch(() => {})
                }
              >
                Повторить
              </button>
            )}
            <button onClick={() => { setError(null); setRetryAction(null); }}>
              Закрыть
            </button>
          </span>
        </div>
      )}

      <TaskInput onAdd={handleAddTask} />

      <TaskList
        tasks={tasks}
        onUpdate={handleUpdateTask}
        onDelete={handleDeleteTask}
      />
    </div>
  );
}