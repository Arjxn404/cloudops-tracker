// Shown when a list has nothing in it. `action` is an optional button or link.
export default function EmptyState({ title, message, action }) {
  return (
    <div className="state-box">
      <h2>{title}</h2>
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}
