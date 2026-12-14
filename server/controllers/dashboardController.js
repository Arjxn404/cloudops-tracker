import Task from '../models/Task.js';
import { sendSuccess } from '../utils/respond.js';
import { TASK_TYPES, CATEGORIES, PRIORITIES, STATUSES } from '../utils/constants.js';

// Turns [{ _id: 'Open', count: 3 }] into { Open: 3, 'In Progress': 0, Resolved: 0 }
// so the frontend always gets every key, even when the count is zero.
function zeroFill(groups, allValues) {
  const result = Object.fromEntries(allValues.map((value) => [value, 0]));
  for (const { _id, count } of groups) {
    if (_id in result) result[_id] = count;
  }
  return result;
}

const countBy = (field) => [{ $group: { _id: `$${field}`, count: { $sum: 1 } } }];

// GET /api/dashboard/stats
export async function getStats(req, res) {
  // One database round trip: $facet runs several sub-pipelines over the same documents.
  const [facets] = await Task.aggregate([
    {
      $facet: {
        total: [{ $count: 'count' }],
        byStatus: countBy('status'),
        byPriority: countBy('priority'),
        byCategory: countBy('category'),
        byType: countBy('type'),
        openCritical: [
          { $match: { status: { $ne: 'Resolved' }, priority: 'Critical' } },
          { $count: 'count' },
        ],
        recent: [
          { $sort: { updatedAt: -1 } },
          { $limit: 5 },
          { $project: { title: 1, status: 1, priority: 1, category: 1, updatedAt: 1 } },
        ],
      },
    },
  ]);

  return sendSuccess(res, 200, {
    total: facets.total[0]?.count ?? 0,
    byStatus: zeroFill(facets.byStatus, STATUSES),
    byPriority: zeroFill(facets.byPriority, PRIORITIES),
    byCategory: zeroFill(facets.byCategory, CATEGORIES),
    byType: zeroFill(facets.byType, TASK_TYPES),
    openCritical: facets.openCritical[0]?.count ?? 0,
    recent: facets.recent,
  });
}
