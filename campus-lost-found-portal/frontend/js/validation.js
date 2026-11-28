export function evaluatePasswordStrength(password) {
  let score = 0;
  if (!password) return { score: 0, label: 'Enter a password', color: '#475569', width: '0%' };
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  const levels = [
    { label: 'Too short (min 8 chars)', color: '#ef4444', width: '22%' },
    { label: 'Weak', color: '#f97316', width: '40%' },
    { label: 'Fair', color: '#eab308', width: '65%' },
    { label: 'Strong', color: '#22c55e', width: '85%' },
    { label: 'Very strong', color: '#38bdf8', width: '100%' },
  ];
  return { score, ...levels[score] };
}

export function isValidEmailInput(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function isValidPhoneInput(phone) {
  return /^[0-9+\-\s()]{7,20}$/.test(String(phone || '').trim());
}

export function isValidStudentIdInput(id) {
  return /^[A-Za-z0-9_-]{3,30}$/.test(String(id || '').trim());
}

export function setFieldError(elId, message) {
  const el = document.getElementById(elId);
  if (el) el.textContent = message || '';
}
