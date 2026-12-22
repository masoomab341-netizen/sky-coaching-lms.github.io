export function formatPKR(value, { compact = false } = {}) {
  const n = Number(value) || 0;
  if (compact && Math.abs(n) >= 100000) {
    return `Rs ${(n / 100000).toFixed(n % 100000 === 0 ? 0 : 1)} Lac`;
  }
  return `Rs ${Math.round(n).toLocaleString('en-PK')}`;
}

export function formatNumber(value) {
  return (Number(value) || 0).toLocaleString('en-PK');
}

export function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

/** Tiny className joiner: cn('a', cond && 'b') */
export function cn(...parts) {
  return parts.filter(Boolean).join(' ');
}

export const PHONE_REGEX = /^(\+92|0)3\d{2}-?\d{7}$/;

export function isValidPhone(value) {
  if (!value) return true;
  return PHONE_REGEX.test(String(value).replace(/\s/g, ''));
}

export function normalisePhone(value = '') {
  const digits = String(value).replace(/[^\d+]/g, '');
  if (/^03\d{9}$/.test(digits)) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return value;
}

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
