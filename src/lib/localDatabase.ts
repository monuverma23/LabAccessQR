import { ContactFormData, PlayerRegistration } from '../types';

const STORAGE_KEYS = {
  registrations: 'newdelhi_local_registrations',
  contactMessages: 'newdelhi_local_contact_messages',
};

const safeParse = <T>(value: string | null, fallback: T): T => {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};

const readStorage = <T>(key: string, fallback: T): T => {
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }
  return safeParse<T>(window.localStorage.getItem(key), fallback);
};

const writeStorage = <T>(key: string, value: T) => {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  window.localStorage.setItem(key, JSON.stringify(value));
};

export interface LocalRegistration extends PlayerRegistration {
  id: string;
  createdAt: string;
}

export const saveLocalUserRegistration = async (data: PlayerRegistration): Promise<void> => {
  const existing = readStorage<LocalRegistration[]>(STORAGE_KEYS.registrations, []);
  const next: LocalRegistration = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    createdAt: new Date().toISOString(),
    ...data,
  };
  existing.push(next);
  writeStorage(STORAGE_KEYS.registrations, existing);
};

export const getLocalRegistrations = (): LocalRegistration[] => {
  return readStorage<LocalRegistration[]>(STORAGE_KEYS.registrations, []);
};

export const saveLocalContactMessage = async (data: ContactFormData): Promise<void> => {
  const existing = readStorage<(ContactFormData & { id: string; createdAt: string })[]>(STORAGE_KEYS.contactMessages, []);
  existing.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    createdAt: new Date().toISOString(),
    ...data,
  });
  writeStorage(STORAGE_KEYS.contactMessages, existing);
};

export const getLocalContactMessages = (): (ContactFormData & { id: string; createdAt: string })[] => {
  return readStorage<(ContactFormData & { id: string; createdAt: string })[]>(STORAGE_KEYS.contactMessages, []);
};
