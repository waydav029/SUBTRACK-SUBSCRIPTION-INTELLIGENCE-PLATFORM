import { Router } from 'express';
import {
  getDashboardSpending,
  getDashboardSummary,
  getDashboardUpcoming,
} from '../controllers/dashboardController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/summary', getDashboardSummary);
router.get('/spending', getDashboardSpending);
router.get('/upcoming', getDashboardUpcoming);

export default router;
