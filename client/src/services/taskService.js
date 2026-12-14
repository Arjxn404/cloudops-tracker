import api from './api.js';

// Every API response looks like { success, data, message }.
// These functions return only `data`, so components work with plain objects.

// Drop empty filters so the URL stays clean: { status: '', search: 'ec2' } -> { search: 'ec2' }
function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null)
  );
}

export async function getTasks(params) {
  const response = await api.get('/tasks', { params: cleanParams(params) });
  return response.data.data; // { items, count }
}

export async function getTask(id) {
  const response = await api.get(`/tasks/${id}`);
  return response.data.data;
}

export async function createTask(data) {
  const response = await api.post('/tasks', data);
  return response.data.data;
}

export async function updateTask(id, data) {
  const response = await api.put(`/tasks/${id}`, data);
  return response.data.data;
}

export async function updateTaskStatus(id, status) {
  const response = await api.patch(`/tasks/${id}/status`, { status });
  return response.data.data;
}

export async function deleteTask(id) {
  const response = await api.delete(`/tasks/${id}`);
  return response.data.data; // { id }
}

export async function getStats() {
  const response = await api.get('/dashboard/stats');
  return response.data.data;
}
