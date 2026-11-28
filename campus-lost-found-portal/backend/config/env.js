import crypto from 'crypto';

// Runtime JWT secret from environment with ephemeral per-process fallback for local evaluation
const runtimeJwtSecret = process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16
  ? process.env.JWT_SECRET.trim()
  : crypto.randomBytes(32).toString('hex');

export const envConfig = {
  port: Number(process.env.PORT) || 3000,
  mongoUri: (process.env.MONGODB_URI || '').trim(),
  jwtSecret: runtimeJwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: (process.env.CORS_ORIGIN || '').trim(),
  adminSetupCode: (process.env.ADMIN_SETUP_CODE || '').trim(),
  smtpHost: (process.env.SMTP_HOST || '').trim(),
  smtpPort: Number(process.env.SMTP_PORT) || 587,
  smtpUser: (process.env.SMTP_USER || '').trim(),
  smtpPass: (process.env.SMTP_PASS || '').trim(),
  smtpFrom: (process.env.SMTP_FROM || 'Sai University Lost & Found <noreply@saiuniversity.edu.in>').trim(),
  isProduction: process.env.NODE_ENV === 'production',
};
