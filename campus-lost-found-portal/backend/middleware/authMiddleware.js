import jwt from 'jsonwebtoken';
import { envConfig } from '../config/env.js';
import { repo } from '../config/repository.js';

export function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return { token: authHeader.slice(7).trim(), source: 'bearer' };
  }
  if (req.cookies && typeof req.cookies.token === 'string' && req.cookies.token.trim()) {
    return { token: req.cookies.token.trim(), source: 'cookie' };
  }
  return { token: null, source: null };
}

function isSameOriginOrCustomHeader(req) {
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') return true;
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (!origin || !host) return false;
  try {
    const parsed = new URL(origin);
    return parsed.host === host;
  } catch {
    return false;
  }
}

export async function authenticate(req, res, next) {
  try {
    const { token, source } = extractToken(req);
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in to continue.',
      });
    }

    // CSRF guard for cookie-authenticated state-changing requests
    if (
      source === 'cookie' &&
      ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) &&
      !isSameOriginOrCustomHeader(req)
    ) {
      return res.status(403).json({
        success: false,
        message: 'Cross-origin request verification failed.',
      });
    }

    const decoded = jwt.verify(token, envConfig.jwtSecret);
    const user = await repo.findUserById(decoded.userId);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Session invalid or account no longer exists.',
      });
    }
    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended by an administrator.',
      });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: err.name === 'TokenExpiredError'
        ? 'Your session has expired. Please log in again.'
        : 'Invalid authentication token.',
    });
  }
}
