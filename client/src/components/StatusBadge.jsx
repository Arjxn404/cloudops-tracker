import slug from '../utils/slug.js';

// Status shown as coloured text (the word itself is always visible, not colour alone).
export default function StatusBadge({ status }) {
  return <span className={`badge status-${slug(status)}`}>{status}</span>;
}
