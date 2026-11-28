import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { envConfig } from '../config/env.js';
import { repo } from '../config/repository.js';
import {
  asTrimmedString,
  isValidEmail,
  isValidPassword,
  isValidPhone,
  isValidStudentId,
  sanitizePlainText,
} from '../utils/validators.js';
import { sendOptionalEmail } from '../utils/mailer.js';

function isHttpsRequest(req) {
  if (req.secure) return true;
  const fwdProto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  if (fwdProto.includes('https')) return true;
  const origin = String(req.headers.origin || '').toLowerCase();
  if (origin.startsWith('https://')) return true;
  const referer = String(req.headers.referer || '').toLowerCase();
  if (referer.startsWith('https://')) return true;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase();
  if (host.endsWith('.run.app') || host.endsWith('.onrender.com')) return true;
  return false;
}

function buildCookieOptions(req, rememberMe = false) {
  const isHttps = isHttpsRequest(req);
  const maxAge = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
  return {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    partitioned: isHttps ? true : undefined,
    maxAge,
    path: '/',
  };
}

function issueToken(user, rememberMe = false) {
  return jwt.sign(
    {
      userId: String(user.id),
      role: user.role,
      email: user.email,
    },
    envConfig.jwtSecret,
    { expiresIn: rememberMe ? '30d' : envConfig.jwtExpiresIn }
  );
}

export async function register(req, res, next) {
  try {
    const name = sanitizePlainText(req.body.name, 80);
    const email = asTrimmedString(req.body.email, 120).toLowerCase();
    const studentId = asTrimmedString(req.body.studentId, 30).toUpperCase();
    const phone = asTrimmedString(req.body.phone, 20);
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const department = sanitizePlainText(req.body.department, 100) || 'School of Computing and Data Science';

    if (!name || name.length < 2) {
      return res.status(400).json({ success: false, message: 'Full name must be at least 2 characters.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid university email address.' });
    }
    if (!isValidStudentId(studentId)) {
      return res.status(400).json({ success: false, message: 'Student ID must be 3–30 alphanumeric characters.' });
    }
    if (!isValidPhone(phone)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid phone number.' });
    }
    if (!isValidPassword(password)) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters long.' });
    }

    const existingEmail = await repo.findUserByEmail(email);
    if (existingEmail) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }
    const existingStudent = await repo.findUserByStudentId(studentId);
    if (existingStudent) {
      return res.status(409).json({ success: false, message: 'This Student ID is already registered.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await repo.createUser({
      name,
      email,
      studentId,
      phone,
      department,
      passwordHash,
      role: 'user',
    });

    await repo.createNotification({
      userId: user.id,
      title: 'Welcome to Sai University Lost & Found Portal',
      message: 'Your student account is active. You can now report lost or found items and track claims.',
      type: 'admin_update',
    });

    const token = issueToken(user, false);
    res.cookie('token', token, buildCookieOptions(req, false));

    return res.status(201).json({
      success: true,
      message: 'Registration successful.',
      token,
      user,
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const email = asTrimmedString(req.body.email, 120).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const rememberMe = Boolean(req.body.rememberMe);

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please enter both your email address and password.',
      });
    }

    const userWithHash = await repo.findUserByEmail(email, true);
    if (!userWithHash) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email address or password.',
      });
    }

    if (userWithHash.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended. Contact the campus administrator.',
      });
    }

    const passwordMatches = await bcrypt.compare(password, userWithHash.passwordHash);
    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email address or password.',
      });
    }

    const safeUser = await repo.findUserById(userWithHash.id || userWithHash._id);
    const expectedRole = typeof req.body.expectedRole === 'string' ? req.body.expectedRole.trim() : '';
    if (expectedRole === 'admin' && safeUser.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'This account does not have administrator privileges. Switch to Student Login.',
      });
    }

    const token = issueToken(safeUser, rememberMe);
    res.cookie('token', token, buildCookieOptions(req, rememberMe));

    return res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: safeUser,
    });
  } catch (err) {
    next(err);
  }
}

export function logout(req, res) {
  const isHttps = isHttpsRequest(req);
  res.clearCookie('token', {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    partitioned: isHttps ? true : undefined,
    path: '/',
  });
  return res.json({ success: true, message: 'Logged out successfully.' });
}

export async function getCurrentUser(req, res) {
  return res.json({ success: true, user: req.user });
}

export async function getBootstrapStatus(_req, res, next) {
  try {
    const adminCount = await repo.countAdmins();
    return res.json({
      success: true,
      adminExists: adminCount > 0,
      requiresSetupCode: Boolean(envConfig.adminSetupCode),
    });
  } catch (err) {
    next(err);
  }
}

// One-time initial admin claim route (locks permanently once first admin exists)
export async function setupInitialAdmin(req, res, next) {
  try {
    const adminCount = await repo.countAdmins();
    if (adminCount > 0) {
      return res.status(403).json({
        success: false,
        message: 'An administrator account already exists. Initial setup is locked.',
      });
    }

    if (envConfig.adminSetupCode) {
      const providedCode = typeof req.body.setupCode === 'string' ? req.body.setupCode.trim() : '';
      if (providedCode !== envConfig.adminSetupCode) {
        return res.status(403).json({
          success: false,
          message: 'Invalid administrator setup passcode.',
        });
      }
    }

    const name = sanitizePlainText(req.body.name, 80) || 'Campus Administrator';
    const email = asTrimmedString(req.body.email, 120).toLowerCase();
    const studentId = asTrimmedString(req.body.studentId, 30).toUpperCase() || 'ADMIN001';
    const phone = asTrimmedString(req.body.phone, 20) || '+91 44 0000 0000';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid administrator email.' });
    }
    if (!isValidPassword(password)) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters long.' });
    }

    const existing = await repo.findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const adminUser = await repo.createUser({
      name,
      email,
      studentId,
      phone,
      department: 'Student Affairs & Campus Security',
      passwordHash,
      role: 'admin',
    });

    const token = issueToken(adminUser, false);
    res.cookie('token', token, buildCookieOptions(req, false));

    return res.status(201).json({
      success: true,
      message: 'Initial administrator account created and signed in.',
      token,
      user: adminUser,
    });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const email = asTrimmedString(req.body.email, 120).toLowerCase();
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }

    const user = await repo.findUserByEmail(email);
    if (user) {
      await sendOptionalEmail({
        to: user.email,
        subject: 'Sai University Lost & Found — Password Assistance',
        text: `Hello ${user.name}, we received a password recovery request for your Sai University Lost & Found Portal account (${user.studentId}). Please visit the Student Affairs IT Desk with your University ID card to complete identity verification if SMTP recovery is offline.`,
      });
    }

    // Generic response prevents email enumeration
    return res.json({
      success: true,
      message: 'If an account matches that university email, recovery instructions have been dispatched.',
    });
  } catch (err) {
    next(err);
  }
}
