import 'dotenv/config';
import { connectDB, disconnectDB } from './config/db.js';
import { Issue } from './models/Issue.js';
import { Sprint } from './models/Sprint.js';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sprintpulse';

async function seed() {
  await connectDB(MONGO_URI);

  await Issue.deleteMany({});
  await Sprint.deleteMany({});

  const now = new Date();
  const daysFromNow = (days) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  const [activeSprint, plannedSprint] = await Sprint.create([
    {
      name: 'Sprint 14 — Checkout & Reliability',
      goal: 'Stabilize payment webhooks, reduce API latency, and ship self-serve invoice PDFs.',
      status: 'Active',
      startDate: daysFromNow(-5),
      endDate: daysFromNow(9),
    },
    {
      name: 'Sprint 15 — Reporting & Team Workflows',
      goal: 'Add CSV exports, SLA alerts, and keyboard-first issue triage.',
      status: 'Planned',
      startDate: daysFromNow(10),
      endDate: daysFromNow(24),
    },
  ]);

  const issues = await Issue.create([
    {
      title: 'Verify Stripe webhook signature before queueing invoice jobs',
      description:
        'Ensure raw request body verification runs before JSON parsing so forged webhook payloads are rejected with 400.',
      status: 'Done',
      priority: 'Critical',
      storyPoints: 5,
      assignee: 'Amina Patel',
      tags: ['backend', 'security', 'payments'],
      sprintId: activeSprint._id,
      activityLog: [
        {
          type: 'created',
          message: 'Created in Todo with Critical priority',
          actor: 'Amina Patel',
          createdAt: daysFromNow(-5),
        },
        {
          type: 'status_change',
          message: 'Moved from Todo to In Progress',
          actor: 'Amina Patel',
          createdAt: daysFromNow(-4),
        },
        {
          type: 'comment',
          message: 'Verified replay protection with 5-minute timestamp tolerance window.',
          actor: 'Amina Patel',
          createdAt: daysFromNow(-3),
        },
        {
          type: 'status_change',
          message: 'Moved from In Progress to Done',
          actor: 'Amina Patel',
          createdAt: daysFromNow(-2),
        },
      ],
    },
    {
      title: 'Implement idempotency keys on POST /orders retry path',
      description:
        'Clients retrying on transient 502 timeouts must receive the cached order response instead of creating duplicate charges.',
      status: 'In Progress',
      priority: 'High',
      storyPoints: 5,
      assignee: 'Marcus Chen',
      tags: ['backend', 'api', 'reliability'],
      sprintId: activeSprint._id,
      activityLog: [
        {
          type: 'created',
          message: 'Created in Todo with High priority',
          actor: 'Marcus Chen',
          createdAt: daysFromNow(-4),
        },
        {
          type: 'status_change',
          message: 'Moved from Todo to In Progress',
          actor: 'Marcus Chen',
          createdAt: daysFromNow(-2),
        },
      ],
    },
    {
      title: 'Fix tax calculation rounding mismatch on multi-currency refunds',
      description:
        'Partial refunds in JPY and EUR occasionally differ by 1 minor unit between subtotal and ledger entry.',
      status: 'Blocked',
      priority: 'Critical',
      storyPoints: 3,
      assignee: 'Sofia Alvarez',
      tags: ['billing', 'bug'],
      blockerReason: 'Waiting on updated rounding spec from Finance & Legal for EU VAT adjustments',
      sprintId: activeSprint._id,
      activityLog: [
        {
          type: 'created',
          message: 'Created in In Progress with Critical priority',
          actor: 'Sofia Alvarez',
          createdAt: daysFromNow(-3),
        },
        {
          type: 'status_change',
          message:
            'Moved from In Progress to Blocked — Reason: "Waiting on updated rounding spec from Finance & Legal for EU VAT adjustments"',
          actor: 'Sofia Alvarez',
          createdAt: daysFromNow(-1),
        },
      ],
    },
    {
      title: 'Add inline retry banner when order status polling times out',
      description:
        'Replace generic error alert with actionable retry CTA and support reference ID copy button.',
      status: 'Todo',
      priority: 'Medium',
      storyPoints: 2,
      assignee: 'Liam Brooks',
      tags: ['frontend', 'ux'],
      sprintId: activeSprint._id,
      activityLog: [
        {
          type: 'created',
          message: 'Created in Todo with Medium priority',
          actor: 'Liam Brooks',
          createdAt: daysFromNow(-3),
        },
      ],
    },
    {
      title: 'Create compound MongoDB index on invoices (tenantId, issuedAt)',
      description:
        'Dashboard history query slows down above 50k invoices; add compound index and verify explain plan.',
      status: 'Done',
      priority: 'High',
      storyPoints: 3,
      assignee: 'Marcus Chen',
      tags: ['database', 'performance'],
      sprintId: activeSprint._id,
      activityLog: [
        {
          type: 'created',
          message: 'Created in Todo with High priority',
          actor: 'Marcus Chen',
          createdAt: daysFromNow(-5),
        },
        {
          type: 'status_change',
          message: 'Moved from Todo to Done',
          actor: 'Marcus Chen',
          createdAt: daysFromNow(-3),
        },
      ],
    },
    {
      title: 'Audit rate-limit headers on public checkout endpoints',
      description:
        'Return standard RateLimit-Remaining and Retry-After headers when burst limits trigger.',
      status: 'In Progress',
      priority: 'Medium',
      storyPoints: 3,
      assignee: 'Amina Patel',
      tags: ['backend', 'security'],
      sprintId: activeSprint._id,
      activityLog: [
        {
          type: 'created',
          message: 'Created in Todo with Medium priority',
          actor: 'Amina Patel',
          createdAt: daysFromNow(-2),
        },
        {
          type: 'status_change',
          message: 'Moved from Todo to In Progress',
          actor: 'Amina Patel',
          createdAt: daysFromNow(-1),
        },
      ],
    },
    {
      title: 'Draft onboarding checklist for webhook troubleshooting',
      description:
        'Document local CLI forwarding steps and sample curl payloads for developer docs.',
      status: 'Todo',
      priority: 'Low',
      storyPoints: 1,
      assignee: 'Sofia Alvarez',
      tags: ['docs'],
      sprintId: activeSprint._id,
      activityLog: [
        {
          type: 'created',
          message: 'Created in Todo with Low priority',
          actor: 'Sofia Alvarez',
          createdAt: daysFromNow(-2),
        },
      ],
    },
    {
      title: 'Design CSV export schema with formula-injection escaping',
      description:
        'Prepare RFC-4180 compliant export endpoint for filtered sprint issues with Excel safety.',
      status: 'Todo',
      priority: 'Medium',
      storyPoints: 3,
      assignee: 'Liam Brooks',
      tags: ['backend', 'reporting'],
      sprintId: plannedSprint._id,
      activityLog: [
        {
          type: 'created',
          message: 'Created in Todo with Medium priority',
          actor: 'Liam Brooks',
          createdAt: daysFromNow(-1),
        },
      ],
    },
    {
      title: 'Add keyboard shortcut overlay for rapid sprint triage',
      description:
        'Support quick keyboard navigation for search focus, issue creation, and modal dismissal.',
      status: 'Todo',
      priority: 'Low',
      storyPoints: 2,
      assignee: 'Unassigned',
      tags: ['frontend', 'accessibility'],
      sprintId: plannedSprint._id,
      activityLog: [
        {
          type: 'created',
          message: 'Created in Todo with Low priority',
          actor: 'Team Member',
          createdAt: daysFromNow(-1),
        },
      ],
    },
    {
      title: 'Evaluate automated stale-blocker Slack digest notification',
      description:
        'Backlog exploration item: notify team leads when an issue remains Blocked for over 48 hours.',
      status: 'Todo',
      priority: 'Low',
      storyPoints: 5,
      assignee: 'Unassigned',
      tags: ['automation', 'backlog'],
      sprintId: null,
      activityLog: [
        {
          type: 'created',
          message: 'Created in Todo with Low priority',
          actor: 'Team Member',
          createdAt: daysFromNow(-1),
        },
      ],
    },
  ]);

  console.log(`Seeded ${[activeSprint, plannedSprint].length} sprints and ${issues.length} issues.`);
  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDB();
  process.exit(1);
});
