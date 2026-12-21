import { AlertTriangle, CheckCircle2, Flame, Layers } from 'lucide-react';

export function MetricsStrip({ metrics, loading }) {
  const byStatus = metrics?.byStatus || {};
  const totalIssues = metrics?.totalIssues ?? 0;
  const completionRate = metrics?.completionRate ?? 0;
  const blockedCount = byStatus.Blocked ?? 0;
  const inProgressCount = byStatus['In Progress'] ?? 0;
  const todoCount = byStatus.Todo ?? 0;
  const totalPoints = metrics?.totalPoints ?? 0;
  const completedPoints = metrics?.completedPoints ?? 0;

  return (
    <section className="metrics-grid" aria-label="Sprint metrics">
      <div className="metric-card">
        <div className="metric-label">
          <span>Total Issues</span>
          <Layers size={15} />
        </div>
        <div className="metric-value">{loading ? '—' : totalIssues}</div>
        <div className="metric-sub">
          {todoCount} Todo · {inProgressCount} In Progress
        </div>
      </div>

      <div className="metric-card">
        <div className="metric-label">
          <span>Completion</span>
          <CheckCircle2 size={15} color="#059669" />
        </div>
        <div className="metric-value">{loading ? '—' : `${completionRate}%`}</div>
        <div className="progress-track" aria-hidden="true">
          <div className="progress-fill" style={{ width: `${completionRate}%` }} />
        </div>
      </div>

      <div className="metric-card">
        <div className="metric-label">
          <span>Active Blockers</span>
          <AlertTriangle size={15} color={blockedCount > 0 ? '#dc2626' : '#64748b'} />
        </div>
        <div
          className="metric-value"
          style={{ color: blockedCount > 0 ? 'var(--danger)' : 'var(--text)' }}
        >
          {loading ? '—' : blockedCount}
        </div>
        <div className="metric-sub">
          {blockedCount > 0 ? 'Requires team attention' : 'No blocked work'}
        </div>
      </div>

      <div className="metric-card">
        <div className="metric-label">
          <span>Story Points</span>
          <Flame size={15} color="#4f46e5" />
        </div>
        <div className="metric-value">
          {loading ? '—' : `${completedPoints} / ${totalPoints}`}
        </div>
        <div className="metric-sub">Points completed in scope</div>
      </div>
    </section>
  );
}
