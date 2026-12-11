import { useState, useEffect } from "react";

export default function TaskItem({ task, onUpdate, onDelete }) {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [submitting, setSubmitting] = useState(false);

  // Если задача обновилась извне (например, после успешного PUT),
  // синхронизируем локальное поле ввода
  useEffect(() => {
    setTitle(task.title);
  }, [task.title]);

  // Сохранение переименования: закрываем режим только при успехе
  const handleSave = async () => {
    const trimmed = title.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    try {
      await onUpdate(task.id, {
        title: trimmed,
        completed: task.completed,
      });
      setIsEditing(false); // успех — выходим из режима редактирования
    } catch {
      // Ошибка уже показана в App. Остаёмся в режиме редактирования,
      // введённый текст сохранён — можно повторить.
    } finally {
      setSubmitting(false);
    }
  };

  // Отмена редактирования — возвращаем исходный текст
  const handleCancel = () => {
    setTitle(task.title);
    setIsEditing(false);
  };

  // Переключение статуса выполнения
  const handleToggleCompleted = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await onUpdate(task.id, {
        title: task.title,
        completed: !task.completed,
      });
      // Состояние обновится через props (task.completed) после ответа сервера
    } catch {
      // Ошибка показана в App, чекбокс остаётся в прежнем состоянии,
      // т.к. мы не меняли локальный state
    } finally {
      setSubmitting(false);
    }
  };

  // Удаление
  const handleDelete = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await onDelete(task.id);
      // После успешного удаления компонент будет размонтирован родителем
    } catch {
      // Ошибка показана в App; задача остаётся в списке
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <li
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: 8,
        borderBottom: "1px solid #eee",
        opacity: submitting ? 0.6 : 1,
      }}
    >
      <input
        type="checkbox"
        checked={task.completed}
        onChange={handleToggleCompleted}
        disabled={submitting || isEditing}
      />

      {isEditing ? (
        <>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={submitting}
            style={{ flex: 1, padding: 4 }}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSave();
              if (e.key === "Escape") handleCancel();
            }}
            autoFocus
          />
          <button onClick={handleSave} disabled={submitting}>
            {submitting ? "Сохранение..." : "Сохранить"}
          </button>
          <button onClick={handleCancel} disabled={submitting}>
            Отмена
          </button>
        </>
      ) : (
        <>
          <span
            style={{
              flex: 1,
              textDecoration: task.completed ? "line-through" : "none",
              color: task.completed ? "#888" : "inherit",
            }}
          >
            {task.title}
          </span>
          <button onClick={() => setIsEditing(true)} disabled={submitting}>
            Изменить
          </button>
          <button onClick={handleDelete} disabled={submitting}>
            {submitting ? "..." : "Удалить"}
          </button>
        </>
      )}
    </li>
  );
}