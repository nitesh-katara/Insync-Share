const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim() || '';
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim() || '';
const MAX_UPLOAD_MB = Number(import.meta.env.VITE_MAX_UPLOAD_MB) || 25;

export const MAX_FILE_SIZE_BYTES = MAX_UPLOAD_MB * 1024 * 1024;
export const MAX_FILE_SIZE_LABEL = `${MAX_UPLOAD_MB} MB`;

export const isCloudinaryConfigured = Boolean(CLOUD_NAME && UPLOAD_PRESET);

// Allowed safe MIME types (never permit executable scripts, HTML, or SVG XSS vectors)
const ALLOWED_MIME_TYPES = new Set([
  // Images (SVG intentionally excluded to avoid stored XSS)
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/avif',
  'image/bmp',
  // Video
  'video/mp4',
  'video/webm',
  'video/quicktime',
  // Audio
  'audio/mpeg',
  'audio/wav',
  'audio/ogg',
  'audio/mp4',
  'audio/webm',
  // Documents
  'application/pdf',
  'text/plain',
  'text/csv',
  'text/markdown',
  'application/json',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/rtf',
  // Archives
  'application/zip',
  'application/x-zip-compressed',
  'application/gzip',
  'application/x-tar',
  'application/x-7z-compressed',
  'application/vnd.rar',
  'application/x-rar-compressed',
]);

const ALLOWED_EXTENSIONS = new Set([
  'png', 'jpg', 'jpeg', 'webp', 'gif', 'avif', 'bmp',
  'mp4', 'webm', 'mov',
  'mp3', 'wav', 'ogg', 'm4a',
  'pdf', 'txt', 'csv', 'md', 'json',
  'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'rtf',
  'zip', 'gz', 'tar', '7z', 'rar',
]);

const DANGEROUS_EXTENSIONS = new Set([
  'exe', 'dll', 'bat', 'cmd', 'sh', 'ps1', 'vbs', 'js', 'mjs', 'cjs',
  'html', 'htm', 'xhtml', 'svg', 'php', 'py', 'rb', 'jar', 'msi', 'apk',
  'scr', 'com', 'pif', 'hta',
]);

function getExtension(name = '') {
  const idx = name.lastIndexOf('.');
  return idx >= 0 ? name.slice(idx + 1).toLowerCase() : '';
}

function bytesStartWith(bytes, signature, offset = 0) {
  if (bytes.length < offset + signature.length) return false;
  return signature.every((val, i) => bytes[offset + i] === val);
}

/**
 * Reads the first 16 bytes of a file to check magic-byte signatures
 * so validation does not rely solely on file extensions or browser MIME hints.
 */
async function readFileHeader(file) {
  const slice = file.slice(0, 16);
  const buffer = await slice.arrayBuffer();
  return new Uint8Array(buffer);
}

function isDangerousMagic(bytes) {
  // Windows PE/MZ executable
  if (bytesStartWith(bytes, [0x4d, 0x5a])) return true;
  // Linux ELF executable
  if (bytesStartWith(bytes, [0x7f, 0x45, 0x4c, 0x46])) return true;
  // macOS Mach-O binaries
  if (
    bytesStartWith(bytes, [0xfe, 0xed, 0xfa, 0xce]) ||
    bytesStartWith(bytes, [0xfe, 0xed, 0xfa, 0xcf]) ||
    bytesStartWith(bytes, [0xcf, 0xfa, 0xed, 0xfe])
  ) {
    return true;
  }
  return false;
}

