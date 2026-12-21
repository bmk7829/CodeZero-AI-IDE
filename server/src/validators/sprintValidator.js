import { z } from 'zod';
import { SPRINT_STATUSES } from '../models/Sprint.js';

const dateSchema = z.coerce.date({
  errorMap: () => ({ message: 'Must be a valid date' }),
});

export const createSprintSchema = z
  .object({
    name: z
      .string({ required_error: 'Sprint name is required' })
      .trim()
      .min(2, 'Sprint name must be at least 2 characters')
      .max(80, 'Sprint name cannot exceed 80 characters'),
    goal: z.string().trim().max(300, 'Sprint goal cannot exceed 300 characters').optional().default(''),
    status: z.enum(SPRINT_STATUSES).optional().default('Planned'),
    startDate: dateSchema,
    endDate: dateSchema,
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: 'End date must be on or after start date',
    path: ['endDate'],
  });

export const updateSprintSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Sprint name must be at least 2 characters')
      .max(80, 'Sprint name cannot exceed 80 characters')
      .optional(),
    goal: z.string().trim().max(300, 'Sprint goal cannot exceed 300 characters').optional(),
    status: z.enum(SPRINT_STATUSES).optional(),
    startDate: dateSchema.optional(),
    endDate: dateSchema.optional(),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return data.endDate >= data.startDate;
      }
      return true;
    },
    {
      message: 'End date must be on or after start date',
      path: ['endDate'],
    }
  );
