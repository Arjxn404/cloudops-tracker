import { Link, useNavigate, useParams } from 'react-router-dom';
import { getTask, updateTask } from '../services/taskService.js';
import useApi from '../hooks/useApi.js';
import useToast from '../hooks/useToast.js';
import TaskForm from '../components/TaskForm.jsx';
import Loader from '../components/Loader.jsx';
import ErrorState from '../components/ErrorState.jsx';

export default function EditTask() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: task, error, loading, reload } = useApi(() => getTask(id), [id]);

  async function handleSubmit(values) {
    const updated = await updateTask(id, values); // errors are shown by TaskForm
    toast.success(`"${updated.title}" updated`);
    navigate(`/tasks/${id}`);
  }

  if (loading) return <Loader label="Loading task…" />;

  if (error) {
    const title = error.status === 400 ? 'Invalid task id' : error.status === 404 ? 'Task not found' : 'Could not load task';
    return (
      <ErrorState title={title} message={error.message} onRetry={error.status ? undefined : reload}>
        <Link to="/tasks" className="button">
          Back to tasks
        </Link>
      </ErrorState>
    );
  }

  return (
    <div className="page page-narrow">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/tasks">Tasks</Link> <span aria-hidden="true">/</span>{' '}
        <Link to={`/tasks/${id}`}>Details</Link> <span aria-hidden="true">/</span> <span>Edit</span>
      </nav>
      <header className="page-header">
        <h1>Edit task</h1>
      </header>
      {/* key={task._id} resets the form if a different task is loaded */}
      <TaskForm
        key={task._id}
        initialTask={task}
        submitLabel="Save changes"
        onSubmit={handleSubmit}
        onCancel={() => navigate(`/tasks/${id}`)}
      />
    </div>
  );
}
