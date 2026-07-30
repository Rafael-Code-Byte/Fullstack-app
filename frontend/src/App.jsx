import { useCallback, useEffect, useState } from "react";
import { tasksApi } from "./api/tasks";
import TaskForm from "./components/TaskForm";
import TaskList from "./components/TaskList";

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadTasks = useCallback(async () => {
    try {
      setError(null);
      const data = await tasksApi.list();
      setTasks(data.results || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleCreate = async (payload) => {
    await tasksApi.create(payload);
    await loadTasks();
  };

  const handleToggle = async (task) => {
    await tasksApi.update(task.id, { completed: !task.completed });
    await loadTasks();
  };

  const handleDelete = async (id) => {
    await tasksApi.remove(id);
    await loadTasks();
  };

  return (
    <div className="app">
      <header className="app__header">
        <h1>Gerenciador de Tarefas</h1>
        <p>Django REST API + React + PostgreSQL</p>
      </header>

      <main className="app__main">
        <TaskForm onSubmit={handleCreate} />

        {loading && <p className="app__status">Carregando tarefas...</p>}
        {error && <p className="app__error">{error}</p>}

        {!loading && !error && (
          <TaskList tasks={tasks} onToggle={handleToggle} onDelete={handleDelete} />
        )}
      </main>
    </div>
  );
}
