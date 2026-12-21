import mongoose from 'mongoose';

export const ISSUE_STATUSES = ['Todo', 'In Progress', 'Blocked', 'Done'];
export const ISSUE_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

const activityLogSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['created', 'status_change', 'updated', 'comment'],
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    actor: {
      type: String,
      trim: true,
      maxlength: 60,
      default: 'Team Member',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const issueSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Issue title is required'],
      trim: true,
      minlength: [3, 'Issue title must be at least 3 characters'],
      maxlength: [140, 'Issue title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: ISSUE_STATUSES,
      default: 'Todo',
      index: true,
    },
    priority: {
      type: String,
      enum: ISSUE_PRIORITIES,
      default: 'Medium',
      index: true,
    },
    storyPoints: {
      type: Number,
      min: [0, 'Story points cannot be negative'],
      max: [100, 'Story points cannot exceed 100'],
      default: 3,
    },
    assignee: {
      type: String,
      trim: true,
      maxlength: [60, 'Assignee name cannot exceed 60 characters'],
      default: 'Unassigned',
    },
    tags: {
      type: [String],
      default: [],
    },
    blockerReason: {
      type: String,
      trim: true,
      maxlength: [400, 'Blocker reason cannot exceed 400 characters'],
      default: '',
    },
    sprintId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Sprint',
      default: null,
      index: true,
    },
    activityLog: {
      type: [activityLogSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

issueSchema.index({ sprintId: 1, status: 1 });
issueSchema.index({ tags: 1 });
issueSchema.index({ updatedAt: -1 });

export const Issue = mongoose.model('Issue', issueSchema);
