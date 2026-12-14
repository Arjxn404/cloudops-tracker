// "Task" or "Incident". Incidents get a warning icon as well as a colour.
export default function TypeBadge({ type }) {
  return (
    <span className={`badge type-${type === 'Incident' ? 'incident' : 'task'}`}>
      {type === 'Incident' && <span aria-hidden="true">⚠ </span>}
      {type}
    </span>
  );
}
