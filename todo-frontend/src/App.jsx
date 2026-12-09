import { useEffect, useState, useCallback } from "react";
import TaskInput from "./components/TaskInput";
import TaskList from "./components/TaskList";
import {
  fetchTasks,
  createTask,
  updateTask,
  deleteTask,
} from "./api";

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Загрузка задач при монтировании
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
    return () => {
      cancelled = true;
    };
  }, []);

  // Добавление
  const handleAddTask = useCallback(async (title) => {
    try {
      const newTask = await createTask(title);
      setTasks((prev) => [...prev, newTask]);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  // Удаление
  const handleDeleteTask = useCallback(async (id) => {
    try {
      await deleteTask(id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
    } catch (e) {
      setError(e.message);
    }
  }, []);

  // Обновление
  const handleUpdateTask = useCallback(async (id, data) => {
    try {
      const updated = await updateTask(id, data);
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch (e) {
      setError(e.message);
    }
  }, []);

  if (loading) return <p>Загрузка...</p>;
  if (error) return <p style={{ color: "red" }}>Ошибка: {error}</p>;

  return (
    <div style={{ maxWidth: 600, margin: "40px auto", fontFamily: "sans-serif" }}>
      <h1>TodoList</h1>
      <TaskInput onAdd={handleAddTask} />
      <TaskList
        tasks={tasks}
        onUpdate={handleUpdateTask}
        onDelete={handleDeleteTask}
      />
    </div>
  );
}