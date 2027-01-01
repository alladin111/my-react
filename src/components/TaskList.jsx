import TaskItem from "./TaskItem";

export default function TaskList({ tasks, onUpdate, onDelete, emptyMessage }) {
  if (!tasks.length) {
    return (
      <div className="empty-state" role="status">
        <span className="empty-state__icon" aria-hidden="true">
          ✓
        </span>
        <p>{emptyMessage || "Задач пока нет"}</p>
      </div>
    );
  }

  return (
    <ul className="task-list">
      {tasks.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          onUpdate={onUpdate}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}
