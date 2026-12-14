// An error that carries the HTTP status code to send back.
// Throw it from a controller and the error handler turns it into a JSON response.
export default class ApiError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    if (details) this.details = details;
  }
}
