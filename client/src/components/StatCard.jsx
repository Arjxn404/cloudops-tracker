// One number on the dashboard, e.g. "Open: 4". `tone` picks the accent colour.
export default function StatCard({ label, value, tone = 'neutral', hint }) {
  return (
    <div className={`stat-card stat-${tone}`}>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      {hint && <span className="stat-hint">{hint}</span>}
    </div>
  );
}
