
import { ref, uploadBytesResumable, getDownloadURL, UploadTask } from "firebase/storage";
import { storage, auth } from "./firebase";

/**
 * STORAGE SERVICE (NEURAL BLOB UPLINK)
 * Optimized for direct binary transmission.
 * Converts all inputs (including AI Base64) to Blobs to prevent memory leaks.
 */

export const UPLINK_TIMEOUT_MS = 300000; // 5 minute deadline to allow for 50MB on slow connections
const MAX_MEDIA_SIZE = 50 * 1024 * 1024; // 50MB Safety Limit

/**
 * Converts a Base64 data URL to a binary Blob.
 * This is significantly more memory-efficient for Firebase uploads than uploadString.
 */
const base64ToBlob = (base64Data: string): Blob => {
  const parts = base64Data.split(';base64,');
  const contentType = parts[0].split(':')[1];
  const raw = window.atob(parts[1]);
  const rawLength = raw.length;
  const uInt8Array = new Uint8Array(rawLength);

  for (let i = 0; i < rawLength; ++i) {
    uInt8Array[i] = raw.charCodeAt(i);
  }

  return new Blob([uInt8Array], { type: contentType });
};

/**
 * NEURAL WATCHDOG
 * Ensures the uplink doesn't hang the UI indefinitely.
 */
export const withTimeout = <T>(
  promise: Promise<T>, 
  timeoutMs: number, 
  errorMessage: string,
  onTimeout?: () => void
): Promise<T> => {
  let timeoutId: any;
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      if (onTimeout) onTimeout();
      reject(new Error(errorMessage));
    }, timeoutMs);
  });
  
  return Promise.race([promise, timeout]).finally(() => {
    if (timeoutId) clearTimeout(timeoutId);
  });
};

/**
 * UPLOAD TO NEURAL STORAGE
 * Unified handler for all media types.
 */
export const uploadToNeuralStorage = async (
  path: string, 
  data: File | Blob | string
): Promise<string> => {
  const user = auth.currentUser;
  if (!user) throw new Error("Authentication failure: Terminal not verified.");

  if (!data) throw new Error("Empty payload: Uplink aborted.");

  let blob: Blob;
  
  // 1. Unified Blob Conversion
  try {
    if (typeof data === 'string' && data.startsWith('data:')) {
      blob = base64ToBlob(data);
    } else if (data instanceof File || data instanceof Blob) {
      blob = data;
    } else {
      throw new Error("Invalid payload format.");
    }
  } catch (err) {
    throw new Error("Blob conversion failed: Corrupt data stream.");
  }

  // 2. Safety Check
  if (blob.size > MAX_MEDIA_SIZE) {
    throw new Error(`Payload exceeds safety limit (${(MAX_MEDIA_SIZE / 1024 / 1024).toFixed(0)}MB).`);
  }

  /**
   * UID-SCOPED PATHING
   * Satisfies Rule: match /users/{userId}/{allPaths=**}
   * Fixed with backticks for variable interpolation.
   */
  const filename = `${Date.now()}-${Math.random().toString(36).substring(7)}`;
  const fileRef = ref(storage, `users/${user.uid}/${path}/${filename}`);

  /**
   * RECURSIVE UPLINK ATTEMPT
   * Retries on timeout or network instability.
   */
  const attemptUplink = async (retriesRemaining: number): Promise<string> => {
    let activeTask: UploadTask | null = null;
    
    try {
      const uploadTaskExecution = async () => {
        // 3. Resumable Binary Uplink
        activeTask = uploadBytesResumable(fileRef, blob, {
          contentType: blob.type
        });
        
        await new Promise((resolve, reject) => {
          if (!activeTask) return reject(new Error("Task initialization failed."));
          activeTask.on('state_changed', 
            null, 
            (error) => reject(error), 
            () => resolve(true)
          );
        });
        
        return await getDownloadURL(fileRef);
      };

      // 4. Execution with Watchdog
      const downloadUrl = await withTimeout(
        uploadTaskExecution(), 
        UPLINK_TIMEOUT_MS, 
        "Neural link timed out: Storage node unreachable.",
        () => {
          if (activeTask) {
            console.warn("Storage uplink exceeded deadline. Aborting binary stream.");
            activeTask.cancel();
          }
        }
      );

      if (!downloadUrl) throw new Error("Invalid response: Metadata fetch failed.");
      return downloadUrl;

    } catch (error: any) {
      const isRetryable = error.message.includes('timed out') || 
                          error.message.includes('unreachable') || 
                          error.code === 'storage/retry-limit-exceeded';

      if (retriesRemaining > 0 && isRetryable) {
        console.warn(`Uplink disrupted. Re-initializing signal... (${retriesRemaining} attempts left)`);
        await new Promise(r => setTimeout(r, 2000 * (3 - retriesRemaining)));
        return attemptUplink(retriesRemaining - 1);
      }
      throw error;
    }
  };

  try {
    return await attemptUplink(2);
  } catch (error: any) {
    console.error("Storage Fault Detected:", error.message);
    throw error; 
  }
};
