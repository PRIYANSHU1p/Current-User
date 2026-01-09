
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db, auth } from "./firebase";

/**
 * NEURAL AUDIO HANDLER
 * Redirected to unified users/{uid} document.
 */

let currentAudio: HTMLAudioElement | null = null;
let spaceOscillator: { stop: () => void } | null = null;

export const saveUserAudioPreference = async (uid: string, audioUrl: string | 'default') => {
  if (!uid) return;

  try {
    const userRef = doc(db, "users", uid);
    // Store only metadata as requested
    await setDoc(userRef, {
      audio: {
        url: audioUrl,
        enabled: true,
        name: audioUrl === 'default' ? 'Synthesized Alert' : 'Custom Uplink',
        updatedAt: new Date().toISOString()
      }
    }, { merge: true });
  } catch (err: any) {
    // Permission errors handled silently during auth transitions
  }
};

export const loadUserDefaultAudio = async (uid: string): Promise<string | 'default'> => {
  if (!uid) return 'default';

  try {
    const userRef = doc(db, "users", uid);
    const docSnap = await getDoc(userRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      return data.audio?.url || 'default';
    }
  } catch (err: any) {
    // Default to 'default' on any access error
  }
  return 'default';
};

export const playAudioForUser = (audioData: string | 'default', onEnd?: () => void) => {
  stopAudioForUser();

  if (!audioData || audioData === 'default') {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(440, audioCtx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.5);
    
    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 1.0);

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 1.0);
    
    spaceOscillator = { stop: () => { try { oscillator.stop(); } catch(e) {} } };
    setTimeout(() => { if (onEnd) onEnd(); }, 1000);
  } else {
    currentAudio = new Audio(audioData);
    currentAudio.play().catch(err => {
      console.warn("Audio playback inhibited:", err);
      if (onEnd) onEnd();
    });
    if (onEnd) {
      currentAudio.onended = onEnd;
    }
  }
};

export const stopAudioForUser = () => {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if (spaceOscillator) {
    spaceOscillator.stop();
    spaceOscillator = null;
  }
};
