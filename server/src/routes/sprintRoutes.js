import { Router } from 'express';
import {
  createSprint,
  deleteSprint,
  listSprints,
  updateSprint,
} from '../controllers/sprintController.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = Router();

router.get('/', listSprints);
router.post('/', createSprint);
router.patch('/:id', validateObjectId('id'), updateSprint);
router.delete('/:id', validateObjectId('id'), deleteSprint);

export default router;
