import mongoose from 'mongoose';
import { TASK_TYPES, CATEGORIES, PRIORITIES, STATUSES } from '../utils/constants.js';

const enumOf = (values, label) => ({
  values,
  message: `${label} must be one of: ${values.join(', ')}`,
});

// The enum fields below are also "required": Mongoose skips the enum check for null,
// so without it a request like { status: null } would be saved.
// The default still applies when the field is simply left out.
const required = (label) => [true, `${label} is required`];

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
      default: '',
    },
    type: {
      type: String,
      required: required('Type'),
      enum: enumOf(TASK_TYPES, 'Type'),
      default: 'Task',
    },
    category: {
      type: String,
      required: required('Category'),
      enum: enumOf(CATEGORIES, 'Category'),
      default: 'General',
    },
    priority: {
      type: String,
      required: required('Priority'),
      enum: enumOf(PRIORITIES, 'Priority'),
      default: 'Medium',
    },
    status: {
      type: String,
      required: required('Status'),
      enum: enumOf(STATUSES, 'Status'),
      default: 'Open',
    },
    assignedTo: {
      type: String,
      trim: true,
      maxlength: [80, 'Assigned person cannot exceed 80 characters'],
      default: '',
    },
    // Set by the controller when status becomes "Resolved", cleared when reopened.
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

taskSchema.index({ status: 1 });
taskSchema.index({ priority: 1 });
taskSchema.index({ category: 1 });

const Task = mongoose.model('Task', taskSchema);
export default Task;
