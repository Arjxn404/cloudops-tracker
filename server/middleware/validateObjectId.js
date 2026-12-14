import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';

// Rejects ids that are not valid MongoDB ObjectIds (e.g. /api/tasks/abc)
// before they reach the database.
export default function validateObjectId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return next(new ApiError(400, 'Invalid task id'));
  }
  next();
}
