export default function TaskItem({ task, onToggleTask, onDelete }) {
  return (
    <li className={task.done ? 'done' : ''}>
      <input
        type="checkbox"
        aria-label={`Toggle ${task.title}`}
        checked={task.done}
        onChange={() => onToggleTask?.(task.id)}
      />
      <span>{task.title}</span>
      <button aria-label={`Delete ${task.title}`} onClick={() => onDelete(task.id)}>✕</button>
    </li>
  );
}
