import { useEffect, useState } from 'react';
import { AlertCircle, Edit3, MessageSquarePlus, Trash2, X } from 'lucide-react';
import {
  formatDateTime,
  ISSUE_STATUSES,
  PRIORITY_BADGE_CLASS,
} from '../constants.js';

export function IssueDrawer({
  issue,
  pendingStatus,
  onClose,
  onUpdateIssue,
  onAddComment,
  onDeleteIssue,
  onOpenEditModal,
  submitting,
}) {
  const [statusChoice, setStatusChoice] = useState('Todo');
  const [blockerReason, setBlockerReason] = useState('');
  const [blockerError, setBlockerError] = useState('');
  const [commentText, setCommentText] = useState('');
  const [commentActor, setCommentActor] = useState('Team Member');
  const [commentError, setCommentError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const issueId = issue?._id;
  const issueStatus = issue?.status;
  const issueBlockerReason = issue?.blockerReason;

  useEffect(() => {
    if (!issueId) return;
    setCommentText('');
    setCommentError('');
    setConfirmDelete(false);
  }, [issueId]);

  useEffect(() => {
    if (!issueId) return;
    setStatusChoice(pendingStatus || issueStatus);
    setBlockerReason(issueBlockerReason || '');
    setBlockerError('');
  }, [issueId, issueStatus, issueBlockerReason, pendingStatus]);

  if (!issue) return null;

  const needsBlockerPrompt =
    statusChoice === 'Blocked' && (issue.status !== 'Blocked' || pendingStatus === 'Blocked');

  async function handleStatusSelect(nextStatus) {
    setStatusChoice(nextStatus);
    setBlockerError('');

    if (nextStatus === 'Blocked') {
      return;
    }

    if (nextStatus !== issue.status) {
      await onUpdateIssue(issue._id, { status: nextStatus, actor: commentActor || 'Team Member' });
    }
  }

  async function handleConfirmBlocked(e) {
    e.preventDefault();
    if (blockerReason.trim().length < 3) {
      setBlockerError('Please enter a blocker reason (at least 3 characters).');
      return;
    }
    setBlockerError('');
    await onUpdateIssue(issue._id, {
      status: 'Blocked',
      blockerReason: blockerReason.trim(),
      actor: commentActor || 'Team Member',
    });
  }

  async function handlePostComment(e) {
    e.preventDefault();
    if (!commentText.trim()) {
      setCommentError('Comment cannot be empty.');
      return;
    }
    setCommentError('');
    await onAddComment(issue._id, {
      message: commentText.trim(),
      actor: commentActor.trim() || 'Team Member',
    });
    setCommentText('');
  }

  const orderedLogs = [...(issue.activityLog || [])].reverse();

  return (
    <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Issue details">
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <header className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className={`badge ${PRIORITY_BADGE_CLASS[issue.priority] || ''}`}>
              {issue.priority}
            </span>
            <span className="points-pill">{issue.storyPoints ?? 0} pts</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onOpenEditModal(issue)}
            >
              <Edit3 size={14} />
              Edit
            </button>
            {!confirmDelete && (
              <button
                type="button"
                className="btn btn-danger btn-icon"
                title="Delete issue"
                aria-label="Delete issue"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 size={15} />
              </button>
            )}
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              aria-label="Close drawer"
              onClick={onClose}
            >
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="modal-body" style={{ flex: 1 }}>
          {confirmDelete && (
            <div className="alert-error" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <span>Permanently delete this issue and its activity history?</span>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={submitting}
                  onClick={() => onDeleteIssue(issue._id)}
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

          <div>
            <h2 style={{ margin: '0 0 6px', fontSize: '18px', lineHeight: 1.35 }}>
              {issue.title}
            </h2>
            <p style={{ margin: 0, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>
              {issue.description || 'No description provided.'}
            </p>
          </div>

          <div className="form-field">
            <label htmlFor="drawer-status" className="field-label">
              Workflow Status
            </label>
            <select
              id="drawer-status"
              className="select-control"
              value={statusChoice}
              disabled={submitting}
              onChange={(e) => handleStatusSelect(e.target.value)}
            >
              {ISSUE_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          {needsBlockerPrompt && (
            <form
              onSubmit={handleConfirmBlocked}
              style={{
                background: 'var(--danger-soft)',
                border: '1px solid var(--danger-border)',
                borderRadius: 'var(--radius-md)',
                padding: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <label htmlFor="drawer-blocker" className="field-label" style={{ color: '#991b1b' }}>
                Blocker Reason Required *
              </label>
              <input
                id="drawer-blocker"
                className="input-control"
                placeholder="Explain what is blocking this issue..."
                value={blockerReason}
                onChange={(e) => setBlockerReason(e.target.value)}
              />
              {blockerError && <span className="field-error">{blockerError}</span>}
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="submit" className="btn btn-danger" disabled={submitting}>
                  Save Blocked Status
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setStatusChoice(issue.status);
                    setBlockerError('');
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {issue.status === 'Blocked' && issue.blockerReason && !needsBlockerPrompt && (
            <div className="issue-blocker-note">
              <AlertCircle size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Blocked:</strong> {issue.blockerReason}
              </div>
            </div>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: '10px',
              background: 'var(--surface-muted)',
              padding: '12px',
              borderRadius: 'var(--radius-md)',
              fontSize: '12.5px',
            }}
          >
            <div>
              <div style={{ color: 'var(--text-muted)' }}>Sprint</div>
              <strong>{issue.sprintId?.name || 'Backlog'}</strong>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)' }}>Assignee</div>
              <strong>{issue.assignee || 'Unassigned'}</strong>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)' }}>Created</div>
              <span>{formatDateTime(issue.createdAt)}</span>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)' }}>Last Updated</div>
              <span>{formatDateTime(issue.updatedAt)}</span>
            </div>
          </div>

          {issue.tags?.length > 0 && (
            <div className="tag-row">
              {issue.tags.map((tag) => (
                <span key={tag} className="tag-chip">
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '4px 0' }} />

          <form onSubmit={handlePostComment} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="field-label">Add Comment</span>
              <input
                aria-label="Your name"
                className="input-control"
                style={{ width: '160px', padding: '4px 8px', fontSize: '12px' }}
                placeholder="Your name"
                value={commentActor}
                onChange={(e) => setCommentActor(e.target.value)}
              />
            </div>
            <textarea
              rows={2}
              className="textarea-control"
              placeholder="Write a status update, handoff note, or investigation finding..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
            />
            {commentError && <span className="field-error">{commentError}</span>}
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <MessageSquarePlus size={14} />
                Post Comment
              </button>
            </div>
          </form>

          <div>
            <h3 style={{ margin: '0 0 10px', fontSize: '13.5px', fontWeight: 700 }}>
              Activity Audit Trail ({orderedLogs.length})
            </h3>
            <div className="activity-list">
              {orderedLogs.map((entry) => (
                <div
                  key={entry._id || `${entry.createdAt}-${entry.message}`}
                  className={`activity-item ${entry.type === 'comment' ? 'is-comment' : ''}`}
                >
                  <div className="activity-meta">
                    <strong>{entry.actor || 'Team Member'}</strong> · {formatDateTime(entry.createdAt)}
                  </div>
                  <div>{entry.message}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
