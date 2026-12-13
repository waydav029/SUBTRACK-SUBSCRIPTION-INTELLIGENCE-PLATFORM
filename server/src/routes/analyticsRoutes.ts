import { Router } from 'express';
import {
  getAnalyticsCategories,
  getAnalyticsInsights,
  getAnalyticsOverview,
  getAnalyticsTrends,
} from '../controllers/analyticsController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/overview', getAnalyticsOverview);
router.get('/categories', getAnalyticsCategories);
router.get('/trends', getAnalyticsTrends);
router.get('/insights', getAnalyticsInsights);

export default router;
