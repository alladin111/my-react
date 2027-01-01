import { useState } from "react";
import { PRIORITY_OPTIONS, getTodayDateString } from "../lib/taskUtils";

export default function TaskForm({ onAdd }) {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("medium");
  const [dueDate, setDueDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = title.trim();

    if (!trimmed) {
      setValidationError("Введите название задачи");
      return;
    }

    if (submitting) return;

    setValidationError("");
    setSubmitting(true);

    try {
      await onAdd({
        title: trimmed,
        priority,
        dueDate: dueDate || null,
      });
      setTitle("");
      setPriority("medium");
      setDueDate("");
    } catch {
      // Ошибка уже показана в App. Поле сохраняет текст для повтора.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      className="task-form panel"
      onSubmit={handleSubmit}
      noValidate
      aria-label="Форма добавления задачи"
    >
      <div className="task-form__title">
        <label htmlFor="task-title">Что нужно сделать?</label>
        <input
          id="task-title"
          type="text"
          placeholder="Новая задача..."
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            if (validationError) setValidationError("");
          }}
          disabled={submitting}
          maxLength={200}
          autoComplete="off"
          aria-invalid={Boolean(validationError)}
          aria-describedby={validationError ? "task-title-error" : undefined}
        />
      </div>

      <div className="task-form__field">
        <label htmlFor="task-priority">Приоритет</label>
        <select
          id="task-priority"
          value={priority}
          onChange={(event) => setPriority(event.target.value)}
          disabled={submitting}
        >
          {PRIORITY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="task-form__field">
        <label htmlFor="task-due">Срок</label>
        <input
          id="task-due"
          type="date"
          value={dueDate}
          min={getTodayDateString()}
          onChange={(event) => setDueDate(event.target.value)}
          disabled={submitting}
        />
      </div>

      <button
        className="button button--primary task-form__submit"
        type="submit"
        disabled={submitting}
      >
        {submitting ? "Добавляем..." : "+ Добавить задачу"}
      </button>

      {validationError && (
        <p id="task-title-error" className="form-error" role="alert">
          {validationError}
        </p>
      )}
    </form>
  );
}
