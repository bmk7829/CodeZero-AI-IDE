import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ISSUE_PRIORITIES, ISSUE_STATUSES } from '../constants.js';

export function IssueModal({
  isOpen,
  initialIssue,
  sprints,
  defaultSprintId,
  onClose,
  onSave,
  submitting,
}) {
  const isEditing = Boolean(initialIssue?._id);

  const [form, setForm] = useState({
    title: '',
    description: '',
    status: 'Todo',
    priority: 'Medium',
    storyPoints: 3,
    assignee: '',
    sprintId: '',
    tagsInput: '',
    blockerReason: '',
    actor: 'Team Member',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (initialIssue) {
      setForm({
        title: initialIssue.title || '',
        description: initialIssue.description || '',
        status: initialIssue.status || 'Todo',
        priority: initialIssue.priority || 'Medium',
        storyPoints: initialIssue.storyPoints ?? 3,
        assignee: initialIssue.assignee === 'Unassigned' ? '' : initialIssue.assignee || '',
        sprintId: initialIssue.sprintId?._id || initialIssue.sprintId || '',
        tagsInput: (initialIssue.tags || []).join(', '),
        blockerReason: initialIssue.blockerReason || '',
        actor: 'Team Member',
      });
    } else {
      const initialSprint =
        defaultSprintId && defaultSprintId !== 'all' && defaultSprintId !== 'backlog'
          ? defaultSprintId
          : '';
      setForm({
        title: '',
        description: '',
        status: 'Todo',
        priority: 'Medium',
        storyPoints: 3,
        assignee: '',
        sprintId: initialSprint,
        tagsInput: '',
        blockerReason: '',
        actor: 'Team Member',
      });
    }
    setErrors({});
    setServerError('');
  }, [isOpen, initialIssue, defaultSprintId]);

  if (!isOpen) return null;

  function validate() {
    const nextErrors = {};
    if (form.title.trim().length < 3) {
      nextErrors.title = 'Title must be at least 3 characters';
    }
    const pts = Number(form.storyPoints);
    if (!Number.isInteger(pts) || pts < 0 || pts > 100) {
      nextErrors.storyPoints = 'Story points must be a whole number between 0 and 100';
    }
    if (form.status === 'Blocked' && form.blockerReason.trim().length < 3) {
      nextErrors.blockerReason =
        'Blocker reason (at least 3 characters) is required when status is Blocked';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    const tags = form.tagsInput
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 8);

    try {
      await onSave({
        title: form.title.trim(),
        description: form.description.trim(),
        status: form.status,
        priority: form.priority,
        storyPoints: Number(form.storyPoints),
        assignee: form.assignee.trim() || 'Unassigned',
        sprintId: form.sprintId || null,
        tags,
        blockerReason: form.status === 'Blocked' ? form.blockerReason.trim() : '',
        actor: form.actor.trim() || 'Team Member',
      });
    } catch (err) {
      setServerError(err.message || 'Failed to save issue');
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="issue-modal-title">
      <div className="modal-card">
        <header className="modal-header">
          <h2 id="issue-modal-title" className="modal-title">
            {isEditing ? 'Edit Issue' : 'Create New Issue'}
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
              <label htmlFor="issue-title" className="field-label">
                Title *
              </label>
              <input
                id="issue-title"
                className="input-control"
                placeholder="e.g., Add retry limit to payment webhook consumer"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
              {errors.title && <span className="field-error">{errors.title}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="issue-description" className="field-label">
                Description
              </label>
              <textarea
                id="issue-description"
                rows={3}
                className="textarea-control"
                placeholder="Acceptance criteria, reproduction steps, or context..."
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>

            <div className="form-row-2">
              <div className="form-field">
                <label htmlFor="issue-status" className="field-label">
                  Status
                </label>
                <select
                  id="issue-status"
                  className="select-control"
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                >
                  {ISSUE_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="issue-priority" className="field-label">
                  Priority
                </label>
                <select
                  id="issue-priority"
                  className="select-control"
                  value={form.priority}
                  onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                >
                  {ISSUE_PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {form.status === 'Blocked' && (
              <div className="form-field">
                <label htmlFor="issue-blocker" className="field-label" style={{ color: 'var(--danger)' }}>
                  Blocker Reason *
                </label>
                <input
                  id="issue-blocker"
                  className="input-control"
                  placeholder="Describe what is blocking progress..."
                  value={form.blockerReason}
                  onChange={(e) => setForm((f) => ({ ...f, blockerReason: e.target.value }))}
                />
                {errors.blockerReason && (
                  <span className="field-error">{errors.blockerReason}</span>
                )}
              </div>
            )}

            <div className="form-row-2">
              <div className="form-field">
                <label htmlFor="issue-sprint" className="field-label">
                  Sprint
                </label>
                <select
                  id="issue-sprint"
                  className="select-control"
                  value={form.sprintId}
                  onChange={(e) => setForm((f) => ({ ...f, sprintId: e.target.value }))}
                >
                  <option value="">Backlog (Unassigned)</option>
                  {sprints.map((sprint) => (
                    <option key={sprint._id} value={sprint._id}>
                      {sprint.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="issue-points" className="field-label">
                  Story Points
                </label>
                <input
                  id="issue-points"
                  type="number"
                  min={0}
                  max={100}
                  className="input-control"
                  value={form.storyPoints}
                  onChange={(e) => setForm((f) => ({ ...f, storyPoints: e.target.value }))}
                />
                {errors.storyPoints && <span className="field-error">{errors.storyPoints}</span>}
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-field">
                <label htmlFor="issue-assignee" className="field-label">
                  Assignee
                </label>
                <input
                  id="issue-assignee"
                  className="input-control"
                  placeholder="e.g., Amina Patel"
                  value={form.assignee}
                  onChange={(e) => setForm((f) => ({ ...f, assignee: e.target.value }))}
                />
              </div>

              <div className="form-field">
                <label htmlFor="issue-tags" className="field-label">
                  Tags (comma-separated)
                </label>
                <input
                  id="issue-tags"
                  className="input-control"
                  placeholder="backend, security, api"
                  value={form.tagsInput}
                  onChange={(e) => setForm((f) => ({ ...f, tagsInput: e.target.value }))}
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="issue-actor" className="field-label">
                Updated By (for Audit Log)
              </label>
              <input
                id="issue-actor"
                className="input-control"
                value={form.actor}
                onChange={(e) => setForm((f) => ({ ...f, actor: e.target.value }))}
              />
            </div>
          </div>

          <footer className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Issue'}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
