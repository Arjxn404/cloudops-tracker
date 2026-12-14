// Shown when loading failed. Pass `onRetry` to show a Retry button.
export default function ErrorState({ title = 'Something went wrong', message, onRetry, children }) {
  return (
    <div className="state-box state-error" role="alert">
      <h2>{title}</h2>
      {message && <p>{message}</p>}
      <div className="state-actions">
        {onRetry && (
          <button type="button" className="button button-primary" onClick={onRetry}>
            Retry
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
