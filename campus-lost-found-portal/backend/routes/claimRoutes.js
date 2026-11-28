import express from 'express';
import {
  confirmItemReturned,
  getClaimsOnMyItems,
  getMyClaims,
  reviewClaim,
  submitClaim,
} from '../controllers/claimController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(authenticate);

router.post('/', submitClaim);
router.get('/my', getMyClaims);
router.get('/received', getClaimsOnMyItems);
router.patch('/:id/review', reviewClaim);
router.patch('/items/:itemId/return', confirmItemReturned);

export default router;
