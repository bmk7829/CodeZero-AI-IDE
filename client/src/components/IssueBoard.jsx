import { ISSUE_STATUSES, STATUS_DOT_CLASS } from '../constants.js';
import { IssueCard } from './IssueCard.jsx';

export function IssueBoard({
  issues,
  onSelectIssue,
  onQuickStatusChange,
  showSprintLabel,
}) {
  return (
    <div className="board-grid" role="region" aria-label="Kanban issue board">
      {ISSUE_STATUSES.map((status) => {
        const columnIssues = issues.filter((issue) => issue.status === status);
        return (
          <section key={status} className="board-column" aria-label={`${status} column`}>
            <header className="column-header">
              <div className="column-title-wrap">
                <span className={`status-dot ${STATUS_DOT_CLASS[status] || ''}`} />
                <span>{status}</span>
              </div>
              <span className="column-count">{columnIssues.length}</span>
            </header>

            {columnIssues.length === 0 ? (
              <div className="column-empty">No {status.toLowerCase()} issues</div>
            ) : (
              columnIssues.map((issue) => (
                <IssueCard
                  key={issue._id}
                  issue={issue}
                  onSelectIssue={onSelectIssue}
                  onQuickStatusChange={onQuickStatusChange}
                  showSprintLabel={showSprintLabel}
                />
              ))
            )}
          </section>
        );
      })}
    </div>
  );
}
