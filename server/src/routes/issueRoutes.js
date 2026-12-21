import { Router } from 'express';
import {
  addComment,
  createIssue,
  deleteIssue,
  getIssueById,
  getIssueMetrics,
  listIssues,
  updateIssue,
} from '../controllers/issueController.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = Router();

router.get('/metrics', getIssueMetrics);
router.get('/', listIssues);
router.post('/', createIssue);
router.get('/:id', validateObjectId('id'), getIssueById);
router.patch('/:id', validateObjectId('id'), updateIssue);
router.post('/:id/comments', validateObjectId('id'), addComment);
router.delete('/:id', validateObjectId('id'), deleteIssue);

export default router;
