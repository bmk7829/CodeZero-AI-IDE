const API_BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiClientError extends Error {
  constructor(message, { status = 500, code = 'API_ERROR', details = [] } = {}) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.success) {
    const errorInfo = payload?.error || {};
    throw new ApiClientError(errorInfo.message || `Request failed (${response.status})`, {
      status: response.status,
      code: errorInfo.code || 'REQUEST_FAILED',
      details: errorInfo.details || [],
    });
  }

  return payload;
}

function buildQueryString(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  });
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

export const api = {
  getHealth: () => request('/health'),

  listSprints: () => request('/sprints'),
  createSprint: (data) =>
    request('/sprints', { method: 'POST', body: JSON.stringify(data) }),
  updateSprint: (id, data) =>
    request(`/sprints/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteSprint: (id) => request(`/sprints/${id}`, { method: 'DELETE' }),

  listIssues: (filters = {}) => request(`/issues${buildQueryString(filters)}`),
  getMetrics: (filters = {}) => request(`/issues/metrics${buildQueryString(filters)}`),
  getIssue: (id) => request(`/issues/${id}`),
  createIssue: (data) =>
    request('/issues', { method: 'POST', body: JSON.stringify(data) }),
  updateIssue: (id, data) =>
    request(`/issues/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  addComment: (id, data) =>
    request(`/issues/${id}/comments`, { method: 'POST', body: JSON.stringify(data) }),
  deleteIssue: (id) => request(`/issues/${id}`, { method: 'DELETE' }),
};
