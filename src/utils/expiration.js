// Default expiration: 24 hours (architecture supports adding selectable presets later)
export const EXPIRATION_PRESETS = Object.freeze({
  '24h': { label: '24 hours', ms: 24 * 60 * 60 * 1000 },
  '1h': { label: '1 hour', ms: 60 * 60 * 1000 },
  '7d': { label: '7 days', ms: 7 * 24 * 60 * 60 * 1000 },
});

export const DEFAULT_EXPIRATION_KEY = '24h';
export const DEFAULT_EXPIRATION_MS = EXPIRATION_PRESETS[DEFAULT_EXPIRATION_KEY].ms;

/**
 * Returns a Date representing expiration from now.
 */
export function computeExpirationDate(durationMs = DEFAULT_EXPIRATION_MS) {
  return new Date(Date.now() + durationMs);
}

/**
 * Normalizes a Firestore Timestamp, Date, number (epoch ms), or ISO string to epoch ms.
 */
export function toEpochMs(value) {
  if (!value) return null;
  if (typeof value === 'number') return value;
  if (value instanceof Date) return value.getTime();
  if (typeof value?.toMillis === 'function') return value.toMillis();
  if (typeof value?.seconds === 'number') return value.seconds * 1000;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
}

/**
 * Returns true if the share expiration timestamp has passed (or is invalid/missing).
 */
export function isExpired(expiresAt) {
  const ms = toEpochMs(expiresAt);
  if (ms === null) return false;
  return Date.now() >= ms;
}

/**
 * Formats an expiration timestamp into a concise human string like "Dec 22, 17:15".
 */
export function formatExpirationDate(expiresAt) {
  const ms = toEpochMs(expiresAt);
  if (ms === null) return 'Expires in 24 hours';
  const date = new Date(ms);
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/**
 * Formats remaining time concisely, e.g. "23h 41m left" or "18m left".
 */
export function formatTimeRemaining(expiresAt) {
  const ms = toEpochMs(expiresAt);
  if (ms === null) return '';
  const diff = ms - Date.now();
  if (diff <= 0) return 'Expired';

  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days >= 1) {
    const remHours = hours % 24;
    return remHours > 0 ? `${days}d ${remHours}h left` : `${days}d left`;
  }
  if (hours >= 1) {
    const remMinutes = minutes % 60;
    return `${hours}h ${remMinutes}m left`;
  }
  if (minutes >= 1) {
    return `${minutes}m left`;
  }
  return 'Less than 1m left';
}
