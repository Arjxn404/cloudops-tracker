import { CATEGORIES, DEFAULT_FILTERS, PRIORITIES, SORTS, STATUSES, TYPES } from '../constants.js';

// Props contract (TaskList keeps every filter in the URL query string):
//   filters  = { search, status, priority, category, type, sort }  – current values
//   onChange(name, value)  – call with e.g. ('status', 'Open'); '' removes a filter
//   onReset()              – clears all filters

const SELECT_FILTERS = [
  { name: 'status', label: 'Status', all: 'All statuses', options: STATUSES },
  { name: 'priority', label: 'Priority', all: 'All priorities', options: PRIORITIES },
  { name: 'category', label: 'Category', all: 'All categories', options: CATEGORIES },
  { name: 'type', label: 'Type', all: 'All types', options: TYPES },
];

export default function FilterBar({ filters, onChange, onReset }) {
  const isDefault = Object.entries(DEFAULT_FILTERS).every(([key, fallback]) => filters[key] === fallback);

  return (
    <div className="filter-bar" role="search">
      <label className="field filter-search">
        <span className="field-label">Search</span>
        <input
          type="search"
          value={filters.search}
          placeholder="Search title, description or assignee"
          onChange={(event) => onChange('search', event.target.value)}
        />
      </label>

      {SELECT_FILTERS.map(({ name, label, all, options }) => (
        <label key={name} className="field">
          <span className="field-label">{label}</span>
          <select value={filters[name]} onChange={(event) => onChange(name, event.target.value)}>
            <option value="">{all}</option>
            {options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      ))}

      <label className="field">
        <span className="field-label">Sort by</span>
        <select value={filters.sort} onChange={(event) => onChange('sort', event.target.value)}>
          {SORTS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>

      <button type="button" className="button" onClick={onReset} disabled={isDefault}>
        Clear
      </button>
    </div>
  );
}
