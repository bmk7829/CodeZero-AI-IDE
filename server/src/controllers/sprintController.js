import { Sprint } from '../models/Sprint.js';
import { Issue } from '../models/Issue.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createSprintSchema, updateSprintSchema } from '../validators/sprintValidator.js';

export const listSprints = asyncHandler(async (_req, res) => {
  const [sprints, stats] = await Promise.all([
    Sprint.find().sort({ startDate: -1, createdAt: -1 }).lean(),
    Issue.aggregate([
      { $match: { sprintId: { $ne: null } } },
      {
        $group: {
          _id: '$sprintId',
          issueCount: { $sum: 1 },
          doneCount: { $sum: { $cond: [{ $eq: ['$status', 'Done'] }, 1, 0] } },
          blockedCount: { $sum: { $cond: [{ $eq: ['$status', 'Blocked'] }, 1, 0] } },
          totalPoints: { $sum: '$storyPoints' },
          donePoints: { $sum: { $cond: [{ $eq: ['$status', 'Done'] }, '$storyPoints', 0] } },
        },
      },
    ]),
  ]);

  const statsMap = new Map(stats.map((item) => [String(item._id), item]));

  const enriched = sprints.map((sprint) => {
    const summary = statsMap.get(String(sprint._id));
    return {
      ...sprint,
      metrics: {
        issueCount: summary?.issueCount ?? 0,
        doneCount: summary?.doneCount ?? 0,
        blockedCount: summary?.blockedCount ?? 0,
        totalPoints: summary?.totalPoints ?? 0,
        donePoints: summary?.donePoints ?? 0,
      },
    };
  });

  res.json({ success: true, data: enriched });
});

export const createSprint = asyncHandler(async (req, res) => {
  const payload = createSprintSchema.parse(req.body);
  const sprint = await Sprint.create(payload);

  res.status(201).json({
    success: true,
    data: {
      ...sprint.toObject(),
      metrics: { issueCount: 0, doneCount: 0, blockedCount: 0, totalPoints: 0, donePoints: 0 },
    },
  });
});

export const updateSprint = asyncHandler(async (req, res) => {
  const payload = updateSprintSchema.parse(req.body);
  const sprint = await Sprint.findById(req.params.id);

  if (!sprint) {
    throw new ApiError(404, 'Sprint not found', 'SPRINT_NOT_FOUND');
  }

  const effectiveStart = payload.startDate ?? sprint.startDate;
  const effectiveEnd = payload.endDate ?? sprint.endDate;

  if (effectiveEnd < effectiveStart) {
    throw new ApiError(400, 'End date must be on or after start date', 'VALIDATION_ERROR', [
      { path: 'endDate', message: 'End date must be on or after start date' },
    ]);
  }

  Object.assign(sprint, payload);
  await sprint.save();

  res.json({ success: true, data: sprint });
});

export const deleteSprint = asyncHandler(async (req, res) => {
  const sprint = await Sprint.findById(req.params.id);
  if (!sprint) {
    throw new ApiError(404, 'Sprint not found', 'SPRINT_NOT_FOUND');
  }

  const updateResult = await Issue.updateMany(
    { sprintId: sprint._id },
    {
      $set: { sprintId: null },
      $push: {
        activityLog: {
          type: 'updated',
          message: `Moved to Backlog because sprint "${sprint.name}" was deleted`,
          actor: 'System',
        },
      },
    }
  );

  await sprint.deleteOne();

  res.json({
    success: true,
    data: {
      deletedId: String(sprint._id),
      unassignedCount: updateResult.modifiedCount ?? 0,
    },
  });
});
