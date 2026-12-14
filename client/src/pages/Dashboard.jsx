import { Link } from 'react-router-dom';
import { getStats } from '../services/taskService.js';
import useApi from '../hooks/useApi.js';
import { CATEGORIES, PRIORITIES } from '../constants.js';
import StatCard from '../components/StatCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import PriorityBadge from '../components/PriorityBadge.jsx';
import Loader from '../components/Loader.jsx';
import ErrorState from '../components/ErrorState.jsx';
import EmptyState from '../components/EmptyState.jsx';
import formatDate from '../utils/formatDate.js';
import slug from '../utils/slug.js';

// Horizontal bars: each row's width is its share of the largest value.
function BreakdownBars({ title, counts, order, kind }) {
  const max = Math.max(1, ...order.map((key) => counts[key]));
  return (
    <section className="card">
      <h2 className="card-title">{title}</h2>
      <ul className="bars">
        {order.map((key) => (
          <li key={key} className="bar-row">
            <span className="bar-label">{key}</span>
            <span className="bar-track" aria-hidden="true">
              <span
                className={`bar-fill ${kind}-${slug(key)}`}
                style={{ width: `${(counts[key] / max) * 100}%` }}
              />
            </span>
            <span className="bar-value">{counts[key]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Dashboard() {
  const { data: stats, error, loading, reload } = useApi(getStats, []);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="page-subtitle">Overview of cloud operations tasks and incidents</p>
        </div>
        <Link to="/tasks/new" className="button button-primary">
          + New task
        </Link>
      </header>

      {loading && !stats && <Loader label="Loading statistics…" />}
      {error && !loading && (
        <ErrorState title="Could not load statistics" message={error.message} onRetry={reload} />
      )}

      {stats && !error && (
        <>
          <div className="stat-grid">
            <StatCard label="Total" value={stats.total} />
            <StatCard label="Open" value={stats.byStatus.Open} tone="open" />
            <StatCard label="In progress" value={stats.byStatus['In Progress']} tone="progress" />
            <StatCard label="Resolved" value={stats.byStatus.Resolved} tone="resolved" />
            <StatCard
              label="Open critical"
              value={stats.openCritical}
              tone="critical"
              hint="Critical and not resolved"
            />
          </div>

          {stats.total === 0 ? (
            <EmptyState
              title="No tasks yet"
              message="Create your first task or incident to see statistics here."
              action={
                <Link to="/tasks/new" className="button button-primary">
                  Create a task
                </Link>
              }
            />
          ) : (
            <>
              <div className="two-columns">
                <BreakdownBars title="By priority" counts={stats.byPriority} order={[...PRIORITIES].reverse()} kind="priority" />
                <BreakdownBars title="By category" counts={stats.byCategory} order={CATEGORIES} kind="category" />
              </div>

              <section className="card">
                <div className="card-title-row">
                  <h2 className="card-title">Recently updated</h2>
                  <Link to="/tasks?sort=updated">View all</Link>
                </div>
                <ul className="recent-list">
                  {stats.recent.map((task) => (
                    <li key={task._id}>
                      <Link to={`/tasks/${task._id}`} className="recent-item">
                        <span className="recent-title">{task.title}</span>
                        <span className="recent-meta">
                          <PriorityBadge priority={task.priority} />
                          <StatusBadge status={task.status} />
                          <span className="muted">{formatDate(task.updatedAt)}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}
