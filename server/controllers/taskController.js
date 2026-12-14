import Task from '../models/Task.js';
import ApiError from '../utils/ApiError.js';
import escapeRegex from '../utils/escapeRegex.js';
import { sendSuccess } from '../utils/respond.js';
import {
  TASK_TYPES,
  CATEGORIES,
  PRIORITIES,
  STATUSES,
  SORT_OPTIONS,
  EDITABLE_FIELDS,
} from '../utils/constants.js';

// Express 5 forwards errors thrown in async handlers to the error middleware,
// so these functions don't need try/catch.

const FILTERS = { status: STATUSES, priority: PRIORITIES, category: CATEGORIES, type: TASK_TYPES };
const PRIORITY_RANK = { Critical: 0, High: 1, Medium: 2, Low: 3 };

// Copies only the fields a client is allowed to set.
function pickEditable(body) {
  const data = {};
  if (!body || typeof body !== 'object') return data;
  for (const field of EDITABLE_FIELDS) {
    if (Object.hasOwn(body, field)) data[field] = body[field];
  }
  return data;
}

// Keeps resolvedAt in step with status.
function applyStatus(task, newStatus) {
  if (newStatus === 'Resolved' && task.status !== 'Resolved') task.resolvedAt = new Date();
  if (newStatus !== 'Resolved') task.resolvedAt = null;
  task.status = newStatus;
}

async function findTaskOr404(id) {
  const task = await Task.findById(id);
  if (!task) throw new ApiError(404, 'Task not found');
  return task;
}

// GET /api/tasks?search=&status=&priority=&category=&type=&sort=
export async function getTasks(req, res) {
  const { search, sort = 'newest' } = req.query;
  const filter = {};

  for (const [param, allowed] of Object.entries(FILTERS)) {
    const value = req.query[param];
    if (value === undefined || value === '') continue;
    if (typeof value !== 'string' || !allowed.includes(value)) {
      throw new ApiError(400, `Invalid ${param}. Allowed values: ${allowed.join(', ')}`);
    }
    filter[param] = value;
  }

  if (typeof sort !== 'string' || !SORT_OPTIONS.includes(sort)) {
    throw new ApiError(400, `Invalid sort. Allowed values: ${SORT_OPTIONS.join(', ')}`);
  }

  if (search !== undefined && search !== '') {
    if (typeof search !== 'string') throw new ApiError(400, 'Invalid search');
    const pattern = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ title: pattern }, { description: pattern }, { assignedTo: pattern }];
  }

  const sortBy = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    updated: { updatedAt: -1 },
    priority: { createdAt: -1 }, // then re-sorted by rank below
  }[sort];

  let items = await Task.find(filter).sort(sortBy).lean();

  // Priority names don't sort alphabetically (Critical < High < Low < Medium),
  // so sort in JavaScript by rank. Array.sort is stable, so newest stays first within a rank.
  if (sort === 'priority') {
    items = items.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
  }

  return sendSuccess(res, 200, { items, count: items.length });
}

// GET /api/tasks/:id
export async function getTaskById(req, res) {
  const task = await findTaskOr404(req.params.id);
  return sendSuccess(res, 200, task);
}

// POST /api/tasks
export async function createTask(req, res) {
  const data = pickEditable(req.body);
  if (data.status === 'Resolved') data.resolvedAt = new Date();
  const task = await Task.create(data);
  return sendSuccess(res, 201, task, 'Task created');
}

// PUT /api/tasks/:id
export async function updateTask(req, res) {
  const task = await findTaskOr404(req.params.id);
  const { status, ...rest } = pickEditable(req.body);
  task.set(rest);
  if (status !== undefined) applyStatus(task, status);
  await task.save(); // runs schema validators and bumps updatedAt
  return sendSuccess(res, 200, task, 'Task updated');
}

// PATCH /api/tasks/:id/status   body: { status }
export async function updateTaskStatus(req, res) {
  const status = req.body?.status;
  if (status === undefined || status === null || status === '') {
    throw new ApiError(400, 'Status is required');
  }
  if (!STATUSES.includes(status)) {
    throw new ApiError(400, `Status must be one of: ${STATUSES.join(', ')}`);
  }
  const task = await findTaskOr404(req.params.id);
  applyStatus(task, status);
  await task.save();
  return sendSuccess(res, 200, task, 'Status updated');
}

// DELETE /api/tasks/:id
export async function deleteTask(req, res) {
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');
  return sendSuccess(res, 200, { id: task._id }, 'Task deleted');
}
