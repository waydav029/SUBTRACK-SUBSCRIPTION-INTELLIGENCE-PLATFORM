import { Router } from 'express';
import {
  deleteAccount,
  exportSpendingReport,
  exportSubscriptionsCsv,
  getSettings,
  updateSettings,
} from '../controllers/settingsController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/', getSettings);
router.put('/', updateSettings);
router.get('/export/csv', exportSubscriptionsCsv);
router.get('/export/report', exportSpendingReport);
router.delete('/account', deleteAccount);

export default router;
