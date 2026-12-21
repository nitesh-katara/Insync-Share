import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL?.trim() || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || '',
};

const recaptchaSiteKey = import.meta.env.VITE_FIREBASE_RECAPTCHA_SITE_KEY?.trim() || '';

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

export const isFirestoreConfigured = isFirebaseConfigured;
export const isRealtimeDbConfigured = Boolean(
  isFirebaseConfigured && firebaseConfig.databaseURL
);

let app = null;
let db = null;
let rtdb = null;
let appCheckInitialized = false;

if (isFirebaseConfigured) {
  // Reuse existing initialized Firebase app when present
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  db = getFirestore(app);

  if (firebaseConfig.databaseURL) {
    rtdb = getDatabase(app);
  }

  // Optional App Check protection for anonymous writes (no authentication required)
  if (typeof window !== 'undefined' && recaptchaSiteKey && !appCheckInitialized) {
    try {
      initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider(recaptchaSiteKey),
        isTokenAutoRefreshEnabled: true,
      });
      appCheckInitialized = true;
    } catch {
      // Avoid crashing if App Check is already initialized in HMR
    }
  }
}

export { app, db, rtdb };

export function assertFirestore() {
  if (!db) {
    throw new Error(
      'Firebase Firestore is not configured yet. Add your VITE_FIREBASE_* credentials in .env.local.'
    );
  }
  return db;
}

export function assertRealtimeDb() {
  if (!rtdb) {
    throw new Error(
      'Firebase Realtime Database is not configured yet. Add your VITE_FIREBASE_DATABASE_URL and Firebase credentials in .env.local.'
    );
  }
  return rtdb;
}
