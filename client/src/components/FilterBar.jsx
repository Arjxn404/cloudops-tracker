// TODO: Arjun: build full filter bar (status, priority, category, type, sort, clear) with Code0 - Activity 4
//
// Props contract (TaskList already supports every filter through the URL query string):
//   filters  = { search, status, priority, category, type, sort }  – current values
//   onChange(name, value)  – call with e.g. ('status', 'Open'); '' removes a filter
//   onReset()              – clears all filters
//
// For now this is a minimal placeholder with only the search box.
// eslint-disable-next-line no-unused-vars
export default function FilterBar({ filters, onChange, onReset }) {
  return (
    <div className="filter-bar">
      <label className="field filter-search">
        <span className="field-label">Search</span>
        <input
          type="search"
          value={filters.search}
          placeholder="Search title, description or assignee"
          onChange={(event) => onChange('search', event.target.value)}
        />
      </label>
    </div>
  );
}
