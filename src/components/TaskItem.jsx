import { useState } from "react";
import {
  PRIORITY_OPTIONS,
  formatDueDate,
  getPriorityLabel,
  isTaskOverdue,
} from "../lib/taskUtils";

export default function TaskItem({ task, onUpdate, onDelete }) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(task.title);
  const [draftPriority, setDraftPriority] = useState(task.priority || "medium");
  const [draftDueDate, setDraftDueDate] = useState(task.dueDate || "");
  const [submitting, setSubmitting] = useState(false);
  const [editError, setEditError] = useState("");

  const priority = task.priority || "medium";
  const overdue = isTaskOverdue(task);

  const startEditing = () => {
    setDraftTitle(task.title);
    setDraftPriority(priority);
    setDraftDueDate(task.dueDate || "");
    setEditError("");
    setIsEditing(true);
  };

  const handleSave = async () => {
    const trimmed = draftTitle.trim();
    if (!trimmed) {
      setEditError("Введите название задачи");
      return;
    }
    if (submitting) return;

    setSubmitting(true);
    setEditError("");

    try {
      await onUpdate(task.id, {
        title: trimmed,
        priority: draftPriority,
        dueDate: draftDueDate || null,
      });
      setIsEditing(false);
    } catch {
      // Ошибка уже показана в App. Остаёмся в режиме редактирования.
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = () => {
    setDraftTitle(task.title);
    setDraftPriority(priority);
    setDraftDueDate(task.dueDate || "");
    setEditError("");
    setIsEditing(false);
  };

  const handleToggleCompleted = async () => {
    if (submitting) return;

    setSubmitting(true);
    try {
      await onUpdate(task.id, { completed: !task.completed });
    } catch {
      // Ошибка показана в App; чекбокс остаётся в прежнем состоянии.
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (submitting) return;

    setSubmitting(true);
    try {
      await onDelete(task.id);
    } catch {
      // Ошибка показана в App; задача остаётся в списке.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <li
      className={`task-item ${task.completed ? "is-completed" : ""} ${
        submitting ? "is-pending" : ""
      }`}
      aria-busy={submitting}
    >
      <label className="task-check">
        <input
          type="checkbox"
          checked={task.completed}
          onChange={handleToggleCompleted}
          disabled={submitting || isEditing}
          aria-label={
            task.completed
              ? `Отметить задачу «${task.title}» как активную`
              : `Отметить задачу «${task.title}» как выполненную`
          }
        />
        <span className="task-check__mark" aria-hidden="true">
          ✓
        </span>
      </label>

      <div className="task-item__content">
        {isEditing ? (
          <div className="task-edit">
            <label className="visually-hidden" htmlFor={`edit-title-${task.id}`}>
              Название задачи
            </label>
            <input
              id={`edit-title-${task.id}`}
              className="task-edit__title"
              type="text"
              value={draftTitle}
              onChange={(event) => {
                setDraftTitle(event.target.value);
                if (editError) setEditError("");
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") handleSave();
                if (event.key === "Escape") handleCancel();
              }}
              disabled={submitting}
              maxLength={200}
              autoFocus
            />

            <div className="task-edit__fields">
              <label>
                <span>Приоритет</span>
                <select
                  value={draftPriority}
                  onChange={(event) => setDraftPriority(event.target.value)}
                  disabled={submitting}
                >
                  {PRIORITY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>Срок</span>
                <input
                  type="date"
                  value={draftDueDate}
                  onChange={(event) => setDraftDueDate(event.target.value)}
                  disabled={submitting}
                />
              </label>
            </div>

            {editError && (
              <p className="form-error" role="alert">
                {editError}
              </p>
            )}
          </div>
        ) : (
          <>
            <span className="task-item__title">{task.title}</span>
            <div className="task-item__meta">
              <span className={`badge badge--${priority}`}>
                {getPriorityLabel(priority)}
              </span>
              {task.dueDate && (
                <span className={`due-date ${overdue ? "is-overdue" : ""}`}>
                  {overdue ? "Просрочено: " : "Срок: "}
                  {formatDueDate(task.dueDate)}
                </span>
              )}
              {task.completed && <span className="badge badge--done">Готово</span>}
            </div>
          </>
        )}
      </div>

      <div className="task-item__actions">
        {isEditing ? (
          <>
            <button
              type="button"
              className="button button--small button--primary"
              onClick={handleSave}
              disabled={submitting}
            >
              {submitting ? "Сохраняем..." : "Сохранить"}
            </button>
            <button
              type="button"
              className="button button--small"
              onClick={handleCancel}
              disabled={submitting}
            >
              Отмена
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="button button--small"
              onClick={startEditing}
              disabled={submitting}
              aria-label={`Изменить задачу «${task.title}»`}
            >
              Изменить
            </button>
            <button
              type="button"
              className="button button--small button--danger"
              onClick={handleDelete}
              disabled={submitting}
              aria-label={`Удалить задачу «${task.title}»`}
            >
              Удалить
            </button>
          </>
        )}
      </div>
    </li>
  );
}
