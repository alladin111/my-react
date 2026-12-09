import { useState } from "react";

export default function TaskItem({ task, onUpdate, onDelete }) {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(task.title);

  const handleSave = () => {
    const trimmed = title.trim();
    if (!trimmed) return;
    onUpdate(task.id, { title: trimmed, completed: task.completed });
    setIsEditing(false);
  };

  return (
    <li
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: 8,
        borderBottom: "1px solid #eee",
      }}
    >
      <input
        type="checkbox"
        checked={task.completed}
        onChange={() =>
          onUpdate(task.id, { title: task.title, completed: !task.completed })
        }
      />

      {isEditing ? (
        <>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ flex: 1, padding: 4 }}
          />
          <button onClick={handleSave}>Сохранить</button>
          <button onClick={() => setIsEditing(false)}>Отмена</button>
        </>
      ) : (
        <>
          <span
            style={{
              flex: 1,
              textDecoration: task.completed ? "line-through" : "none",
            }}
          >
            {task.title}
          </span>
          <button onClick={() => setIsEditing(true)}>Изменить</button>
          <button onClick={() => onDelete(task.id)}>Удалить</button>
        </>
      )}
    </li>
  );
}