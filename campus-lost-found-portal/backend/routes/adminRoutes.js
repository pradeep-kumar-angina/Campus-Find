import express from 'express';
import {
  addCampusLocation,
  deleteItemAdmin,
  getAnalytics,
  listAllClaims,
  listAllItems,
  listAllUsers,
  removeCampusLocation,
  updateItemStatus,
  updateUserByAdmin,
} from '../controllers/adminController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { requireAdmin } from '../middleware/adminMiddleware.js';

const router = express.Router();

router.use(authenticate, requireAdmin);

router.get('/analytics', getAnalytics);
router.get('/users', listAllUsers);
router.patch('/users/:id', updateUserByAdmin);
router.get('/items', listAllItems);
router.patch('/items/:id/status', updateItemStatus);
router.delete('/items/:id', deleteItemAdmin);
router.get('/claims', listAllClaims);
router.post('/locations', addCampusLocation);
router.delete('/locations/:id', removeCampusLocation);

export default router;
