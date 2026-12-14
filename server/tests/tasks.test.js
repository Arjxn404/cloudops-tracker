import { useTestDatabase } from './helpers/setup.js';
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app.js';
import Task from '../models/Task.js';

useTestDatabase();

const api = request(app);

const createTask = (body) => api.post('/api/tasks').send(body);

async function seed() {
  const tasks = [
    { title: 'EC2 CPU alarm firing on api-prod', type: 'Incident', category: 'AWS', priority: 'Critical', assignedTo: 'Priya' },
    { title: 'Rotate IAM access keys', category: 'Security', priority: 'High', description: 'Quarterly rotation' },
    { title: 'Nginx 502 errors after deploy', type: 'Incident', category: 'Networking', priority: 'Medium', status: 'In Progress' },
    { title: 'Tune CI cache (build) step', category: 'DevOps', priority: 'Low', status: 'Resolved' },
  ];
  const created = [];
  for (const task of tasks) {
    const res = await createTask(task);
    assert.equal(res.status, 201, JSON.stringify(res.body));
    created.push(res.body.data);
    await new Promise((resolve) => setTimeout(resolve, 5)); // distinct createdAt values
  }
  return created;
}

const missingId = () => new mongoose.Types.ObjectId().toString();

describe('POST /api/tasks', () => {
  test('creates a task with defaults and timestamps (201)', async () => {
    const res = await createTask({ title: '  Check S3 bucket policy  ' });
    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    const task = res.body.data;
    assert.equal(task.title, 'Check S3 bucket policy'); // trimmed
    assert.equal(task.description, '');
    assert.equal(task.type, 'Task');
    assert.equal(task.category, 'General');
    assert.equal(task.priority, 'Medium');
    assert.equal(task.status, 'Open');
    assert.equal(task.assignedTo, '');
    assert.equal(task.resolvedAt, null);
    assert.ok(task._id);
    assert.ok(Date.parse(task.createdAt));
    assert.ok(Date.parse(task.updatedAt));
  });

  test('missing title returns 400 with details.title', async () => {
    const res = await createTask({ description: 'no title' });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.message, 'Validation failed');
    assert.equal(res.body.error.details.title, 'Title is required');
  });

  test('too-short title returns 400', async () => {
    const res = await createTask({ title: 'ab' });
    assert.equal(res.status, 400);
    assert.match(res.body.error.details.title, /at least 3/);
  });

  test('invalid enum value returns 400', async () => {
    const res = await createTask({ title: 'Valid title', priority: 'Urgent', category: 'Cooking' });
    assert.equal(res.status, 400);
    assert.match(res.body.error.details.priority, /Priority must be one of/);
    assert.match(res.body.error.details.category, /Category must be one of/);
  });

  test('null enum values return 400 instead of being saved', async () => {
    const res = await createTask({ title: 'Valid title', category: null, priority: null });
    assert.equal(res.status, 400);
    assert.ok(res.body.error.details.category);
    assert.ok(res.body.error.details.priority);
  });

  test('malformed JSON returns 400', async () => {
    const res = await api
      .post('/api/tasks')
      .set('Content-Type', 'application/json')
      .send('{"title": "broken",');
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.match(res.body.error.message, /Malformed JSON/);
  });

  test('ignores fields that are not editable', async () => {
    const fakeId = missingId();
    const res = await createTask({
      title: 'Whitelist check',
      _id: fakeId,
      createdAt: '2000-01-01T00:00:00.000Z',
      resolvedAt: '2000-01-01T00:00:00.000Z',
      isAdmin: true,
    });
    assert.equal(res.status, 201);
    assert.notEqual(res.body.data._id, fakeId);
    assert.notEqual(res.body.data.createdAt, '2000-01-01T00:00:00.000Z');
    assert.equal(res.body.data.resolvedAt, null);
    assert.equal(res.body.data.isAdmin, undefined);
  });

  test('creating with status Resolved sets resolvedAt', async () => {
    const res = await createTask({ title: 'Already fixed', status: 'Resolved' });
    assert.equal(res.status, 201);
    assert.ok(res.body.data.resolvedAt);
  });
});

