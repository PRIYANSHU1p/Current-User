
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";
import { UserProfile } from "../types";

/**
 * USER DATA MANAGER (NEURAL PERSISTENCE LAYER)
 * Standardizes document access to users/{uid} as requested.
 */

const sanitizeForFirestore = (data: any): any => {
  if (data === undefined || data === null) return null;
  if (Array.isArray(data)) return data.map(v => sanitizeForFirestore(v));
  if (typeof data === 'object') {
    if (data instanceof Date) return data.toISOString();
    const clean: any = {};
    Object.keys(data).forEach(key => {
      const value = data[key];
      const sanitized = sanitizeForFirestore(value);
      if (sanitized !== undefined) clean[key] = sanitized;
    });
    return clean;
  }
  return data;
};

export const saveUserData = async (uid: string, data: any) => {
  // CRITICAL: Block any sync attempt if UID is not provided
  if (!uid || typeof uid !== 'string') return;

  try {
    const userRef = doc(db, "users", uid);
    const sanitizedData = sanitizeForFirestore(data);
    
    await setDoc(userRef, {
      ...sanitizedData,
      lastUpdated: serverTimestamp()
    }, { merge: true });
  } catch (err: any) {
    if (err.code !== 'permission-denied' && err.code !== 'unavailable') {
      console.error("Neural Sync Failure:", err);
    }
  }
};

export const getUserData = async (uid: string): Promise<any | null> => {
  // CRITICAL: Block any retrieval attempt if UID is missing
  if (!uid || typeof uid !== 'string') return null;

  try {
    const userRef = doc(db, "users", uid);
    const docSnap = await getDoc(userRef);
    
    if (docSnap.exists()) {
      return docSnap.data();
    }
    return null;
  } catch (err: any) {
    if (err.code === 'permission-denied') return null;
    console.error("Neural Retrieval Failure:", err);
    return null;
  }
};

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: number | null = null;
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = window.setTimeout(() => func(...args), wait);
  };
}
