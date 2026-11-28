import nodemailer from 'nodemailer';
import { envConfig } from '../config/env.js';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!envConfig.smtpHost || !envConfig.smtpUser || !envConfig.smtpPass) {
    return null;
  }
  transporter = nodemailer.createTransport({
    host: envConfig.smtpHost,
    port: envConfig.smtpPort,
    secure: envConfig.smtpPort === 465,
    auth: {
      user: envConfig.smtpUser,
      pass: envConfig.smtpPass,
    },
  });
  return transporter;
}

export async function sendOptionalEmail({ to, subject, text }) {
  const client = getTransporter();
  if (!client || !to) return false;
  try {
    await client.sendMail({
      from: envConfig.smtpFrom,
      to,
      subject,
      text,
    });
    return true;
  } catch (err) {
    console.warn('[Mailer] Optional email delivery skipped:', err.message);
    return false;
  }
}