describe('GET /api/tasks', () => {
  test('lists all tasks newest first with a count', async () => {
    await seed();
    const res = await api.get('/api/tasks');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.count, 4);
    assert.equal(res.body.data.items.length, 4);
    assert.equal(res.body.data.items[0].title, 'Tune CI cache (build) step');
  });

  test('returns an empty list when there are no tasks', async () => {
    const res = await api.get('/api/tasks');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data, { items: [], count: 0 });
  });

  test('filters by status, priority, category and type', async () => {
    await seed();
    const cases = [
      ['status=In%20Progress', 1],
      ['priority=Critical', 1],
      ['category=Security', 1],
      ['type=Incident', 2],
      ['type=Incident&category=AWS', 1],
      ['status=Open&priority=Low', 0],
    ];
    for (const [query, expected] of cases) {
      const res = await api.get(`/api/tasks?${query}`);
      assert.equal(res.status, 200, query);
      assert.equal(res.body.data.count, expected, query);
    }
  });

  test('searches title, description and assignedTo case-insensitively', async () => {
    await seed();
    assert.equal((await api.get('/api/tasks?search=nginx')).body.data.count, 1);
    assert.equal((await api.get('/api/tasks?search=QUARTERLY')).body.data.count, 1);
    assert.equal((await api.get('/api/tasks?search=priya')).body.data.count, 1);
    assert.equal((await api.get('/api/tasks?search=nothing-matches')).body.data.count, 0);
  });

  test('search with regex special characters does not crash', async () => {
    await seed();
    for (const term of ['(', '(build)', '.*', '[', 'a+b?']) {
      const res = await api.get('/api/tasks').query({ search: term });
      assert.equal(res.status, 200, term);
    }
    const res = await api.get('/api/tasks').query({ search: '(build)' });
    assert.equal(res.body.data.count, 1);
    assert.equal((await api.get('/api/tasks').query({ search: '.*' })).body.data.count, 0);
  });

  test('sorts by priority (Critical first)', async () => {
    await seed();
    const res = await api.get('/api/tasks?sort=priority');
    assert.equal(res.status, 200);
    assert.deepEqual(
      res.body.data.items.map((t) => t.priority),
      ['Critical', 'High', 'Medium', 'Low']
    );
  });

  test('invalid filter or sort value returns 400', async () => {
    for (const query of ['status=Done', 'priority=Urgent', 'category=Cooking', 'type=Bug', 'sort=random', 'status=Open&status=Resolved']) {
      const res = await api.get(`/api/tasks?${query}`);
      assert.equal(res.status, 400, query);
      assert.equal(res.body.success, false, query);
    }
  });
});

