import { RotateCcw, Search } from 'lucide-react';
import { ISSUE_PRIORITIES, ISSUE_STATUSES } from '../constants.js';

export function FilterBar({
  filters,
  availableTags,
  onChangeFilter,
  onClearFilters,
  totalCount,
}) {
  const hasActiveFilters = Boolean(
    filters.q || filters.status || filters.priority || filters.tag
  );

  return (
    <section className="filter-bar" aria-label="Issue filters">
      <div className="search-box">
        <Search size={15} className="search-icon" />
        <input
          type="search"
          className="input-control search-input"
          placeholder="Search by title, description, assignee, or tag..."
          aria-label="Search issues"
          value={filters.q}
          onChange={(e) => onChangeFilter('q', e.target.value)}
        />
      </div>

      <select
        aria-label="Filter by status"
        className="select-control"
        value={filters.status}
        onChange={(e) => onChangeFilter('status', e.target.value)}
      >
        <option value="">All Statuses</option>
        {ISSUE_STATUSES.map((status) => (
          <option key={status} value={status}>
            {status}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter by priority"
        className="select-control"
        value={filters.priority}
        onChange={(e) => onChangeFilter('priority', e.target.value)}
      >
        <option value="">All Priorities</option>
        {ISSUE_PRIORITIES.map((priority) => (
          <option key={priority} value={priority}>
            {priority}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter by tag"
        className="select-control"
        value={filters.tag}
        onChange={(e) => onChangeFilter('tag', e.target.value)}
      >
        <option value="">All Tags</option>
        {availableTags.map((tag) => (
          <option key={tag} value={tag}>
            #{tag}
          </option>
        ))}
      </select>

      <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginLeft: 'auto' }}>
        {totalCount} {totalCount === 1 ? 'issue' : 'issues'}
      </span>

      {hasActiveFilters && (
        <button type="button" className="btn btn-ghost" onClick={onClearFilters}>
          <RotateCcw size={14} />
          Clear
        </button>
      )}
    </section>
  );
}
