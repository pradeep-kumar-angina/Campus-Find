import { ITEM_CATEGORIES, ITEM_STATUSES, ITEM_TYPES } from './constants.js';

export function asTrimmedString(val, maxLen = 500) {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

export function sanitizePlainText(val, maxLen = 1500) {
  if (typeof val !== 'string') return '';
  // Strip null bytes and angle brackets to neutralize raw HTML tags while keeping plain text readable
  return val
    .replace(/\0/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidStudentId(studentId) {
  if (typeof studentId !== 'string') return false;
  return /^[A-Za-z0-9_-]{3,30}$/.test(studentId.trim());
}

export function isValidPhone(phone) {
  if (typeof phone !== 'string') return false;
  return /^[0-9+\-\s()]{7,20}$/.test(phone.trim());
}

export function isValidPassword(password) {
  if (typeof password !== 'string') return false;
  return password.length >= 8 && password.length <= 128;
}

export function isValidCategory(category) {
  return typeof category === 'string' && ITEM_CATEGORIES.includes(category);
}

export function isValidListingType(type) {
  return typeof type === 'string' && ITEM_TYPES.includes(type.toLowerCase());
}

export function isValidItemStatus(status) {
  return typeof status === 'string' && ITEM_STATUSES.includes(status);
}

export function isValidSafeImageUrl(url) {
  if (!url) return true;
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/assets/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isValidId(id) {
  if (typeof id !== 'string') return false;
  // Supports 24-hex Mongo ObjectId or local store alphanumeric IDs
  return /^[a-fA-F0-9]{24}$/.test(id) || /^[a-zA-Z0-9_-]{6,64}$/.test(id);
}

// Compute simple token similarity (Jaccard + substring boost) for Duplicate Item Alerts
export function computeNameSimilarity(nameA, nameB) {
  const clean = (s) =>
    String(s || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 1);

  const tokensA = new Set(clean(nameA));
  const tokensB = new Set(clean(nameB));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;

  let intersection = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) intersection += 1;
  }
  const union = new Set([...tokensA, ...tokensB]).size;
  let score = intersection / union;

  const aLow = String(nameA || '').toLowerCase();
  const bLow = String(nameB || '').toLowerCase();
  if (aLow.includes(bLow) || bLow.includes(aLow)) {
    score = Math.max(score, 0.72);
  }
  return Number(score.toFixed(2));
}
