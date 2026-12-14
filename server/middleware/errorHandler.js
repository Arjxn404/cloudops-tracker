import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';

// Turns any error into a status code, a message and (optionally) field details.
function normalize(err) {
  // Our own errors thrown from controllers/middleware
  if (err instanceof ApiError) {
    return { status: err.statusCode, message: err.message, details: err.details };
  }

  // Schema validation failed, e.g. missing title or an unknown priority
  if (err instanceof mongoose.Error.ValidationError) {
    const details = {};
    for (const [field, fieldError] of Object.entries(err.errors)) {
      details[field] = fieldError.message;
    }
    return { status: 400, message: 'Validation failed', details };
  }

  // A value could not be converted to the schema type, e.g. a bad ObjectId
  if (err instanceof mongoose.Error.CastError) {
    return { status: 400, message: `Invalid value for ${err.path}` };
  }

  // save() found no document to update: it was deleted after we loaded it
  // (e.g. a DELETE landing between findById and save in an update handler)
  if (err instanceof mongoose.Error.DocumentNotFoundError) {
    // Mongoose only puts the model name in the message: '... on model "Task"'
    const model = /on model "([^"]+)"/.exec(err.message)?.[1] || 'Resource';
    return { status: 404, message: `${model} not found` };
  }

  // Unique index violation
  if (err.code === 11000) {
    return { status: 409, message: 'Duplicate value', details: err.keyValue };
  }

  // express.json() could not parse the request body
  if (err.type === 'entity.parse.failed') {
    return { status: 400, message: 'Malformed JSON in request body' };
  }

  // Other client errors raised by Express/body-parser (e.g. 413 body too large)
  const status = err.statusCode || err.status;
  if (status >= 400 && status < 500) {
    return { status, message: err.message };
  }

  return { status: 500, message: err.message || 'Internal server error' };
}

// Central error handler: Express recognises it by its 4 arguments.
// eslint-disable-next-line no-unused-vars
export default function errorHandler(err, req, res, next) {
  const { status, message, details } = normalize(err);

  if (status >= 500) {
    console.error(err);
  }

  const hideMessage = status >= 500 && process.env.NODE_ENV === 'production';
  const error = { message: hideMessage ? 'Internal server error' : message };
  if (details) error.details = details;

  res.status(status).json({ success: false, error });
}
