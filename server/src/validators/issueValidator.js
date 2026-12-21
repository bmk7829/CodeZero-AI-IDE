import { z } from 'zod';
import { ISSUE_PRIORITIES, ISSUE_STATUSES } from '../models/Issue.js';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

const normalizedTagsSchema = z
  .array(z.string().trim().min(1).max(30))
  .max(8, 'Cannot attach more than 8 tags')
  .transform((items) => {
    const seen = new Set();
    const result = [];
    for (const item of items) {
      const clean = item.toLowerCase().trim();
      if (clean && !seen.has(clean)) {
        seen.add(clean);
        result.push(clean);
      }
    }
    return result;
  });

const nullableSprintIdSchema = z
  .union([
    z.literal('').transform(() => null),
    z.null(),
    z.string().regex(OBJECT_ID_REGEX, 'Invalid sprintId format'),
  ])
  .optional();

export const createIssueSchema = z
  .object({
    title: z
      .string({ required_error: 'Title is required' })
      .trim()
      .min(3, 'Title must be at least 3 characters')
      .max(140, 'Title cannot exceed 140 characters'),
    description: z
      .string()
      .trim()
      .max(3000, 'Description cannot exceed 3000 characters')
      .optional()
      .default(''),
    status: z.enum(ISSUE_STATUSES).optional().default('Todo'),
    priority: z.enum(ISSUE_PRIORITIES).optional().default('Medium'),
    storyPoints: z.coerce
      .number({ invalid_type_error: 'Story points must be a number' })
      .int('Story points must be a whole number')
      .min(0, 'Story points cannot be negative')
      .max(100, 'Story points cannot exceed 100')
      .optional()
      .default(3),
    assignee: z
      .string()
      .trim()
      .max(60, 'Assignee cannot exceed 60 characters')
      .optional()
      .transform((val) => (val && val.length > 0 ? val : 'Unassigned')),
    tags: normalizedTagsSchema.optional().default([]),
    blockerReason: z
      .string()
      .trim()
      .max(400, 'Blocker reason cannot exceed 400 characters')
      .optional()
      .default(''),
    sprintId: nullableSprintIdSchema.default(null),
    actor: z.string().trim().min(1).max(60).optional().default('Team Member'),
  })
  .superRefine((data, ctx) => {
    if (data.status === 'Blocked' && data.blockerReason.trim().length < 3) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'A blocker reason (at least 3 characters) is required when status is Blocked',
        path: ['blockerReason'],
      });
    }
  });

export const updateIssueSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(140, 'Title cannot exceed 140 characters')
    .optional(),
  description: z
    .string()
    .trim()
    .max(3000, 'Description cannot exceed 3000 characters')
    .optional(),
  status: z.enum(ISSUE_STATUSES).optional(),
  priority: z.enum(ISSUE_PRIORITIES).optional(),
  storyPoints: z.coerce
    .number({ invalid_type_error: 'Story points must be a number' })
    .int('Story points must be a whole number')
    .min(0, 'Story points cannot be negative')
    .max(100, 'Story points cannot exceed 100')
    .optional(),
  assignee: z
    .string()
    .trim()
    .max(60, 'Assignee cannot exceed 60 characters')
    .transform((val) => (val && val.length > 0 ? val : 'Unassigned'))
    .optional(),
  tags: normalizedTagsSchema.optional(),
  blockerReason: z
    .string()
    .trim()
    .max(400, 'Blocker reason cannot exceed 400 characters')
    .optional(),
  sprintId: nullableSprintIdSchema,
  actor: z.string().trim().min(1).max(60).optional().default('Team Member'),
});

export const commentSchema = z.object({
  message: z
    .string({ required_error: 'Comment message is required' })
    .trim()
    .min(1, 'Comment cannot be empty')
    .max(500, 'Comment cannot exceed 500 characters'),
  actor: z
    .string()
    .trim()
    .max(60, 'Author name cannot exceed 60 characters')
    .optional()
    .transform((val) => (val && val.length > 0 ? val : 'Team Member')),
});

export const issueQuerySchema = z.object({
  sprintId: z
    .string()
    .optional()
    .refine(
      (val) => !val || val === 'all' || val === 'backlog' || OBJECT_ID_REGEX.test(val),
      'Invalid sprintId query parameter'
    ),
  status: z.enum(ISSUE_STATUSES).optional(),
  priority: z.enum(ISSUE_PRIORITIES).optional(),
  tag: z.string().trim().max(30).optional(),
  q: z.string().trim().max(100).optional(),
});
