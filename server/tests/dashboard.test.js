import { useTestDatabase } from './helpers/setup.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../app.js';

useTestDatabase();

const api = request(app);

test('stats are zero-filled when there are no tasks', async () => {
  const res = await api.get('/api/dashboard/stats');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.data, {
    total: 0,
    byStatus: { Open: 0, 'In Progress': 0, Resolved: 0 },
    byPriority: { Low: 0, Medium: 0, High: 0, Critical: 0 },
    byCategory: { AWS: 0, DevOps: 0, Networking: 0, Monitoring: 0, Security: 0, General: 0 },
    byType: { Task: 0, Incident: 0 },
    openCritical: 0,
    recent: [],
  });
});

test('stats count tasks correctly', async () => {
  const tasks = [
    { title: 'EC2 CPU alarm firing', type: 'Incident', category: 'AWS', priority: 'Critical' },
    { title: 'Database failover test', category: 'AWS', priority: 'Critical', status: 'Resolved' },
    { title: 'Rotate IAM keys', category: 'Security', priority: 'High', status: 'In Progress' },
    { title: 'Nginx 502 errors', type: 'Incident', category: 'Networking', priority: 'Critical', status: 'In Progress' },
    { title: 'Grafana dashboard cleanup', category: 'Monitoring', priority: 'Low' },
    { title: 'Update runbook', priority: 'Medium' },
  ];
  for (const task of tasks) {
    assert.equal((await api.post('/api/tasks').send(task)).status, 201);
    await new Promise((resolve) => setTimeout(resolve, 5)); // distinct updatedAt values
  }

  const res = await api.get('/api/dashboard/stats');
  assert.equal(res.status, 200);
  const stats = res.body.data;
  assert.equal(stats.total, 6);
  assert.deepEqual(stats.byStatus, { Open: 3, 'In Progress': 2, Resolved: 1 });
  assert.deepEqual(stats.byPriority, { Low: 1, Medium: 1, High: 1, Critical: 3 });
  assert.deepEqual(stats.byCategory, { AWS: 2, DevOps: 0, Networking: 1, Monitoring: 1, Security: 1, General: 1 });
  assert.deepEqual(stats.byType, { Task: 4, Incident: 2 });
  assert.equal(stats.openCritical, 2); // the resolved Critical task is excluded
  assert.equal(stats.recent.length, 5);
  assert.equal(stats.recent[0].title, 'Update runbook');
  assert.deepEqual(
    Object.keys(stats.recent[0]).sort(),
    ['_id', 'category', 'priority', 'status', 'title', 'updatedAt']
  );
});
