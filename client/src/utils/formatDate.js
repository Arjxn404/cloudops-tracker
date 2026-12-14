// Formats an ISO date string in the user's local time zone and language,
// e.g. "14 Dec 2026, 11:43 am". Returns "—" for empty values.
const formatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export default function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : formatter.format(date);
}
