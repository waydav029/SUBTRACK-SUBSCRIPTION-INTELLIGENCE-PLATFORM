import { Router } from 'express';
import { getCalendarRenewals } from '../controllers/calendarController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/renewals', getCalendarRenewals);

export default router;
