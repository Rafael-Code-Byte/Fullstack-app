export default function TaskList({ tasks, onToggle, onDelete }) {
  if (tasks.length === 0) {
    return <p className="task-list__empty">Nenhuma tarefa ainda. Crie a primeira acima.</p>;
  }

  return (
    <ul className="task-list">
      {tasks.map((task) => (
        <li key={task.id} className={`task-item ${task.completed ? "task-item--done" : ""}`}>
          <label className="task-item__check">
            <input
              type="checkbox"
              checked={task.completed}
              onChange={() => onToggle(task)}
            />
            <span>{task.title}</span>
          </label>
          {task.description && <p className="task-item__desc">{task.description}</p>}
          <button
            type="button"
            className="task-item__delete"
            onClick={() => onDelete(task.id)}
            aria-label={`Remover ${task.title}`}
          >
            Remover
          </button>
        </li>
      ))}
    </ul>
  );
}
