import { doc, getDoc, setDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { assertFirestore } from '../../firebase/config';
import { generateShareId, isValidShareId } from '../../utils/shareId';
import { computeExpirationDate, DEFAULT_EXPIRATION_MS, isExpired } from '../../utils/expiration';

export const MAX_TEXT_LENGTH = 100000; // 100,000 characters
const COLLECTION_NAME = 'textShares';

/**
 * Publishes shared text to Firestore `textShares/{shareId}`.
 * Returns { id, expiresAt }.
 */
export async function createTextShare(rawContent, expirationMs = DEFAULT_EXPIRATION_MS) {
  const db = assertFirestore();
  const content = typeof rawContent === 'string' ? rawContent : '';

  if (!content.trim()) {
    throw new Error('Please write or paste some text before publishing.');
  }

  if (content.length > MAX_TEXT_LENGTH) {
    throw new Error(`Text exceeds the ${MAX_TEXT_LENGTH.toLocaleString()} character limit.`);
  }

  const expiresDate = computeExpirationDate(expirationMs);
  const expiresAt = Timestamp.fromDate(expiresDate);

  // Retry up to 3 times on the chance of a 5-char code collision
  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const id = generateShareId(5);
    const ref = doc(db, COLLECTION_NAME, id);

    try {
      await setDoc(ref, {
        content,
        createdAt: serverTimestamp(),
        expiresAt,
        type: 'text',
      });
      return { id, expiresAt: expiresDate };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('Failed to publish text. Please try again.');
}

/**
 * Fetches a shared text document from Firestore.
 * Returns { status: 'ok', data } | { status: 'expired' } | { status: 'not_found' }.
 */
export async function getTextShare(id) {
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
      // Firestore rules block reads of expired documents
      return { status: 'expired' };
    }
    throw err;
  }

  if (!snap.exists()) {
    return { status: 'not_found' };
  }

  const data = snap.data();
  if (data?.type !== 'text' || typeof data?.content !== 'string') {
    return { status: 'not_found' };
  }

  if (isExpired(data.expiresAt)) {
    return { status: 'expired' };
  }

  return { status: 'ok', data: { id: snap.id, ...data } };
}
