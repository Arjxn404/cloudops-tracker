import { Link } from 'react-router-dom';
import { STATUSES } from '../constants.js';
import PriorityBadge from './PriorityBadge.jsx';
import TypeBadge from './TypeBadge.jsx';
import formatDate from '../utils/formatDate.js';
import slug from '../utils/slug.js';

// Task list as a table on desktop. On small screens CSS turns each row into a card
// and uses the data-label attributes as the field names.
export default function TaskTable({ tasks, onStatusChange, updatingId }) {
  return (
    <table className="task-table">
      <thead>
        <tr>
          <th scope="col">Title</th>
          <th scope="col">Type</th>
          <th scope="col">Category</th>
          <th scope="col">Priority</th>
          <th scope="col">Status</th>
          <th scope="col">Assigned to</th>
          <th scope="col">Updated</th>
        </tr>
      </thead>
      <tbody>
        {tasks.map((task) => (
          <tr key={task._id}>
            <td data-label="Title" className="cell-title">
              <Link to={`/tasks/${task._id}`}>{task.title}</Link>
            </td>
            <td data-label="Type">
              <TypeBadge type={task.type} />
            </td>
            <td data-label="Category">{task.category}</td>
            <td data-label="Priority">
              <PriorityBadge priority={task.priority} />
            </td>
            <td data-label="Status">
              <select
                className={`status-select status-${slug(task.status)}`}
                value={task.status}
                disabled={updatingId === task._id}
                aria-label={`Status of ${task.title}`}
                onChange={(event) => onStatusChange(task, event.target.value)}
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </td>
            <td data-label="Assigned to">{task.assignedTo || <span className="muted">Unassigned</span>}</td>
            <td data-label="Updated" className="muted cell-date">
              {formatDate(task.updatedAt)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
