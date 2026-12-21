import { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { SPRINT_STATUSES, toInputDate } from '../constants.js';

export function SprintModal({
  isOpen,
  initialSprint,
  onClose,
  onSave,
  onDelete,
  submitting,
}) {
  const isEditing = Boolean(initialSprint?._id);
  const [form, setForm] = useState({
    name: '',
    goal: '',
    status: 'Planned',
    startDate: '',
    endDate: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialSprint) {
      setForm({
        name: initialSprint.name || '',
        goal: initialSprint.goal || '',
        status: initialSprint.status || 'Planned',
        startDate: toInputDate(initialSprint.startDate),
        endDate: toInputDate(initialSprint.endDate),
      });
    } else {
      const today = new Date();
      const twoWeeks = new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000);
      setForm({
        name: '',
        goal: '',
        status: 'Planned',
        startDate: toInputDate(today),
        endDate: toInputDate(twoWeeks),
      });
    }
    setErrors({});
    setServerError('');
    setConfirmDelete(false);
  }, [isOpen, initialSprint]);

  if (!isOpen) return null;

  function validate() {
    const nextErrors = {};
    if (form.name.trim().length < 2) {
      nextErrors.name = 'Sprint name must be at least 2 characters';
    }
    if (!form.startDate) {
      nextErrors.startDate = 'Start date is required';
    }
    if (!form.endDate) {
      nextErrors.endDate = 'End date is required';
    } else if (form.startDate && form.endDate < form.startDate) {
      nextErrors.endDate = 'End date must be on or after start date';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    try {
      await onSave({
        name: form.name.trim(),
        goal: form.goal.trim(),
        status: form.status,
        startDate: form.startDate,
        endDate: form.endDate,
      });
    } catch (err) {
      setServerError(err.message || 'Failed to save sprint');
    }
  }

  async function handleDelete() {
    setServerError('');
    try {
      await onDelete(initialSprint._id);
    } catch (err) {
      setServerError(err.message || 'Failed to delete sprint');
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="sprint-modal-title">
      <div className="modal-card">
        <header className="modal-header">
          <h2 id="sprint-modal-title" className="modal-title">
            {isEditing ? 'Edit Sprint' : 'Create Sprint'}
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            aria-label="Close modal"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {serverError && <div className="alert-error">{serverError}</div>}

            <div className="form-field">
              <label htmlFor="sprint-name" className="field-label">
                Sprint Name *
              </label>
              <input
                id="sprint-name"
                className="input-control"
                placeholder="e.g., Sprint 16 — Notifications"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="sprint-goal" className="field-label">
                Sprint Goal
              </label>
              <textarea
                id="sprint-goal"
                rows={2}
                className="textarea-control"
                placeholder="Key outcome or milestone for this sprint..."
                value={form.goal}
                onChange={(e) => setForm((f) => ({ ...f, goal: e.target.value }))}
              />
            </div>

            <div className="form-field">
              <label htmlFor="sprint-status" className="field-label">
                Status
              </label>
              <select
                id="sprint-status"
                className="select-control"
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
              >
                {SPRINT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row-2">
              <div className="form-field">
                <label htmlFor="sprint-start" className="field-label">
                  Start Date *
                </label>
                <input
                  id="sprint-start"
                  type="date"
                  className="input-control"
                  value={form.startDate}
                  onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                />
                {errors.startDate && <span className="field-error">{errors.startDate}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="sprint-end" className="field-label">
                  End Date *
                </label>
                <input
                  id="sprint-end"
                  type="date"
                  className="input-control"
                  value={form.endDate}
                  onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                />
                {errors.endDate && <span className="field-error">{errors.endDate}</span>}
              </div>
            </div>

            {isEditing && confirmDelete && (
              <div className="alert-error" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span>
                  Delete <strong>{initialSprint.name}</strong>? Any assigned issues will be safely
                  moved to Backlog.
                </span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={submitting}
                    onClick={handleDelete}
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setConfirmDelete(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          <footer className="modal-footer" style={{ justifyContent: 'space-between' }}>
            <div>
              {isEditing && !confirmDelete && (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 size={14} />
                  Delete Sprint
                </button>
              )}
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : isEditing ? 'Save Sprint' : 'Create Sprint'}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  );
}
