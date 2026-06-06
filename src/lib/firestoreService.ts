import { 
  collection, 
  addDoc, 
  serverTimestamp,
  getDocs,
  query,
  orderBy,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { ContactFormData, SportsEvent, PlayerRegistration } from '../types';
import { saveLocalContactMessage, saveLocalUserRegistration } from './localDatabase';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: any;
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Helper to wrap Firestore calls with a timeout
const withTimeout = <T>(promise: Promise<T>, timeoutMs: number = 8000): Promise<T> => {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => 
      setTimeout(() => reject(new Error("Request timed out. Please check your connection.")), timeoutMs)
    )
  ]);
};

export const submitContactForm = async (data: ContactFormData) => {
  if (!isFirebaseConfigured) {
    return saveLocalContactMessage(data);
  }

  const path = 'contactMessages';
  try {
    await withTimeout(addDoc(collection(db, path), {
      ...data,
      createdAt: serverTimestamp()
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const fetchSportsEvents = async (): Promise<SportsEvent[]> => {
  if (!isFirebaseConfigured) return [];

  const path = 'sportsEvents';
  try {
    const q = query(collection(db, path), orderBy('date', 'asc'));
    const snapshot = await withTimeout(getDocs(q));
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as SportsEvent[];
  } catch (error) {
    console.warn('Could not fetch events from Firestore, using fallbacks.');
    return [];
  }
};

export const registerPlayer = async (data: PlayerRegistration) => {
  if (!isFirebaseConfigured) {
    return saveLocalUserRegistration(data);
  }

  const path = 'registrations';
  try {
    await withTimeout(addDoc(collection(db, path), {
      ...data,
      createdAt: serverTimestamp()
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};
