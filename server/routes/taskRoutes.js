import { Router } from 'express';
import {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
} from '../controllers/taskController.js';
import validateObjectId from '../middleware/validateObjectId.js';

const router = Router();

router.route('/').get(getTasks).post(createTask);
router
  .route('/:id')
  .all(validateObjectId)
  .get(getTaskById)
  .put(updateTask)
  .delete(deleteTask);
router.patch('/:id/status', validateObjectId, updateTaskStatus);

export default router;
