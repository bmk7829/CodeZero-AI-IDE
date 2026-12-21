import mongoose from 'mongoose';

export const SPRINT_STATUSES = ['Planned', 'Active', 'Completed'];

const sprintSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Sprint name is required'],
      trim: true,
      minlength: [2, 'Sprint name must be at least 2 characters'],
      maxlength: [80, 'Sprint name cannot exceed 80 characters'],
      unique: true,
    },
    goal: {
      type: String,
      trim: true,
      maxlength: [300, 'Sprint goal cannot exceed 300 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: SPRINT_STATUSES,
      default: 'Planned',
      index: true,
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
      validate: {
        validator(value) {
          return !this.startDate || value >= this.startDate;
        },
        message: 'End date must be on or after start date',
      },
    },
  },
  {
    timestamps: true,
  }
);

sprintSchema.index({ status: 1, startDate: -1 });

export const Sprint = mongoose.model('Sprint', sprintSchema);
