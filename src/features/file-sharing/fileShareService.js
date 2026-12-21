import { doc, getDoc, setDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { assertFirestore } from '../../firebase/config';
import { generateShareId, isValidShareId } from '../../utils/shareId';
import { computeExpirationDate, DEFAULT_EXPIRATION_MS, isExpired } from '../../utils/expiration';
import { isSafeCloudinaryUrl } from '../../cloudinary/upload';

export const MAX_FILES_PER_SHARE = 5;
const COLLECTION_NAME = 'fileShares';

function sanitizeFileEntry(item) {
  if (!isSafeCloudinaryUrl(item?.fileUrl)) {
    throw new Error('Invalid file delivery URL returned by upload service.');
  }
  if (!item?.publicId || typeof item.publicId !== 'string') {
    throw new Error('Missing file identifier from upload service.');
  }
  return {
    fileName: (item.fileName || 'shared-file').slice(0, 240),
    fileUrl: item.fileUrl,
    publicId: item.publicId.slice(0, 300),
    fileSize: Math.max(1, Number(item.fileSize) || 1),
    fileType: (item.fileType || 'application/octet-stream').slice(0, 120),
  };
}

/**
 * Stores 1–5 uploaded Cloudinary files under a single 5-character share code
 * in Firestore `fileShares/{shareId}`. Actual file bytes live ONLY in Cloudinary.
 */
export async function createFileShareRecord(filesOrSingle, expirationMs = DEFAULT_EXPIRATION_MS) {
  const db = assertFirestore();
  const list = Array.isArray(filesOrSingle) ? filesOrSingle : [filesOrSingle];

  if (list.length === 0) {
    throw new Error('No files to save.');
  }
  if (list.length > MAX_FILES_PER_SHARE) {
    throw new Error(`You can share up to ${MAX_FILES_PER_SHARE} files on a single link.`);
  }

  const sanitized = list.map(sanitizeFileEntry);
  const expiresDate = computeExpirationDate(expirationMs);
  const expiresAt = Timestamp.fromDate(expiresDate);

  const payload =
    sanitized.length === 1
      ? {
          ...sanitized[0],
          createdAt: serverTimestamp(),
          expiresAt,
          type: 'file',
        }
      : {
          files: sanitized,
          fileCount: sanitized.length,
          totalSize: sanitized.reduce((sum, f) => sum + f.fileSize, 0),
          createdAt: serverTimestamp(),
          expiresAt,
          type: 'file',
        };

  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const id = generateShareId(5);
    const ref = doc(db, COLLECTION_NAME, id);

    try {
      await setDoc(ref, payload);
      return { id, expiresAt: expiresDate, fileCount: sanitized.length };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('Failed to save file link metadata.');
}

/**
 * Fetches file share metadata from Firestore.
 * Normalizes both single-file and multi-file (up to 5 files) documents
 * into `{ id, files: [...], totalSize, fileCount, createdAt, expiresAt }`.
 */
export async function getFileShare(id) {
  if (!isValidShareId(id)) {
    return { status: 'not_found' };
  }

  const db = assertFirestore();
  const ref = doc(db, COLLECTION_NAME, id);
  let snap;
  try {
    snap = await getDoc(ref);
  } catch (err) {
    if (err?.code === 'permission-denied') {
      return { status: 'expired' };
    }
    throw err;
  }

  if (!snap.exists()) {
    return { status: 'not_found' };
  }

  const data = snap.data();
  if (data?.type !== 'file') {
    return { status: 'not_found' };
  }

  if (isExpired(data.expiresAt)) {
    return { status: 'expired' };
  }

  // Normalize multi-file or single-file record into a unified `files` array
  let files = [];
  if (Array.isArray(data.files)) {
    files = data.files.filter(
      (f) => f && typeof f.fileUrl === 'string' && isSafeCloudinaryUrl(f.fileUrl)
    );
  } else if (typeof data.fileUrl === 'string' && isSafeCloudinaryUrl(data.fileUrl)) {
    files = [
      {
        fileName: data.fileName || 'shared-file',
        fileUrl: data.fileUrl,
        publicId: data.publicId || '',
        fileSize: Number(data.fileSize) || 0,
        fileType: data.fileType || 'application/octet-stream',
      },
    ];
  }

  if (files.length === 0) {
    return { status: 'not_found' };
  }

  const totalSize =
    typeof data.totalSize === 'number'
      ? data.totalSize
      : files.reduce((sum, f) => sum + (Number(f.fileSize) || 0), 0);

  return {
    status: 'ok',
    data: {
      id: snap.id,
      files,
      fileCount: files.length,
      totalSize,
      createdAt: data.createdAt,
      expiresAt: data.expiresAt,
      // Keep top-level convenience fields for single-file displays
      fileName: files[0].fileName,
      fileUrl: files[0].fileUrl,
      fileSize: files[0].fileSize,
      fileType: files[0].fileType,
    },
  };
}
