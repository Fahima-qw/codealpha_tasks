/**
 * Input sanitization helpers to protect against HTML injection,
 * unsafe URL schemes, and NoSQL regex DoS.
 */

const sanitizeText = (value, maxLength = 2000) => {
  if (typeof value !== 'string') return '';
  return value.replace(/\0/g, '').trim().slice(0, maxLength);
};

const isValidHttpUrl = (value) => {
  if (!value || typeof value !== 'string') return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const sanitizeUrl = (value) => {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  return isValidHttpUrl(trimmed) ? trimmed : null;
};

const escapeRegex = (str) => {
  if (typeof str !== 'string') return '';
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

module.exports = {
  sanitizeText,
  isValidHttpUrl,
  sanitizeUrl,
  escapeRegex,
};
