import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  forgotPassword,
  getBootstrapStatus,
  getCurrentUser,
  login,
  logout,
  register,
  setupInitialAdmin,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please try again shortly.' },
});

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/logout', logout);
router.post('/forgot-password', authLimiter, forgotPassword);
router.get('/bootstrap-status', getBootstrapStatus);
router.post('/bootstrap-admin', authLimiter, setupInitialAdmin);
router.get('/me', authenticate, getCurrentUser);

export default router;
