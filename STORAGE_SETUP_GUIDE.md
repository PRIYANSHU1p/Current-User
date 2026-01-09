# 🛡️ Storage Uplink CORS Configuration Guide

This guide provides the necessary steps to resolve "Storage node unreachable" and "Neural link timed out" errors by correctly configuring the Firebase Storage bucket to accept cross-origin binary uploads.

## 🛠️ One-Time Setup Instructions

### 1. Prepare the Configuration
A `cors.json` file has been added to your project root. Ensure its content matches the required standard for binary uploads.

### 2. Install and Authenticate CLI
You need the **Google Cloud SDK (gcloud CLI)** to apply these settings.
1. **Download:** [Install the Google Cloud SDK](https://cloud.google.com/sdk/docs/install).
2. **Login:** Open your terminal and run:
   ```bash
   gcloud auth login
   ```
3. **Select Project:** Set your active project to `love-c6f0c`:
   ```bash
   gcloud config set project love-c6f0c
   ```

### 3. Apply CORS Policy
Run the following command to update your storage bucket's CORS policy:
```bash
gsutil cors set cors.json gs://love-c6f0c.firebasestorage.app
```

---

## 🔍 Diagnostic Explanation

### Why did uploads fail?
The application uses `uploadBytesResumable`, which relies on the **XMLHttpRequest** or **Fetch API** to transmit binary data. When the app is hosted on a domain (like Google AI Studio) different from the storage endpoint, the browser performs a "Preflight" check (an `OPTIONS` request). 

If the bucket is not configured with a CORS policy, it refuses the preflight request. The browser then blocks the actual upload, causing the application's internal `withTimeout` watchdog to trigger a "Neural link timed out" error because the storage node never acknowledges the start of the stream.

### Why this fix works:
By applying the `cors.json` policy, you are explicitly instructing the Firebase Storage nodes to:
1. **Trust the Origin:** Allow requests from any origin (`*`), which is necessary for dynamic preview environments.
2. **Allow Methods:** Permit `PUT` and `POST` methods required for binary streaming.
3. **Expose Headers:** Allow the browser to read the `x-goog-resumable` and `Location` headers used to track upload progress.

---

## 🔒 Safety Guarantees
- **Storage Only:** This modification applies exclusively to the Firebase Storage bucket configuration.
- **Data Integrity:** No existing files, collections, or documents in Firestore or Storage are modified or deleted.
- **Rules Unchanged:** Your Firebase Security Rules (IAM) remain the primary defense; this simply fixes the "handshake" between the browser and the server.
- **Zero Downtime:** The change takes effect almost instantly without requiring a redeploy of the application code.