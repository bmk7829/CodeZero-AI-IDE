import { AlertCircle, MessageSquare, User } from 'lucide-react';
import { ISSUE_STATUSES, PRIORITY_BADGE_CLASS } from '../constants.js';

export function IssueCard({ issue, onSelectIssue, onQuickStatusChange, showSprintLabel }) {
  const commentCount = (issue.activityLog || []).filter((item) => item.type === 'comment').length;

  return (
    <article
      className={`issue-card ${issue.status === 'Blocked' ? 'is-blocked' : ''}`}
      onClick={() => onSelectIssue(issue)}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectIssue(issue);
        }
      }}
    >
      <div className="issue-card-top">
        <span className={`badge ${PRIORITY_BADGE_CLASS[issue.priority] || ''}`}>
          {issue.priority}
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span className="points-pill">{issue.storyPoints ?? 0} pts</span>
          <select
            aria-label={`Change status for ${issue.title}`}
            className="quick-status-select"
            value={issue.status}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => {
              e.stopPropagation();
              onQuickStatusChange(issue, e.target.value);
            }}
          >
            {ISSUE_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
      </div>

      <h3 className="issue-title">{issue.title}</h3>

      {showSprintLabel && (
        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
          {issue.sprintId?.name || 'Backlog'}
        </div>
      )}

      {issue.status === 'Blocked' && issue.blockerReason && (
        <div className="issue-blocker-note">
          <AlertCircle size={13} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{issue.blockerReason}</span>
        </div>
      )}

      {issue.tags?.length > 0 && (
        <div className="tag-row">
          {issue.tags.map((tag) => (
            <span key={tag} className="tag-chip">
              #{tag}
            </span>
          ))}
        </div>
      )}

      <div className="issue-card-footer">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <User size={12} />
          {issue.assignee || 'Unassigned'}
        </span>

        {commentCount > 0 && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <MessageSquare size={12} />
            {commentCount}
          </span>
        )}
      </div>
    </article>
  );
}
