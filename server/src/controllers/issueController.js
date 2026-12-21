import { Issue, ISSUE_PRIORITIES, ISSUE_STATUSES } from '../models/Issue.js';
import { Sprint } from '../models/Sprint.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  commentSchema,
  createIssueSchema,
  issueQuerySchema,
  updateIssueSchema,
} from '../validators/issueValidator.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildIssueFilter(rawQuery, { includeStatusAndPriority = true } = {}) {
  const query = issueQuerySchema.parse(rawQuery);
  const filter = {};

  if (query.sprintId && query.sprintId !== 'all') {
    filter.sprintId = query.sprintId === 'backlog' ? null : query.sprintId;
  }

  if (includeStatusAndPriority) {
    if (query.status) filter.status = query.status;
    if (query.priority) filter.priority = query.priority;
    if (query.tag) filter.tags = query.tag.toLowerCase();
  }

  if (query.q) {
    const regex = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { assignee: regex }, { tags: regex }];
  }

  return filter;
}

async function ensureSprintExists(sprintId) {
  if (!sprintId) return null;
  const sprint = await Sprint.findById(sprintId).select('_id name').lean();
  if (!sprint) {
    throw new ApiError(404, 'Referenced sprint not found', 'SPRINT_NOT_FOUND');
  }
  return sprint;
}

export const listIssues = asyncHandler(async (req, res) => {
  const filter = buildIssueFilter(req.query);

  const [issues, availableTags] = await Promise.all([
    Issue.find(filter)
      .populate('sprintId', 'name status')
      .sort({ updatedAt: -1, createdAt: -1 })
      .lean(),
    Issue.distinct('tags'),
  ]);

  res.json({
    success: true,
    data: issues,
    meta: {
      total: issues.length,
      availableTags: availableTags.sort(),
    },
  });
});

export const getIssueMetrics = asyncHandler(async (req, res) => {
  const filter = buildIssueFilter(req.query, { includeStatusAndPriority: false });
  const issues = await Issue.find(filter).select('status priority storyPoints').lean();

  const byStatus = Object.fromEntries(ISSUE_STATUSES.map((s) => [s, 0]));
  const byPriority = Object.fromEntries(ISSUE_PRIORITIES.map((p) => [p, 0]));

  let totalPoints = 0;
  let completedPoints = 0;

  for (const issue of issues) {
    byStatus[issue.status] = (byStatus[issue.status] ?? 0) + 1;
    byPriority[issue.priority] = (byPriority[issue.priority] ?? 0) + 1;
    const pts = Number(issue.storyPoints) || 0;
    totalPoints += pts;
    if (issue.status === 'Done') {
      completedPoints += pts;
    }
  }

  const totalIssues = issues.length;
  const completionRate = totalIssues > 0 ? Math.round((byStatus.Done / totalIssues) * 100) : 0;

  res.json({
    success: true,
    data: {
      totalIssues,
      completionRate,
      totalPoints,
      completedPoints,
      byStatus,
      byPriority,
    },
  });
});

export const getIssueById = asyncHandler(async (req, res) => {
  const issue = await Issue.findById(req.params.id).populate('sprintId', 'name status').lean();
  if (!issue) {
    throw new ApiError(404, 'Issue not found', 'ISSUE_NOT_FOUND');
  }
  res.json({ success: true, data: issue });
});

export const createIssue = asyncHandler(async (req, res) => {
  const payload = createIssueSchema.parse(req.body);
  const { actor, ...fields } = payload;

  await ensureSprintExists(fields.sprintId);

  if (fields.status !== 'Blocked') {
    fields.blockerReason = '';
  }

  const initialLog = {
    type: 'created',
    message:
      fields.status === 'Blocked'
        ? `Created as Blocked ("${fields.blockerReason}") with ${fields.priority} priority`
        : `Created in ${fields.status} with ${fields.priority} priority`,
    actor,
  };

  const created = await Issue.create({
    ...fields,
    activityLog: [initialLog],
  });

  const populated = await Issue.findById(created._id).populate('sprintId', 'name status').lean();
  res.status(201).json({ success: true, data: populated });
});

