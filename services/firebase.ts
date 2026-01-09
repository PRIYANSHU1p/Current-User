
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { 
  initializeFirestore, 
  persistentLocalCache, 
  persistentMultipleTabManager 
} from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyCGKyKhJszVP7277mzEW9PJtc3GW_gs-vg",
  authDomain: "love-c6f0c.firebaseapp.com",
  projectId: "love-c6f0c",
  storageBucket: "love-c6f0c.firebasestorage.app",
  messagingSenderId: "319024105612",
  appId: "1:319024105612:web:8d8f70613aa8b0e5a013a9",
  measurementId: "G-91H20YE5XC"
};

// Initialize Firebase once
const app = initializeApp(firebaseConfig);

// Export Auth
export const auth = getAuth(app);

// Initialize Firestore with modern persistent cache (Fixes deprecation warning)
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
});

// Export Storage for heavy payloads (Audio/Wallpapers)
export const storage = getStorage(app);

export default app;
