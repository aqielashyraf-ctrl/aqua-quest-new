import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously, setPersistence, browserSessionPersistence } from "firebase/auth";
import { getDatabase } from "firebase/database";

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

export const firebaseReady = Object.values(config).every(Boolean);
let auth = null;
let db = null;

if (firebaseReady) {
  const app = initializeApp(config, "aquaQuestNew");
  auth = getAuth(app);
  db = getDatabase(app);
}

export async function getPlayerId() {
  if (!auth) throw new Error("Firebase is not configured yet. Copy your existing .env file into this project folder.");
  await setPersistence(auth, browserSessionPersistence);
  if (!auth.currentUser) await signInAnonymously(auth);
  return auth.currentUser.uid;
}

export { db };