import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApps, initializeApp } from 'firebase/app';
import { getAuth, getReactNativePersistence, initializeAuth, signInAnonymously } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};
export const cloudEnabled = Boolean(config.apiKey && config.projectId && config.appId);

let pending: ReturnType<typeof start> | undefined;

async function start() {
  if (!cloudEnabled) throw new Error('Firebase setup is required for this feature.');
  const existing = getApps()[0];
  const app = existing ?? initializeApp(config);
  const auth = existing
    ? getAuth(app)
    : initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  await auth.authStateReady();
  const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
  return { app, db: getFirestore(app), uid: user.uid };
}

export function connectCloud() {
  pending ??= start().catch((error: unknown) => {
    pending = undefined;
    throw error;
  });
  return pending;
}
