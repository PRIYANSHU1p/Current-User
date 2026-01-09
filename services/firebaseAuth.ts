
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  sendEmailVerification, 
  sendPasswordResetEmail, 
  onAuthStateChanged,
  User
} from "firebase/auth";
import { auth } from "./firebase";

/**
 * AUTH SERVICE LOGIC (Modular v9)
 */

export const signUpUser = async (email: string, password: string) => {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  await sendEmailVerification(userCredential.user);
  return userCredential.user;
};

export const loginUser = async (email: string, password: string) => {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  return userCredential.user;
};

export const logoutUser = async () => {
  await signOut(auth);
};

export const resetPassword = async (email: string) => {
  await sendPasswordResetEmail(auth, email);
};

export const resendVerification = async () => {
  if (auth.currentUser) {
    await sendEmailVerification(auth.currentUser);
  }
};

export const observeAuthState = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback);
};

// Tactical Error Translator
export const translateAuthError = (code: string): string => {
  switch (code) {
    case 'auth/invalid-email': return 'Invalid Neural ID format.';
    case 'auth/user-disabled': return 'Access ID suspended by Core Command.';
    case 'auth/user-not-found': return 'Neural ID not recognized in database.';
    case 'auth/wrong-password': return 'Verification mismatch. Check access key.';
    case 'auth/email-already-in-use': return 'Neural ID already synced to another user.';
    case 'auth/weak-password': return 'Access key too simple. Upgrade security.';
    case 'auth/too-many-requests': return 'Terminal locked due to excessive failed attempts.';
    default: return 'Signal interference. Please retry uplink.';
  }
};
