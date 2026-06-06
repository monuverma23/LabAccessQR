import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import config from '../../firebase-applet-config.json';

// In AI Studio, Firebase configuration is usually loaded from firebase-applet-config.json
const firebaseConfig = config;

export const isFirebaseConfigured = firebaseConfig.apiKey !== "MISSING_API_KEY";

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const db = getFirestore(app);
export const auth = getAuth(app);

// Connectivity check
if (isFirebaseConfigured) {
  const testConnection = async () => {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error("Please check your Firebase configuration or internet connection.");
      }
    }
  };
  testConnection();
}
