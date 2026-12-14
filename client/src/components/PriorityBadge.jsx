import slug from '../utils/slug.js';

// Priority as a coloured dot plus the priority name.
export default function PriorityBadge({ priority }) {
  return (
    <span className={`badge priority priority-${slug(priority)}`}>
      <span className="dot" aria-hidden="true" />
      {priority}
    </span>
  );
}
