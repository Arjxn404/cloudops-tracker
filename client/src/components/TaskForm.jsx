import { useState } from 'react';
import { CATEGORIES, LIMITS, PRIORITIES, STATUSES, TYPES } from '../constants.js';

const EMPTY_TASK = {
  title: '',
  description: '',
  type: 'Task',
  category: 'General',
  priority: 'Medium',
  status: 'Open',
  assignedTo: '',
};

// Same rules as the Mongoose schema, so most mistakes are caught before any request.
function validate(values) {
  const errors = {};
  const title = values.title.trim();
  if (!title) errors.title = 'Title is required';
  else if (title.length < LIMITS.titleMin) errors.title = `Title must be at least ${LIMITS.titleMin} characters`;
  else if (title.length > LIMITS.titleMax) errors.title = `Title cannot exceed ${LIMITS.titleMax} characters`;
  if (values.description.trim().length > LIMITS.descriptionMax) {
    errors.description = `Description cannot exceed ${LIMITS.descriptionMax} characters`;
  }
  if (values.assignedTo.trim().length > LIMITS.assignedToMax) {
    errors.assignedTo = `Assigned person cannot exceed ${LIMITS.assignedToMax} characters`;
  }
  return errors;
}

// Picks only the editable fields from a task loaded from the API.
function toFormValues(task) {
  if (!task) return EMPTY_TASK;
  return Object.fromEntries(Object.keys(EMPTY_TASK).map((key) => [key, task[key] ?? EMPTY_TASK[key]]));
}

// Shared form for creating and editing.
// `onSubmit(values)` must return a promise; if it rejects, the error is shown in the form.
export default function TaskForm({ initialTask, submitLabel, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => toFormValues(initialTask));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    // Clear the error for a field as soon as the user edits it.
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const clientErrors = validate(values);
    setErrors(clientErrors);
    setFormError('');
    if (Object.keys(clientErrors).length > 0) return; // no request is sent

    setSaving(true);
    try {
      await onSubmit({
        ...values,
        title: values.title.trim(),
        description: values.description.trim(),
        assignedTo: values.assignedTo.trim(),
      });
    } catch (err) {
      // The server's field errors (err.details) go under the matching inputs.
      if (err.details) setErrors(err.details);
      setFormError(err.message);
      setSaving(false);
    }
  }

  // Props shared by every input: value, onChange and accessibility attributes.
  const fieldProps = (name) => ({
    id: `task-${name}`,
    name,
    value: values[name],
    onChange: handleChange,
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `task-${name}-error` : undefined,
  });

  const fieldError = (name) =>
    errors[name] && (
      <span id={`task-${name}-error`} className="field-error">
        {errors[name]}
      </span>
    );

  const select = (name, label, options) => (
    <div className="field">
      <label className="field-label" htmlFor={`task-${name}`}>
        {label}
      </label>
      <select {...fieldProps(name)}>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      {fieldError(name)}
    </div>
  );

  return (
    <form className="card task-form" onSubmit={handleSubmit} noValidate>
      {formError && (
        <div className="form-error" role="alert">
          {formError}
        </div>
      )}

      <div className="field">
        <label className="field-label" htmlFor="task-title">
          Title <span className="required">*</span>
        </label>
        <input type="text" autoComplete="off" placeholder="e.g. EC2 CPU alarm firing on api-prod" {...fieldProps('title')} />
        {fieldError('title')}
      </div>

      <div className="field">
        <label className="field-label" htmlFor="task-description">
          Description
        </label>
        <textarea rows={5} {...fieldProps('description')} />
        <span className="field-hint">
          {values.description.trim().length}/{LIMITS.descriptionMax}
        </span>
        {fieldError('description')}
      </div>

      <div className="form-grid">
        {select('type', 'Type', TYPES)}
        {select('category', 'Category', CATEGORIES)}
        {select('priority', 'Priority', PRIORITIES)}
        {select('status', 'Status', STATUSES)}
      </div>

      <div className="field">
        <label className="field-label" htmlFor="task-assignedTo">
          Assigned to
        </label>
        <input type="text" autoComplete="off" placeholder="Name of the engineer" {...fieldProps('assignedTo')} />
        {fieldError('assignedTo')}
      </div>

      <div className="form-actions">
        <button type="button" className="button" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        <button type="submit" className="button button-primary" disabled={saving}>
          {saving ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
