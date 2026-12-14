import { useNavigate } from 'react-router-dom';
import { createTask } from '../services/taskService.js';
import useToast from '../hooks/useToast.js';
import TaskForm from '../components/TaskForm.jsx';

export default function CreateTask() {
  const navigate = useNavigate();
  const toast = useToast();

  async function handleSubmit(values) {
    const task = await createTask(values); // errors are shown by TaskForm
    toast.success(`"${task.title}" created`);
    navigate(`/tasks/${task._id}`);
  }

  return (
    <div className="page page-narrow">
      <header className="page-header">
        <div>
          <h1>New task</h1>
          <p className="page-subtitle">Log an infrastructure task or an operational incident</p>
        </div>
      </header>
      <TaskForm submitLabel="Create task" onSubmit={handleSubmit} onCancel={() => navigate('/tasks')} />
    </div>
  );
}
