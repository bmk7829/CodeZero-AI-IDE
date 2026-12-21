import { CalendarPlus, LayoutGrid, Layers, List, Plus, Settings2 } from 'lucide-react';

export function Header({
  sprints,
  selectedSprintId,
  onSelectSprint,
  viewMode,
  onChangeViewMode,
  onNewIssue,
  onNewSprint,
  onEditSprint,
}) {
  const canEditSelectedSprint =
    selectedSprintId !== 'all' && selectedSprintId !== 'backlog' && Boolean(selectedSprintId);

  return (
    <header className="top-header">
      <div className="header-inner">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <Layers size={18} />
          </span>
          <div>
            <h1 className="brand-title">SprintPulse</h1>
            <p className="brand-subtitle">Issue &amp; Sprint Operations Tracker</p>
          </div>
        </div>

        <div className="header-controls">
          <div className="sprint-selector-group">
            <select
              aria-label="Select sprint scope"
              className="sprint-select"
              value={selectedSprintId}
              onChange={(e) => onSelectSprint(e.target.value)}
            >
              <option value="all">All Sprints &amp; Backlog</option>
              <option value="backlog">Backlog (Unassigned)</option>
              {sprints.map((sprint) => (
                <option key={sprint._id} value={sprint._id}>
                  {sprint.name} ({sprint.status})
                </option>
              ))}
            </select>

            {canEditSelectedSprint && (
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                title="Edit selected sprint"
                aria-label="Edit selected sprint"
                onClick={onEditSprint}
              >
                <Settings2 size={16} />
              </button>
            )}

            <button
              type="button"
              className="btn btn-secondary"
              onClick={onNewSprint}
            >
              <CalendarPlus size={15} />
              New Sprint
            </button>
          </div>

          <div className="view-toggle" role="group" aria-label="View mode">
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'board' ? 'active' : ''}`}
              onClick={() => onChangeViewMode('board')}
            >
              <LayoutGrid size={15} />
              Board
            </button>
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => onChangeViewMode('list')}
            >
              <List size={15} />
              List
            </button>
          </div>

          <button type="button" className="btn btn-primary" onClick={onNewIssue}>
            <Plus size={16} />
            New Issue
          </button>
        </div>
      </div>
    </header>
  );
}