function verifyKnownMagic(bytes, mime) {
  // If browser reports a known binary format, ensure header matches expected signature
  if (mime === 'image/png') return bytesStartWith(bytes, [0x89, 0x50, 0x4e, 0x47]);
  if (mime === 'image/jpeg') return bytesStartWith(bytes, [0xff, 0xd8, 0xff]);
  if (mime === 'image/gif') {
    return bytesStartWith(bytes, [0x47, 0x49, 0x46, 0x38, 0x37, 0x61]) ||
           bytesStartWith(bytes, [0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);
  }
  if (mime === 'image/webp') {
    return bytesStartWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
           bytesStartWith(bytes, [0x57, 0x45, 0x42, 0x50], 8);
  }
  if (mime === 'application/pdf') return bytesStartWith(bytes, [0x25, 0x50, 0x44, 0x46]); // %PDF
  if (mime === 'application/zip' || mime === 'application/x-zip-compressed') {
    return (
      bytesStartWith(bytes, [0x50, 0x4b, 0x03, 0x04]) ||
      bytesStartWith(bytes, [0x50, 0x4b, 0x05, 0x06]) ||
      bytesStartWith(bytes, [0x50, 0x4b, 0x07, 0x08])
    );
  }
  return true;
}

/**
 * Validates file size, extension, MIME type, and leading magic bytes.
 * Returns { valid: true } or { valid: false, error: string }.
 */
export async function validateFileForUpload(file) {
  if (!file) {
    return { valid: false, error: 'No file selected.' };
  }

  if (file.size === 0) {
    return { valid: false, error: 'Cannot share an empty file (0 bytes).' };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File exceeds the ${MAX_FILE_SIZE_LABEL} maximum upload limit.`,
    };
  }

  const ext = getExtension(file.name);
  if (DANGEROUS_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error: `File type ".${ext}" is not permitted for security reasons.`,
    };
  }

  const mime = (file.type || '').toLowerCase();
  const mimeAllowed = mime ? ALLOWED_MIME_TYPES.has(mime) : false;
  const extAllowed = ext ? ALLOWED_EXTENSIONS.has(ext) : false;

  if (!mimeAllowed && !extAllowed) {
    return {
      valid: false,
      error: 'This file format is not supported. Try images, PDFs, documents, videos, audio, or archives.',
    };
  }

  // Inspect file header magic bytes
  try {
    const header = await readFileHeader(file);
    if (isDangerousMagic(header)) {
      return {
        valid: false,
        error: 'Executable files are not allowed even if renamed.',
      };
    }
    if (mimeAllowed && !verifyKnownMagic(header, mime)) {
      return {
        valid: false,
        error: 'File content does not match its declared type.',
      };
    }
  } catch {
    return {
      valid: false,
      error: 'Could not read the selected file for validation.',
    };
  }

  return { valid: true };
}

/**
 * Validates that a URL is a strict HTTPS Cloudinary delivery URL.
 * Prevents arbitrary transformation or external URL injection.
 */
export function isSafeCloudinaryUrl(url) {
  if (typeof url !== 'string' || !url) return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.hostname !== 'res.cloudinary.com') return false;
    if (CLOUD_NAME && !parsed.pathname.startsWith(`/${CLOUD_NAME}/`)) return false;
    return true;
  } catch {
    return false;
  }
}

const SAFE_IMAGE_FORMAT_MAP = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'image/bmp': 'bmp',
};

const SAFE_IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif', 'bmp']);

/**
 * Resolves the intended original file extension from MIME type and filename
 * (strictly from a safe allowlist — never accepts arbitrary Cloudinary transforms).
 */
function resolveIntendedImageFormat(fileName = '', fileType = '') {
  const ext = getExtension(fileName);
  if (SAFE_IMAGE_EXTS.has(ext)) {
    return ext === 'jpeg' ? 'jpg' : ext;
  }
  const mime = (fileType || '').toLowerCase();
  return SAFE_IMAGE_FORMAT_MAP[mime] || null;
}

/**
 * Normalizes a validated Cloudinary delivery URL so images never download as
 * transcoded `.jxl` (JPEG XL) when the user originally uploaded JPG/PNG/WEBP/GIF/etc.
 */
export function normalizeOriginalFileUrl(fileUrl, fileName = '', fileType = '') {
  if (!isSafeCloudinaryUrl(fileUrl)) return null;

  // Leave raw & video files untouched — never inject image transforms onto them
  if (!fileUrl.includes('/image/upload/')) {
    return fileUrl;
  }

  const intendedFormat = resolveIntendedImageFormat(fileName, fileType);
  if (!intendedFormat) {
    return fileUrl;
  }

  let normalized = fileUrl;

  // Strip any forced .jxl / auto-format extension mismatch on image/upload URLs
  const lowerUrl = normalized.toLowerCase();
  if (lowerUrl.endsWith('.jxl') && intendedFormat !== 'jxl') {
    normalized = normalized.replace(/\.jxl$/i, `.${intendedFormat}`);
  } else {
    const urlExt = getExtension(normalized.split(/[?#]/)[0]);
    if (urlExt && urlExt !== intendedFormat && !(urlExt === 'jpg' && intendedFormat === 'jpg')) {
      // Only rewrite when original MIME/ext is a standard image format
      if (urlExt === 'jxl' || (urlExt === 'heic' && intendedFormat === 'jpg')) {
        normalized = normalized.replace(/\.[a-z0-9]+$/i, `.${intendedFormat}`);
      }
    }
  }

  return normalized;
}

/**
 * Builds a safe attachment download URL ONLY from a validated Cloudinary URL.
 * - Preserves original format (prevents .jxl downloads on JPG/PNG/etc.).
 * - Passes a sanitized filename slug via `fl_attachment` for image/video assets.
 * - Leaves `raw/upload/` URLs clean (Cloudinary rejects fl_attachment on some raw files).
 */
export function buildDownloadUrl(fileUrl, fileName = '', fileType = '') {
  const originalUrl = normalizeOriginalFileUrl(fileUrl, fileName, fileType);
  if (!originalUrl) return null;

  // Raw files (zip, docx, txt, csv, etc.) must NOT get /upload/fl_attachment/ injected
  if (originalUrl.includes('/raw/upload/')) {
    return originalUrl;
  }

  const marker = '/upload/';
  if (!originalUrl.includes(marker)) return originalUrl;

  const isImage = originalUrl.includes('/image/upload/');
  const intendedFormat = isImage ? resolveIntendedImageFormat(fileName, fileType) : null;
  const urlExt = getExtension(originalUrl.split(/[?#]/)[0]);
  const originalWasJxl = fileUrl.toLowerCase().endsWith('.jxl') && intendedFormat && intendedFormat !== 'jxl';

  // Only pass safe alphanumeric base name (Cloudinary fl_attachment rejects slashes/dots/special chars)
  const baseName = (fileName || 'file')
    .replace(/\.[^.]+$/, '')
    .replace(/[^A-Za-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);

  const transforms = [];
  if (originalWasJxl || (isImage && intendedFormat && urlExt === 'jxl')) {
    transforms.push(`f_${intendedFormat}`);
  }
  transforms.push(baseName ? `fl_attachment:${baseName}` : 'fl_attachment');

  return originalUrl.replace(marker, `/upload/${transforms.join(',')}/`);
}

/**
 * Downloads a validated Cloudinary file with its EXACT original filename and format
 * by fetching the blob (preserving exact extension across cross-origin domains),
 * falling back to direct download URL if fetch/CORS is unavailable.
 */
export async function downloadSharedFile(fileUrl, fileName = 'shared-file', fileType = '') {
  const fallbackUrl = buildDownloadUrl(fileUrl, fileName, fileType);
  const fetchUrl = normalizeOriginalFileUrl(fileUrl, fileName, fileType);

  if (!fetchUrl || !fallbackUrl) {
    throw new Error('Invalid download URL.');
  }

  // If Cloudinary originally returned .jxl, explicitly request the intended format
  const intendedFormat = fetchUrl.includes('/image/upload/')
    ? resolveIntendedImageFormat(fileName, fileType)
    : null;
  const targetFetchUrl =
    fileUrl.toLowerCase().endsWith('.jxl') && intendedFormat
      ? fetchUrl.replace('/image/upload/', `/image/upload/f_${intendedFormat}/`)
      : fetchUrl;

  try {
    const response = await fetch(targetFetchUrl, { mode: 'cors' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = fileName || 'shared-file';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
    return true;
  } catch {
    // Fallback for CORS-restricted or very large files
    const link = document.createElement('a');
    link.href = fallbackUrl;
    link.download = fileName || 'shared-file';
    link.rel = 'noopener noreferrer';
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  }
}

/**
 * Uploads a validated file directly to Cloudinary using an unsigned preset
 * with real progress tracking via XMLHttpRequest.
 */
export function uploadFileToCloudinary(file, { onProgress, signal } = {}) {
  return new Promise((resolve, reject) => {
    if (!isCloudinaryConfigured) {
      reject(
        new Error(
          'Cloudinary is not configured yet. Add VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET in .env.local.'
        )
      );
      return;
    }

    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUD_NAME)}/auto/upload`;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', UPLOAD_PRESET);
    formData.append('folder', 'insync-share');

    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint, true);

    if (signal) {
      if (signal.aborted) {
        reject(new Error('Upload cancelled.'));
        return;
      }
      signal.addEventListener(
        'abort',
        () => {
          xhr.abort();
          reject(new Error('Upload cancelled.'));
        },
        { once: true }
      );
    }

    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable && typeof onProgress === 'function') {
        const pct = Math.min(100, Math.round((event.loaded / event.total) * 100));
        onProgress(pct, event.loaded, event.total);
      }
    });

    xhr.addEventListener('load', () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        reject(new Error('Unexpected response from Cloudinary.'));
        return;
      }

      if (xhr.status >= 200 && xhr.status < 300 && data?.secure_url && data?.public_id) {
        if (!isSafeCloudinaryUrl(data.secure_url)) {
          reject(new Error('Received an unexpected file delivery URL.'));
          return;
        }
        resolve({
          fileUrl: data.secure_url,
          publicId: data.public_id,
          bytes: typeof data.bytes === 'number' ? data.bytes : file.size,
          resourceType: data.resource_type || 'auto',
          format: data.format || '',
        });
      } else {
        const message = data?.error?.message || `Upload failed (HTTP ${xhr.status}).`;
        reject(new Error(message));
      }
    });

    xhr.addEventListener('error', () => {
      reject(new Error('Network error while uploading file. Please try again.'));
    });

    xhr.addEventListener('timeout', () => {
      reject(new Error('Upload timed out. Please check your connection and retry.'));
    });

    xhr.timeout = 120000;
    xhr.send(formData);
  });
}

export const ACCEPT_ATTRIBUTE = Array.from(ALLOWED_EXTENSIONS)
  .map((ext) => `.${ext}`)
  .join(',');
