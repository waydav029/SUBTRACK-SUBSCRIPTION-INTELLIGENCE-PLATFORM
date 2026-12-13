import { Router } from 'express';
import {
  createSubscription,
  deleteSubscription,
  getSubscription,
  listSubscriptions,
  renewSubscription,
  updateSubscription,
} from '../controllers/subscriptionController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/', listSubscriptions);
router.post('/', createSubscription);
router.get('/:id', getSubscription);
router.put('/:id', updateSubscription);
router.post('/:id/renew', renewSubscription);
router.delete('/:id', deleteSubscription);

export default router;
