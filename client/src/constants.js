// Mirrors server/utils/constants.js. Keep the two lists in sync.
export const TYPES = ['Task', 'Incident'];
export const CATEGORIES = ['AWS', 'DevOps', 'Networking', 'Monitoring', 'Security', 'General'];
export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const STATUSES = ['Open', 'In Progress', 'Resolved'];

export const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'updated', label: 'Recently updated' },
  { value: 'priority', label: 'Priority (Critical first)' },
];

// Same limits as the Mongoose schema, used for client-side validation.
export const LIMITS = {
  titleMin: 3,
  titleMax: 120,
  descriptionMax: 2000,
  assignedToMax: 80,
};

// Default values for the list filters (also what "Clear filters" resets to).
export const DEFAULT_FILTERS = {
  search: '',
  status: '',
  priority: '',
  category: '',
  type: '',
  sort: 'newest',
};
