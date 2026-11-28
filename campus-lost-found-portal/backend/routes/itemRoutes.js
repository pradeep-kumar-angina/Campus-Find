import express from 'express';
import {
  checkDuplicates,
  createItem,
  deleteItem,
  getItemById,
  getLocations,
  getMyItems,
  getPublicStats,
  listItems,
  updateItem,
} from '../controllers/itemController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { uploadItemImage } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.get('/stats', getPublicStats);
router.get('/locations', getLocations);
router.get('/my-reports', authenticate, getMyItems);
router.post('/check-duplicates', authenticate, checkDuplicates);
router.get('/', listItems);
router.get('/:id', getItemById);
router.post('/', authenticate, uploadItemImage.single('image'), createItem);
router.put('/:id', authenticate, uploadItemImage.single('image'), updateItem);
router.delete('/:id', authenticate, deleteItem);

export default router;
