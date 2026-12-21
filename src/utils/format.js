/**
 * Formats bytes into readable sizes (B, KB, MB, GB).
 */
export function formatFileSize(bytes) {
  if (typeof bytes !== 'number' || Number.isNaN(bytes) || bytes < 0) return '—';
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const exp = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, exp);
  return `${value >= 10 || exp === 0 ? Math.round(value) : value.toFixed(1)} ${units[exp]}`;
}

/**
 * Copies text to clipboard using Clipboard API with a safe textarea fallback.
 */
export async function copyToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Returns true if native Web Share API is available.
 */
export function canNativeShare() {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

/**
 * Returns a clean human label for a MIME type.
 */
export function formatFileTypeLabel(mimeType, fileName = '') {
  if (mimeType) {
    if (mimeType.startsWith('image/')) return mimeType.replace('image/', '').toUpperCase() + ' Image';
    if (mimeType.startsWith('video/')) return mimeType.replace('video/', '').toUpperCase() + ' Video';
    if (mimeType.startsWith('audio/')) return mimeType.replace('audio/', '').toUpperCase() + ' Audio';
    if (mimeType === 'application/pdf') return 'PDF Document';
    if (mimeType.includes('zip') || mimeType.includes('compressed') || mimeType.includes('archive')) {
      return 'Archive';
    }
    if (mimeType.includes('wordprocessingml') || mimeType === 'application/msword') return 'Word Document';
    if (mimeType.includes('spreadsheetml') || mimeType === 'application/vnd.ms-excel') return 'Spreadsheet';
    if (mimeType.includes('presentationml') || mimeType === 'application/vnd.ms-powerpoint') return 'Presentation';
    if (mimeType === 'text/plain') return 'Plain Text';
    if (mimeType === 'text/csv') return 'CSV File';
    if (mimeType === 'application/json') return 'JSON File';
  }

  const ext = fileName.includes('.') ? fileName.split('.').pop()?.toUpperCase() : '';
  return ext ? `${ext} File` : 'File';
}
