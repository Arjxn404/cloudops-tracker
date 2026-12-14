// Allowed values for task fields. Shared by the model, controllers and tests
// so every layer agrees on the same lists.
export const TASK_TYPES = ['Task', 'Incident'];
export const CATEGORIES = ['AWS', 'DevOps', 'Networking', 'Monitoring', 'Security', 'General'];
export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const STATUSES = ['Open', 'In Progress', 'Resolved'];
export const SORT_OPTIONS = ['newest', 'oldest', 'priority', 'updated'];

// Fields a client is allowed to set on create/update. Anything else
// (e.g. _id, createdAt, resolvedAt) is ignored.
export const EDITABLE_FIELDS = ['title', 'description', 'type', 'category', 'priority', 'status', 'assignedTo'];
