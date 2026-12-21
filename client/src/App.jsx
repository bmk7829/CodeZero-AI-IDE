import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api/client.js';
import { FilterBar } from './components/FilterBar.jsx';
import { Header } from './components/Header.jsx';
import { IssueBoard } from './components/IssueBoard.jsx';
import { IssueDrawer } from './components/IssueDrawer.jsx';
import { IssueList } from './components/IssueList.jsx';
import { IssueModal } from './components/IssueModal.jsx';
import { MetricsStrip } from './components/MetricsStrip.jsx';
import { SprintModal } from './components/SprintModal.jsx';
import { formatShortDate, SPRINT_STATUS_CLASS } from './constants.js';

const INITIAL_FILTERS = {
  q: '',
  status: '',
  priority: '',
  tag: '',
};

export default function App() {
  const [sprints, setSprints] = useState([]);
  const [selectedSprintId, setSelectedSprintId] = useState('all');
  const [hasInitializedSprint, setHasInitializedSprint] = useState(false);

  const [issues, setIssues] = useState([]);
  const [availableTags, setAvailableTags] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [viewMode, setViewMode] = useState('board');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');

  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [editingIssue, setEditingIssue] = useState(null);

  const [sprintModalOpen, setSprintModalOpen] = useState(false);
  const [editingSprint, setEditingSprint] = useState(null);

  const [selectedIssue, setSelectedIssue] = useState(null);
  const [pendingDrawerStatus, setPendingDrawerStatus] = useState(null);

  const [toasts, setToasts] = useState([]);

  const pushToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-1), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3500);
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    setLoading(true);
    setErrorBanner('');
    try {
      const sprintRes = await api.listSprints();
      const loadedSprints = sprintRes.data || [];
      setSprints(loadedSprints);

      let effectiveSprintId = selectedSprintId;
      if (!hasInitializedSprint) {
        const activeSprint = loadedSprints.find((s) => s.status === 'Active');
        if (activeSprint) {
          effectiveSprintId = activeSprint._id;
          setSelectedSprintId(activeSprint._id);
        }
        setHasInitializedSprint(true);
      }

      const [issuesRes, metricsRes] = await Promise.all([
        api.listIssues({
          sprintId: effectiveSprintId,
          status: filters.status,
          priority: filters.priority,
          tag: filters.tag,
          q: filters.q.trim(),
        }),
        api.getMetrics({
          sprintId: effectiveSprintId,
          q: filters.q.trim(),
        }),
      ]);

      setIssues(issuesRes.data || []);
      setAvailableTags(issuesRes.meta?.availableTags || []);
      setMetrics(metricsRes.data || null);

      setSelectedIssue((current) => {
        if (!current) return null;
        return (issuesRes.data || []).find((item) => item._id === current._id) || current;
      });
    } catch (err) {
      setErrorBanner(err.message || 'Unable to connect to SprintPulse API');
    } finally {
      setLoading(false);
    }
  }, [selectedSprintId, hasInitializedSprint, filters]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  const activeSprintObj = useMemo(
    () => sprints.find((s) => s._id === selectedSprintId) || null,
    [sprints, selectedSprintId]
  );

  function handleChangeFilter(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSaveIssue(payload) {
    setSubmitting(true);
    try {
      if (editingIssue?._id) {
        const res = await api.updateIssue(editingIssue._id, payload);
        setSelectedIssue((curr) => (curr?._id === editingIssue._id ? res.data : curr));
        pushToast('Issue updated');
      } else {
        await api.createIssue(payload);
        pushToast('Issue created');
      }
      setIssueModalOpen(false);
      setEditingIssue(null);
      await loadWorkspaceData();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickStatusChange(issue, nextStatus) {
    if (nextStatus === issue.status) return;

    if (nextStatus === 'Blocked' && !issue.blockerReason) {
      setSelectedIssue(issue);
      setPendingDrawerStatus('Blocked');
      pushToast('Add a blocker reason to move issue to Blocked');
      return;
    }

    await handleUpdateIssue(issue._id, { status: nextStatus });
  }

  async function handleUpdateIssue(id, patch) {
    setSubmitting(true);
    try {
      const res = await api.updateIssue(id, patch);
      setSelectedIssue(res.data);
      setPendingDrawerStatus(null);
      pushToast(`Issue updated to ${res.data.status}`);
      await loadWorkspaceData();
    } catch (err) {
      pushToast(err.message || 'Update failed', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddComment(id, body) {
    setSubmitting(true);
    try {
      const res = await api.addComment(id, body);
      setSelectedIssue(res.data);
      setIssues((prev) => prev.map((item) => (item._id === id ? res.data : item)));
      pushToast('Comment added');
    } catch (err) {
      pushToast(err.message || 'Failed to add comment', 'error');
      throw err;
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteIssue(id) {
    setSubmitting(true);
    try {
      await api.deleteIssue(id);
      setSelectedIssue(null);
      pushToast('Issue deleted');
      await loadWorkspaceData();
    } catch (err) {
      pushToast(err.message || 'Failed to delete issue', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveSprint(payload) {
    setSubmitting(true);
    try {
      if (editingSprint?._id) {
        await api.updateSprint(editingSprint._id, payload);
        pushToast('Sprint updated');
      } else {
        const res = await api.createSprint(payload);
        setSelectedSprintId(res.data._id);
        pushToast('Sprint created');
      }
      setSprintModalOpen(false);
      setEditingSprint(null);
      await loadWorkspaceData();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteSprint(id) {
    setSubmitting(true);
    try {
      const res = await api.deleteSprint(id);
      setSelectedSprintId('all');
      setSprintModalOpen(false);
      setEditingSprint(null);
      const moved = res.data?.unassignedCount || 0;
      pushToast(
        moved > 0
          ? `Sprint deleted (${moved} issue${moved === 1 ? '' : 's'} moved to Backlog)`
          : 'Sprint deleted'
      );
      await loadWorkspaceData();
    } finally {
      setSubmitting(false);
    }
  }

  const hasActiveFilters = Boolean(
    filters.q || filters.status || filters.priority || filters.tag
  );

  return (
    <div className="app-shell">
      <Header
        sprints={sprints}
        selectedSprintId={selectedSprintId}
        onSelectSprint={setSelectedSprintId}
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        onNewIssue={() => {
          setEditingIssue(null);
          setIssueModalOpen(true);
        }}
        onNewSprint={() => {
          setEditingSprint(null);
          setSprintModalOpen(true);
        }}
        onEditSprint={() => {
          if (activeSprintObj) {
            setEditingSprint(activeSprintObj);
            setSprintModalOpen(true);
          }
        }}
      />

      <main className="main-container">
        {errorBanner && (
          <div className="alert-error" role="alert">
            <strong>Connection Error:</strong> {errorBanner}
          </div>
        )}

        {activeSprintObj && (
          <section className="sprint-banner" aria-label="Selected sprint details">
            <div className="sprint-banner-meta">
              <span className={`badge ${SPRINT_STATUS_CLASS[activeSprintObj.status] || ''}`}>
                {activeSprintObj.status}
              </span>
              <strong>{activeSprintObj.name}</strong>
              {activeSprintObj.goal && (
                <span className="sprint-goal-text">— {activeSprintObj.goal}</span>
              )}
            </div>
            <span className="sprint-dates">
              {formatShortDate(activeSprintObj.startDate)} – {formatShortDate(activeSprintObj.endDate)}
            </span>
          </section>
        )}

        <MetricsStrip metrics={metrics} loading={loading && !metrics} />

        <FilterBar
          filters={filters}
          availableTags={availableTags}
          onChangeFilter={handleChangeFilter}
          onClearFilters={() => setFilters(INITIAL_FILTERS)}
          totalCount={issues.length}
        />

        {loading && issues.length === 0 ? (
          <div className="empty-state">Loading issues from MongoDB...</div>
        ) : issues.length === 0 ? (
          <div className="empty-state">
            <h3 style={{ margin: '0 0 6px', color: 'var(--text)' }}>No issues found</h3>
            <p style={{ margin: '0 0 14px' }}>
              {hasActiveFilters
                ? 'Try clearing or adjusting your active search and filter criteria.'
                : 'Create a new issue to start tracking sprint progress.'}
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setFilters(INITIAL_FILTERS)}
              >
                Clear Filters
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setEditingIssue(null);
                  setIssueModalOpen(true);
                }}
              >
                Create Issue
              </button>
            )}
          </div>
        ) : viewMode === 'board' ? (
          <IssueBoard
            issues={issues}
            onSelectIssue={(issue) => {
              setPendingDrawerStatus(null);
              setSelectedIssue(issue);
            }}
            onQuickStatusChange={handleQuickStatusChange}
            showSprintLabel={selectedSprintId === 'all'}
          />
        ) : (
          <IssueList
            issues={issues}
            onSelectIssue={(issue) => {
              setPendingDrawerStatus(null);
              setSelectedIssue(issue);
            }}
            onQuickStatusChange={handleQuickStatusChange}
          />
        )}
      </main>

      <IssueModal
        isOpen={issueModalOpen}
        initialIssue={editingIssue}
        sprints={sprints}
        defaultSprintId={selectedSprintId}
        onClose={() => {
          setIssueModalOpen(false);
          setEditingIssue(null);
        }}
        onSave={handleSaveIssue}
        submitting={submitting}
      />

      <SprintModal
        isOpen={sprintModalOpen}
        initialSprint={editingSprint}
        onClose={() => {
          setSprintModalOpen(false);
          setEditingSprint(null);
        }}
        onSave={handleSaveSprint}
        onDelete={handleDeleteSprint}
        submitting={submitting}
      />

      <IssueDrawer
        issue={selectedIssue}
        pendingStatus={pendingDrawerStatus}
        onClose={() => {
          setSelectedIssue(null);
          setPendingDrawerStatus(null);
        }}
        onUpdateIssue={handleUpdateIssue}
        onAddComment={handleAddComment}
        onDeleteIssue={handleDeleteIssue}
        onOpenEditModal={(issue) => {
          setEditingIssue(issue);
          setIssueModalOpen(true);
        }}
        submitting={submitting}
      />

      {toasts.length > 0 && (
        <div className="toast-stack" aria-live="polite">
          {toasts.map((toast) => (
            <div key={toast.id} className={`toast ${toast.type === 'error' ? 'is-error' : ''}`}>
              {toast.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
