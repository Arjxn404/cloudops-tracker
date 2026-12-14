import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deleteTask, getTask, updateTaskStatus } from '../services/taskService.js';
import { STATUSES } from '../constants.js';
import useApi from '../hooks/useApi.js';
import useToast from '../hooks/useToast.js';
import StatusBadge from '../components/StatusBadge.jsx';
import PriorityBadge from '../components/PriorityBadge.jsx';
import TypeBadge from '../components/TypeBadge.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Loader from '../components/Loader.jsx';
import ErrorState from '../components/ErrorState.jsx';
import formatDate from '../utils/formatDate.js';

export default function TaskDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: task, error, loading, reload, setData } = useApi(() => getTask(id), [id]);
  const [statusSaving, setStatusSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const closeDialog = useCallback(() => setConfirmOpen(false), []);

  async function changeStatus(status) {
    setStatusSaving(true);
    try {
      setData(await updateTaskStatus(id, status));
      toast.success(`Status changed to ${status}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setStatusSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteTask(id);
      toast.success(`"${task.title}" deleted`);
      navigate('/tasks');
    } catch (err) {
      toast.error(err.message);
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  if (loading && !task) return <Loader label="Loading task…" />;

  if (error) {
    const backLink = (
      <Link to="/tasks" className="button">
        Back to tasks
      </Link>
    );
    if (error.status === 400) {
      return (
        <ErrorState title="Invalid task id" message="This link does not point to a valid task.">
          {backLink}
        </ErrorState>
      );
    }
    if (error.status === 404) {
      return (
        <ErrorState title="Task not found" message="This task does not exist or was deleted.">
          {backLink}
        </ErrorState>
      );
    }
    return (
      <ErrorState title="Could not load task" message={error.message} onRetry={reload}>
        {backLink}
      </ErrorState>
    );
  }

  return (
    <div className="page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/tasks">Tasks</Link> <span aria-hidden="true">/</span> <span>Details</span>
      </nav>

      <header className="page-header">
        <div>
          <h1 className="detail-title">{task.title}</h1>
          <div className="badge-row">
            <TypeBadge type={task.type} />
            <PriorityBadge priority={task.priority} />
            <StatusBadge status={task.status} />
          </div>
        </div>
        <div className="header-actions">
          <Link to={`/tasks/${id}/edit`} className="button">
            Edit
          </Link>
          <button type="button" className="button button-danger" onClick={() => setConfirmOpen(true)}>
            Delete
          </button>
        </div>
      </header>

      <div className="detail-grid">
        <section className="card">
          <h2 className="card-title">Description</h2>
          {task.description ? (
            <p className="description">{task.description}</p>
          ) : (
            <p className="muted">No description.</p>
          )}
        </section>

        <aside className="card">
          <h2 className="card-title">Details</h2>
          <dl className="detail-list">
            <dt>Category</dt>
            <dd>{task.category}</dd>
            <dt>Assigned to</dt>
            <dd>{task.assignedTo || <span className="muted">Unassigned</span>}</dd>
            <dt>Created</dt>
            <dd>{formatDate(task.createdAt)}</dd>
            <dt>Last updated</dt>
            <dd>{formatDate(task.updatedAt)}</dd>
            <dt>Resolved</dt>
            <dd>{formatDate(task.resolvedAt)}</dd>
          </dl>

          <h3 className="card-subtitle">Change status</h3>
          <div className="status-buttons" role="group" aria-label="Change status">
            {STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                className={status === task.status ? 'button button-small active' : 'button button-small'}
                aria-pressed={status === task.status}
                disabled={statusSaving || status === task.status}
                onClick={() => changeStatus(status)}
              >
                {status}
              </button>
            ))}
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this task?"
        message={`"${task.title}" will be permanently deleted. This cannot be undone.`}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={closeDialog}
      />
    </div>
  );
}
