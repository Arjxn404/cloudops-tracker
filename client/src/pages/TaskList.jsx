import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getTasks, updateTaskStatus } from '../services/taskService.js';
import { DEFAULT_FILTERS } from '../constants.js';
import useApi from '../hooks/useApi.js';
import useDebounce from '../hooks/useDebounce.js';
import useToast from '../hooks/useToast.js';
import FilterBar from '../components/FilterBar.jsx';
import TaskTable from '../components/TaskTable.jsx';
import Loader from '../components/Loader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';

// Filters live in the URL (e.g. /tasks?status=Open&priority=High), so they
// survive a page refresh and a filtered list can be bookmarked or shared.
export default function TaskList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();
  const [updatingId, setUpdatingId] = useState(null);

  const filters = Object.fromEntries(
    Object.entries(DEFAULT_FILTERS).map(([key, fallback]) => [key, searchParams.get(key) ?? fallback])
  );
  // Wait until the user stops typing before searching.
  const search = useDebounce(filters.search, 300);
  const query = { ...filters, search };

  const { data, error, loading, reload, setData } = useApi(
    () => getTasks(query),
    [query.search, query.status, query.priority, query.category, query.type, query.sort]
  );

  function handleFilterChange(name, value) {
    setSearchParams(
      (params) => {
        const next = new URLSearchParams(params);
        if (value === '' || value === DEFAULT_FILTERS[name]) next.delete(name);
        else next.set(name, value);
        return next;
      },
      // Typing in the search box replaces the current history entry, so Back
      // doesn't step through every letter. Dropdown and sort changes add an
      // entry, so Back returns to the previous filters.
      { replace: name === 'search' }
    );
  }

  function handleReset() {
    setSearchParams({});
  }

  async function handleStatusChange(task, status) {
    setUpdatingId(task._id);
    try {
      const updated = await updateTaskStatus(task._id, status);
      setData((current) => ({
        ...current,
        items: current.items.map((item) => (item._id === updated._id ? updated : item)),
      }));
      toast.success(`"${updated.title}" marked ${status}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdatingId(null);
    }
  }

  const hasFilters = Object.entries(DEFAULT_FILTERS).some(
    ([key, fallback]) => key !== 'sort' && filters[key] !== fallback
  );

  let content;
  if (error && !loading) {
    content = <ErrorState title="Could not load tasks" message={error.message} onRetry={reload} />;
  } else if (!data) {
    content = <Loader label="Loading tasks…" />;
  } else if (data.count === 0) {
    content = hasFilters ? (
      <EmptyState
        title="No matching tasks"
        message="No tasks match the current search and filters."
        action={
          <button type="button" className="button" onClick={handleReset}>
            Clear filters
          </button>
        }
      />
    ) : (
      <EmptyState
        title="No tasks yet"
        message="Create a task or incident to start tracking it."
        action={
          <Link to="/tasks/new" className="button button-primary">
            Create a task
          </Link>
        }
      />
    );
  } else {
    content = <TaskTable tasks={data.items} onStatusChange={handleStatusChange} updatingId={updatingId} />;
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Tasks</h1>
          <p className="page-subtitle" aria-live="polite">
            {data && !error ? `${data.count} ${data.count === 1 ? 'task' : 'tasks'}` : ' '}
            {loading && data && <span className="muted"> · updating…</span>}
          </p>
        </div>
        <Link to="/tasks/new" className="button button-primary">
          + New task
        </Link>
      </header>

      <FilterBar filters={filters} onChange={handleFilterChange} onReset={handleReset} />

      <section className="card card-flush">{content}</section>
    </div>
  );
}
