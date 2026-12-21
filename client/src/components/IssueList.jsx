import { AlertCircle } from 'lucide-react';
import { formatDateTime, ISSUE_STATUSES, PRIORITY_BADGE_CLASS } from '../constants.js';

export function IssueList({ issues, onSelectIssue, onQuickStatusChange }) {
  return (
    <div className="table-card">
      <table className="issue-table">
        <thead>
          <tr>
            <th>Issue</th>
            <th>Status</th>
            <th>Priority</th>
            <th>Assignee</th>
            <th>Sprint</th>
            <th>Points</th>
            <th>Updated</th>
          </tr>
        </thead>
        <tbody>
          {issues.map((issue) => (
            <tr key={issue._id} onClick={() => onSelectIssue(issue)}>
              <td>
                <div style={{ fontWeight: 600 }}>{issue.title}</div>
                {issue.status === 'Blocked' && issue.blockerReason && (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      marginTop: '4px',
                      fontSize: '12px',
                      color: 'var(--danger)',
                    }}
                  >
                    <AlertCircle size={12} />
                    {issue.blockerReason}
                  </div>
                )}
              </td>
              <td onClick={(e) => e.stopPropagation()}>
                <select
                  aria-label={`Status for ${issue.title}`}
                  className="select-control"
                  style={{ padding: '4px 8px', fontSize: '12.5px' }}
                  value={issue.status}
                  onChange={(e) => onQuickStatusChange(issue, e.target.value)}
                >
                  {ISSUE_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </td>
              <td>
                <span className={`badge ${PRIORITY_BADGE_CLASS[issue.priority] || ''}`}>
                  {issue.priority}
                </span>
              </td>
              <td>{issue.assignee || 'Unassigned'}</td>
              <td style={{ color: 'var(--text-secondary)' }}>
                {issue.sprintId?.name || 'Backlog'}
              </td>
              <td>
                <span className="points-pill">{issue.storyPoints ?? 0}</span>
              </td>
              <td style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                {formatDateTime(issue.updatedAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
