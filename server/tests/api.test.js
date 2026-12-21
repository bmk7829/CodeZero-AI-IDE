import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import request from 'supertest';

process.env.NODE_ENV = 'test';
const TEST_MONGO_URI =
  process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/sprintpulse_test';

import { createApp } from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { Issue } from '../src/models/Issue.js';
import { Sprint } from '../src/models/Sprint.js';

const app = createApp();

describe('SprintPulse API integration tests', () => {
  before(async () => {
    await connectDB(TEST_MONGO_URI);
  });

  beforeEach(async () => {
    await Issue.deleteMany({});
    await Sprint.deleteMany({});
  });

  after(async () => {
    await Issue.deleteMany({});
    await Sprint.deleteMany({});
    await disconnectDB();
  });

  it('GET /api/health returns healthy status and connected dbState', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, 'healthy');
    assert.equal(res.body.data.dbState, 'connected');
  });

  it('enforces Sprint validation and prevents invalid date ranges or duplicates', async () => {
    await request(app)
      .post('/api/sprints')
      .send({
        name: 'Bad Dates Sprint',
        startDate: '2026-05-15',
        endDate: '2026-05-01',
      })
      .expect(400);

    const created = await request(app)
      .post('/api/sprints')
      .send({
        name: 'Sprint Alpha',
        goal: 'Ship core CRUD',
        status: 'Active',
        startDate: '2026-05-01',
        endDate: '2026-05-14',
      })
      .expect(201);

    assert.equal(created.body.data.name, 'Sprint Alpha');

    const dup = await request(app)
      .post('/api/sprints')
      .send({
        name: 'Sprint Alpha',
        startDate: '2026-05-15',
        endDate: '2026-05-29',
      })
      .expect(409);

    assert.equal(dup.body.error.code, 'DUPLICATE_ERROR');
  });

  it('validates Blocked status rules and tracks activity audit history across lifecycle', async () => {
    const sprintRes = await request(app)
      .post('/api/sprints')
      .send({
        name: 'Sprint Lifecycle',
        status: 'Active',
        startDate: '2026-06-01',
        endDate: '2026-06-14',
      })
      .expect(201);

    const sprintId = sprintRes.body.data._id;

    // Cannot create Blocked issue without blockerReason
    const missingBlocker = await request(app)
      .post('/api/issues')
      .send({
        title: 'Blocked without reason',
        status: 'Blocked',
        sprintId,
      })
      .expect(400);

    assert.equal(missingBlocker.body.error.code, 'VALIDATION_ERROR');

    // Create valid issue in Todo
    const created = await request(app)
      .post('/api/issues')
      .send({
        title: 'Build payment retry queue',
        description: 'Ensure exponential backoff on 5xx responses',
        priority: 'High',
        storyPoints: 5,
        assignee: 'Amina',
        tags: ['Backend', 'API', 'backend'],
        sprintId,
        actor: 'Amina',
      })
      .expect(201);

    const issueId = created.body.data._id;
    assert.deepEqual(created.body.data.tags, ['backend', 'api']);
    assert.equal(created.body.data.activityLog.length, 1);

    // Reject transitioning existing issue to Blocked without blockerReason
    await request(app)
      .patch(`/api/issues/${issueId}`)
      .send({ status: 'Blocked' })
      .expect(400);

    // Transition to Blocked with blockerReason
    const blocked = await request(app)
      .patch(`/api/issues/${issueId}`)
      .send({
        status: 'Blocked',
        blockerReason: 'Waiting on staging credentials',
        actor: 'Amina',
      })
      .expect(200);

    assert.equal(blocked.body.data.status, 'Blocked');
    assert.equal(blocked.body.data.blockerReason, 'Waiting on staging credentials');

    // Add comment
    const commented = await request(app)
      .post(`/api/issues/${issueId}/comments`)
      .send({ message: 'Credentials requested via ticket #412', actor: 'Marcus' })
      .expect(201);

    assert.equal(commented.body.data.activityLog.at(-1).type, 'comment');

    // Transition out of Blocked clears blockerReason automatically
    const resolved = await request(app)
      .patch(`/api/issues/${issueId}`)
      .send({ status: 'Done', actor: 'Amina' })
      .expect(200);

    assert.equal(resolved.body.data.status, 'Done');
    assert.equal(resolved.body.data.blockerReason, '');
    assert.ok(resolved.body.data.activityLog.length >= 4);
  });

  it('filters issues, computes metrics, and moves issues to Backlog when sprint is deleted', async () => {
    const sprintRes = await request(app)
      .post('/api/sprints')
      .send({
        name: 'Sprint Metrics',
        status: 'Active',
        startDate: '2026-07-01',
        endDate: '2026-07-14',
      })
      .expect(201);
    const sprintId = sprintRes.body.data._id;

    await request(app)
      .post('/api/issues')
      .send({
        title: 'Auth token refresh (v2)',
        status: 'Done',
        priority: 'Critical',
        storyPoints: 5,
        tags: ['auth'],
        sprintId,
      })
      .expect(201);

    await request(app)
      .post('/api/issues')
      .send({
        title: 'Backlog documentation polish',
        status: 'Todo',
        priority: 'Low',
        storyPoints: 2,
        tags: ['docs'],
        sprintId: null,
      })
      .expect(201);

    // Regex special characters in search query `q` must be safely escaped
    const searchRes = await request(app)
      .get('/api/issues')
      .query({ q: '(v2)' })
      .expect(200);
    assert.equal(searchRes.body.data.length, 1);
    assert.equal(searchRes.body.data[0].title, 'Auth token refresh (v2)');

    // Backlog filter
    const backlogRes = await request(app)
      .get('/api/issues')
      .query({ sprintId: 'backlog' })
      .expect(200);
    assert.equal(backlogRes.body.data.length, 1);

    // Sprint metrics
    const metricsRes = await request(app)
      .get('/api/issues/metrics')
      .query({ sprintId })
      .expect(200);
    assert.equal(metricsRes.body.data.totalIssues, 1);
    assert.equal(metricsRes.body.data.completedPoints, 5);
    assert.equal(metricsRes.body.data.completionRate, 100);

    // Delete sprint -> issue moves cleanly to backlog
    const delRes = await request(app).delete(`/api/sprints/${sprintId}`).expect(200);
    assert.equal(delRes.body.data.unassignedCount, 1);

    const afterDeleteBacklog = await request(app)
      .get('/api/issues')
      .query({ sprintId: 'backlog' })
      .expect(200);
    assert.equal(afterDeleteBacklog.body.data.length, 2);
  });

  it('returns clean 400 for malformed IDs and 404 for unknown routes or missing records', async () => {
    const invalidId = await request(app).get('/api/issues/not-a-valid-id').expect(400);
    assert.equal(invalidId.body.error.code, 'INVALID_ID');

    const missingIssue = await request(app)
      .get('/api/issues/507f1f77bcf86cd799439011')
      .expect(404);
    assert.equal(missingIssue.body.error.code, 'ISSUE_NOT_FOUND');

    const notFoundRoute = await request(app).get('/api/does-not-exist').expect(404);
    assert.equal(notFoundRoute.body.error.code, 'NOT_FOUND');
  });
});