export const updateIssue = asyncHandler(async (req, res) => {
  const payload = updateIssueSchema.parse(req.body);
  const { actor, ...updates } = payload;

  const issue = await Issue.findById(req.params.id).populate('sprintId', 'name status');
  if (!issue) {
    throw new ApiError(404, 'Issue not found', 'ISSUE_NOT_FOUND');
  }

  const nextStatus = updates.status ?? issue.status;
  const nextBlockerReason =
    updates.blockerReason !== undefined ? updates.blockerReason : issue.blockerReason;

  if (nextStatus === 'Blocked' && nextBlockerReason.trim().length < 3) {
    throw new ApiError(
      400,
      'A blocker reason (at least 3 characters) is required when status is Blocked',
      'VALIDATION_ERROR',
      [
        {
          path: 'blockerReason',
          message: 'A blocker reason (at least 3 characters) is required when status is Blocked',
        },
      ]
    );
  }

  let targetSprintName = null;
  if (updates.sprintId !== undefined) {
    const sprintDoc = await ensureSprintExists(updates.sprintId);
    targetSprintName = sprintDoc ? sprintDoc.name : 'Backlog';
  }

  const logsToAppend = [];

  if (updates.status && updates.status !== issue.status) {
    const suffix =
      updates.status === 'Blocked'
        ? ` — Reason: "${nextBlockerReason.trim()}"`
        : issue.status === 'Blocked'
          ? ' (blocker resolved)'
          : '';
    logsToAppend.push({
      type: 'status_change',
      message: `Moved from ${issue.status} to ${updates.status}${suffix}`,
      actor,
    });
  } else if (
    nextStatus === 'Blocked' &&
    updates.blockerReason !== undefined &&
    updates.blockerReason.trim() !== issue.blockerReason
  ) {
    logsToAppend.push({
      type: 'updated',
      message: `Updated blocker reason: "${updates.blockerReason.trim()}"`,
      actor,
    });
  }

  if (updates.priority && updates.priority !== issue.priority) {
    logsToAppend.push({
      type: 'updated',
      message: `Changed priority from ${issue.priority} to ${updates.priority}`,
      actor,
    });
  }

  if (updates.assignee !== undefined && updates.assignee !== issue.assignee) {
    logsToAppend.push({
      type: 'updated',
      message: `Reassigned from ${issue.assignee} to ${updates.assignee}`,
      actor,
    });
  }

  const previousSprintId = issue.sprintId ? String(issue.sprintId._id || issue.sprintId) : null;
  const incomingSprintId = updates.sprintId === undefined ? previousSprintId : updates.sprintId;
  if (updates.sprintId !== undefined && incomingSprintId !== previousSprintId) {
    logsToAppend.push({
      type: 'updated',
      message: `Moved to ${targetSprintName}`,
      actor,
    });
  }

  if (
    (updates.title && updates.title !== issue.title) ||
    (updates.description !== undefined && updates.description !== issue.description) ||
    (updates.storyPoints !== undefined && updates.storyPoints !== issue.storyPoints)
  ) {
    if (logsToAppend.length === 0) {
      logsToAppend.push({
        type: 'updated',
        message: 'Updated issue details',
        actor,
      });
    }
  }

  Object.assign(issue, updates);
  if (nextStatus !== 'Blocked') {
    issue.blockerReason = '';
  }
  if (logsToAppend.length > 0) {
    issue.activityLog.push(...logsToAppend);
  }

  await issue.save();
  await issue.populate('sprintId', 'name status');

  res.json({ success: true, data: issue });
});

export const addComment = asyncHandler(async (req, res) => {
  const { message, actor } = commentSchema.parse(req.body);
  const issue = await Issue.findById(req.params.id);

  if (!issue) {
    throw new ApiError(404, 'Issue not found', 'ISSUE_NOT_FOUND');
  }

  issue.activityLog.push({
    type: 'comment',
    message,
    actor,
  });

  await issue.save();
  await issue.populate('sprintId', 'name status');

  res.status(201).json({ success: true, data: issue });
});

export const deleteIssue = asyncHandler(async (req, res) => {
  const issue = await Issue.findByIdAndDelete(req.params.id);
  if (!issue) {
    throw new ApiError(404, 'Issue not found', 'ISSUE_NOT_FOUND');
  }
  res.json({ success: true, data: { deletedId: String(issue._id) } });
});
