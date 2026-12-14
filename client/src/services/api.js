import axios from 'axios';

// One configured axios instance for the whole app.
// In development VITE_API_URL is empty, so requests go to "/api" and the
// Vite dev server proxies them to Express on http://localhost:5000.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 10000,
});

const NETWORK_ERROR = 'Network error - is the API running?';

// Turn every failed request into a plain Error with:
//   message – the API's error message (or a network message)
//   status  – HTTP status code (0 when the server could not be reached)
//   details – field errors from validation, e.g. { title: 'Title is required' }
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const response = error.response;
    const apiError = response?.data?.error;

    const err = new Error(apiError?.message || NETWORK_ERROR);
    // If the body isn't our API's error shape (e.g. the proxy couldn't reach Express),
    // treat it as a network problem.
    err.status = apiError ? response.status : 0;
    err.details = apiError?.details || null;
    return Promise.reject(err);
  }
);

export default api;
