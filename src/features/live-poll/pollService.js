import { ref, set, get, onValue, runTransaction, serverTimestamp } from 'firebase/database';
import { assertRealtimeDb } from '../../firebase/config';
import { generateShareId, isValidShareId } from '../../utils/shareId';
import { computeExpirationDate, DEFAULT_EXPIRATION_MS, isExpired } from '../../utils/expiration';

export const MIN_POLL_OPTIONS = 2;
export const MAX_POLL_OPTIONS = 10;
export const MAX_QUESTION_LENGTH = 200;
export const MAX_OPTION_LENGTH = 120;

const VOTE_STORAGE_PREFIX = 'insync_poll_vote_';

/**
 * Creates a new live poll in Firebase Realtime Database at `polls/{pollId}`.
 */
export async function createPoll(rawQuestion, rawOptions, expirationMs = DEFAULT_EXPIRATION_MS) {
  const rtdb = assertRealtimeDb();

  const question = (rawQuestion || '').trim();
  if (!question) {
    throw new Error('Please enter a poll question.');
  }
  if (question.length > MAX_QUESTION_LENGTH) {
    throw new Error(`Question must be ${MAX_QUESTION_LENGTH} characters or fewer.`);
  }

  const cleanedOptions = (rawOptions || [])
    .map((o) => (typeof o === 'string' ? o.trim() : ''))
    .filter(Boolean);

  if (cleanedOptions.length < MIN_POLL_OPTIONS) {
    throw new Error(`Please provide at least ${MIN_POLL_OPTIONS} non-empty options.`);
  }
  if (cleanedOptions.length > MAX_POLL_OPTIONS) {
    throw new Error(`You can add up to ${MAX_POLL_OPTIONS} options.`);
  }
  if (cleanedOptions.some((o) => o.length > MAX_OPTION_LENGTH)) {
    throw new Error(`Each option must be ${MAX_OPTION_LENGTH} characters or fewer.`);
  }

  const optionsMap = {};
  cleanedOptions.forEach((text, index) => {
    optionsMap[`option${index + 1}`] = { text, votes: 0 };
  });

  const expiresDate = computeExpirationDate(expirationMs);
  const expiresAt = expiresDate.getTime();

  // Retry up to 3 times if a 5-char poll code already exists
  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const id = generateShareId(5);
    const pollRef = ref(rtdb, `polls/${id}`);
    try {
      await set(pollRef, {
        question,
        options: optionsMap,
        createdAt: serverTimestamp(),
        expiresAt,
        status: 'active',
      });
      return { id, expiresAt: expiresDate };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('Failed to create poll. Please try again.');
}

/**
 * Checks whether a poll exists (used by homepage code lookup).
 */
export async function pollExists(id) {
  if (!isValidShareId(id)) return false;
  const rtdb = assertRealtimeDb();
  const snapshot = await get(ref(rtdb, `polls/${id}/status`));
  return snapshot.exists();
}

/**
 * Subscribes to live poll updates. Returns an unsubscribe function.
 */
export function subscribeToPoll(id, { onData, onError }) {
  if (!isValidShareId(id)) {
    onData({ status: 'not_found' });
    return () => {};
  }

  let rtdb;
  try {
    rtdb = assertRealtimeDb();
  } catch (err) {
    onError(err);
    return () => {};
  }

  const pollRef = ref(rtdb, `polls/${id}`);
  const unsubscribe = onValue(
    pollRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData({ status: 'not_found' });
        return;
      }

      const data = snapshot.val();
      if (!data?.question || !data?.options || typeof data.options !== 'object') {
        onData({ status: 'not_found' });
        return;
      }

      const optionEntries = Object.entries(data.options)
        .filter(([, val]) => val && typeof val.text === 'string')
        .sort(([a], [b]) => {
          const numA = parseInt(a.replace(/\D+/g, ''), 10) || 0;
          const numB = parseInt(b.replace(/\D+/g, ''), 10) || 0;
          return numA - numB;
        })
        .map(([key, val]) => ({
          id: key,
          text: val.text,
          votes: typeof val.votes === 'number' && val.votes >= 0 ? val.votes : 0,
        }));

      const totalVotes = optionEntries.reduce((sum, item) => sum + item.votes, 0);
      const expired = isExpired(data.expiresAt) || data.status !== 'active';

      onData({
        status: expired ? 'expired' : 'ok',
        data: {
          id,
          question: data.question,
          options: optionEntries,
          totalVotes,
          createdAt: data.createdAt,
          expiresAt: data.expiresAt,
          pollStatus: data.status,
        },
      });
    },
    (error) => {
      onError(error);
    }
  );

  return unsubscribe;
}

/**
 * Returns the optionId previously selected in this browser for the given poll, if any.
 * Note: Browser localStorage is only a convenience safeguard against accidental
 * repeated voting — it does NOT guarantee secure one-person-one-vote without authentication.
 */
export function getLocalVote(pollId) {
  try {
    return window.localStorage.getItem(`${VOTE_STORAGE_PREFIX}${pollId}`) || null;
  } catch {
    return null;
  }
}

function setLocalVote(pollId, optionId) {
  try {
    window.localStorage.setItem(`${VOTE_STORAGE_PREFIX}${pollId}`, optionId);
  } catch {
    // Ignore storage quota / private mode failures
  }
}

/**
 * Casts an anonymous vote using an atomic RTDB transaction on the selected option's count.
 */
export async function castPollVote(pollId, optionId) {
  if (!isValidShareId(pollId)) {
    throw new Error('Invalid poll ID.');
  }
  if (!/^option\d{1,2}$/.test(optionId)) {
    throw new Error('Invalid poll option.');
  }

  if (getLocalVote(pollId)) {
    throw new Error('A vote has already been recorded from this browser.');
  }

  const rtdb = assertRealtimeDb();
  const votesRef = ref(rtdb, `polls/${pollId}/options/${optionId}/votes`);

  const result = await runTransaction(
    votesRef,
    (currentVotes) => {
      if (currentVotes === null) {
        return undefined; // Abort cleanly if option does not exist on server
      }
      if (typeof currentVotes === 'number' && currentVotes >= 0) {
        return currentVotes + 1;
      }
      return undefined;
    },
    { applyLocally: false }
  );

  if (!result.committed) {
    throw new Error('Could not record your vote. The poll may be closed or expired.');
  }

  setLocalVote(pollId, optionId);
  return true;
}
