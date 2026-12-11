import { useState } from "react";

export default function TaskInput({ onAdd }) {
  const [title, setTitle] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    try {
      await onAdd(trimmed);   // ждём подтверждения сервера
      setTitle("");           // очищаем только при успехе
    } catch {
      // ошибка уже показана в App, текст сохраняем
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", gap: 8 }}>
      <input
        type="text"
        placeholder="Новая задача..."
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        disabled={submitting}
        style={{ flex: 1, padding: 8 }}
      />
      <button type="submit" disabled={submitting} style={{ padding: "8px 16px" }}>
        {submitting ? "Отправка..." : "Добавить"}
      </button>
    </form>
  );
}