describe('GET /api/tasks/:id', () => {
  test('returns a task (200)', async () => {
    const [task] = await seed();
    const res = await api.get(`/api/tasks/${task._id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.title, task.title);
  });

  test('invalid id returns 400', async () => {
    const res = await api.get('/api/tasks/not-an-id');
    assert.equal(res.status, 400);
    assert.equal(res.body.error.message, 'Invalid task id');
  });

  test('valid but nonexistent id returns 404', async () => {
    const res = await api.get(`/api/tasks/${missingId()}`);
    assert.equal(res.status, 404);
    assert.equal(res.body.error.message, 'Task not found');
  });
});

describe('PUT /api/tasks/:id', () => {
  test('updates fields and updatedAt (200)', async () => {
    const [task] = await seed();
    await new Promise((resolve) => setTimeout(resolve, 20));
    const res = await api
      .put(`/api/tasks/${task._id}`)
      .send({ title: 'EC2 CPU alarm (acknowledged)', priority: 'High', assignedTo: 'Sam' });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.title, 'EC2 CPU alarm (acknowledged)');
    assert.equal(res.body.data.priority, 'High');
    assert.equal(res.body.data.assignedTo, 'Sam');
    assert.equal(res.body.data.createdAt, task.createdAt);
    assert.ok(Date.parse(res.body.data.updatedAt) > Date.parse(task.updatedAt));
  });

  test('maintains resolvedAt when status changes', async () => {
    const [task] = await seed();
    const resolved = await api.put(`/api/tasks/${task._id}`).send({ status: 'Resolved' });
    assert.equal(resolved.status, 200);
    assert.ok(resolved.body.data.resolvedAt);
    const reopened = await api.put(`/api/tasks/${task._id}`).send({ status: 'Open' });
    assert.equal(reopened.body.data.resolvedAt, null);
  });

  test('invalid data returns 400', async () => {
    const [task] = await seed();
    const res = await api.put(`/api/tasks/${task._id}`).send({ title: '', status: 'Done' });
    assert.equal(res.status, 400);
    assert.ok(res.body.error.details.title);
    assert.ok(res.body.error.details.status);
  });

  test('null status or type returns 400 and leaves the task unchanged', async () => {
    const [task] = await seed();
    const res = await api.put(`/api/tasks/${task._id}`).send({ status: null, type: null });
    assert.equal(res.status, 400);
    assert.ok(res.body.error.details.status);
    assert.ok(res.body.error.details.type);
    const after = await api.get(`/api/tasks/${task._id}`);
    assert.equal(after.body.data.status, 'Open');
    assert.equal(after.body.data.type, 'Incident');
  });

  test('invalid id returns 400 and nonexistent id returns 404', async () => {
    assert.equal((await api.put('/api/tasks/123').send({ title: 'Valid title' })).status, 400);
    assert.equal((await api.put(`/api/tasks/${missingId()}`).send({ title: 'Valid title' })).status, 404);
  });
});

describe('PATCH /api/tasks/:id/status', () => {
  test('setting Resolved sets resolvedAt, reopening clears it', async () => {
    const [task] = await seed();
    const resolved = await api.patch(`/api/tasks/${task._id}/status`).send({ status: 'Resolved' });
    assert.equal(resolved.status, 200);
    assert.equal(resolved.body.data.status, 'Resolved');
    assert.ok(resolved.body.data.resolvedAt);

    const reopened = await api.patch(`/api/tasks/${task._id}/status`).send({ status: 'In Progress' });
    assert.equal(reopened.status, 200);
    assert.equal(reopened.body.data.status, 'In Progress');
    assert.equal(reopened.body.data.resolvedAt, null);
  });

  test('invalid status returns 400', async () => {
    const [task] = await seed();
    const res = await api.patch(`/api/tasks/${task._id}/status`).send({ status: 'Done' });
    assert.equal(res.status, 400);
    assert.match(res.body.error.message, /Status must be one of/);
  });

  test('missing status returns 400', async () => {
    const [task] = await seed();
    const res = await api.patch(`/api/tasks/${task._id}/status`).send({});
    assert.equal(res.status, 400);
    assert.equal(res.body.error.message, 'Status is required');
  });

  test('invalid id returns 400 and nonexistent id returns 404', async () => {
    assert.equal((await api.patch('/api/tasks/xyz/status').send({ status: 'Open' })).status, 400);
    assert.equal((await api.patch(`/api/tasks/${missingId()}/status`).send({ status: 'Open' })).status, 404);
  });
});

describe('update racing a delete', () => {
  // Simulates a DELETE landing between the handler's findById and its save():
  // the document is loaded, then removed from the database before save() runs.
  function deleteAfterLoad(t) {
    const original = Task.findById;
    t.mock.method(Task, 'findById', async function (...args) {
      const doc = await original.apply(this, args);
      if (doc) await Task.deleteOne({ _id: doc._id });
      return doc;
    });
  }

  test('PUT returns 404, not 500, when the task is deleted mid-update', async (t) => {
    const [task] = await seed();
    deleteAfterLoad(t);
    const res = await api.put(`/api/tasks/${task._id}`).send({ title: 'Updated title' });
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.message, 'Task not found');
  });

  test('PATCH status returns 404, not 500, when the task is deleted mid-update', async (t) => {
    const [task] = await seed();
    deleteAfterLoad(t);
    const res = await api.patch(`/api/tasks/${task._id}/status`).send({ status: 'Resolved' });
    assert.equal(res.status, 404);
    assert.equal(res.body.error.message, 'Task not found');
  });
});

describe('DELETE /api/tasks/:id', () => {
  test('deletes a task (200), then GET returns 404', async () => {
    const [task] = await seed();
    const res = await api.delete(`/api/tasks/${task._id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.id, task._id);
    assert.equal((await api.get(`/api/tasks/${task._id}`)).status, 404);
    assert.equal((await api.get('/api/tasks')).body.data.count, 3);
  });

  test('invalid id returns 400 and nonexistent id returns 404', async () => {
    assert.equal((await api.delete('/api/tasks/bad')).status, 400);
    assert.equal((await api.delete(`/api/tasks/${missingId()}`)).status, 404);
  });
});
