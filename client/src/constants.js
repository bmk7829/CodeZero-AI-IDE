export const ISSUE_STATUSES = ['Todo', 'In Progress', 'Blocked', 'Done'];
export const ISSUE_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const SPRINT_STATUSES = ['Planned', 'Active', 'Completed'];

export const STATUS_DOT_CLASS = {
  Todo: 'dot-todo',
  'In Progress': 'dot-in-progress',
  Blocked: 'dot-blocked',
  Done: 'dot-done',
};

export const PRIORITY_BADGE_CLASS = {
  Critical: 'badge-priority-critical',
  High: 'badge-priority-high',
  Medium: 'badge-priority-medium',
  Low: 'badge-priority-low',
};

export const SPRINT_STATUS_CLASS = {
  Active: 'badge-status-active',
  Planned: 'badge-status-planned',
  Completed: 'badge-status-completed',
};

export function formatShortDate(dateValue) {
  if (!dateValue) return '—';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(dateValue) {
  if (!dateValue) return '—';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toInputDate(dateValue) {
  if (!dateValue) return '';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}
