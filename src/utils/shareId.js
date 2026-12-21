const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
export const SHARE_CODE_LENGTH = 5;

/**
 * Generates a cryptographically random, case-sensitive alphanumeric sharing ID.
 * Uses rejection sampling to avoid modulo bias.
 * 5 chars of base62 = 62^5 = 916,132,832 unique case-sensitive combinations.
 */
export function generateShareId(length = SHARE_CODE_LENGTH) {
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj || typeof cryptoObj.getRandomValues !== 'function') {
    throw new Error('Secure random generator is unavailable in this browser.');
  }

  const maxByte = 256 - (256 % ALPHABET.length); // 248 for length 62
  let id = '';

  while (id.length < length) {
    const bytes = new Uint8Array(length * 2);
    cryptoObj.getRandomValues(bytes);
    for (let i = 0; i < bytes.length && id.length < length; i++) {
      if (bytes[i] < maxByte) {
        id += ALPHABET[bytes[i] % ALPHABET.length];
      }
    }
  }

  return id;
}

/**
 * Strict validator for case-sensitive 5-character alphanumeric codes ("Have a code?").
 */
export function isValidShareCode(code) {
  return typeof code === 'string' && /^[A-Za-z0-9]{5}$/.test(code);
}

/**
 * Route validator: accepts 5-char alphanumeric codes (and keeps legacy 6–32 char links readable).
 */
export function isValidShareId(id) {
  return typeof id === 'string' && /^[A-Za-z0-9_-]{5,32}$/.test(id);
}

/**
 * Builds the canonical public URL for a share.
 */
export function buildShareUrl(type, id) {
  const prefix = type === 'text' ? 't' : type === 'file' ? 'f' : 'p';
  const configuredBase = import.meta.env.VITE_PUBLIC_APP_URL?.trim();
  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : configuredBase || 'https://insync-share.web.app';
  const base = origin.replace(/\/+$/, '');
  return `${base}/${prefix}/${id}`;
}

/**
 * Returns the short display host (e.g. "insync-share.web.app").
 */
export function getShareHostDisplay() {
  if (typeof window !== 'undefined' && window.location.host) {
    return window.location.host;
  }
  const configuredBase = import.meta.env.VITE_PUBLIC_APP_URL?.trim() || 'https://insync-share.web.app';
  return configuredBase.replace(/^https?:\/\//, '').replace(/\/+$/, '');
}

/**
 * Parses a case-sensitive 5-char alphanumeric share code.
 */
export function parseShareCode(raw) {
  const cleaned = (raw || '').trim();
  if (!isValidShareCode(cleaned)) return null;
  return cleaned;
}
