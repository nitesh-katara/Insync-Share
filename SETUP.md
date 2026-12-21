# Insync Share — Setup, Security & Deployment Guide

Insync Share is a completely anonymous sharing platform (**no authentication, no accounts, no usernames**).

---

## 1. Environment Variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```env
# Firebase Web App Config (Project Settings → General → Your Apps)
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_DATABASE_URL=https://your-project-default-rtdb.firebaseio.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id

# Optional: Firebase App Check (public reCAPTCHA v3 site key)
VITE_FIREBASE_RECAPTCHA_SITE_KEY=

# Cloudinary Unsigned Upload (NEVER put API Secret here)
VITE_CLOUDINARY_CLOUD_NAME=your-cloud-name
VITE_CLOUDINARY_UPLOAD_PRESET=your-unsigned-preset

# Optional limits & canonical URL
VITE_MAX_UPLOAD_MB=25
VITE_PUBLIC_APP_URL=https://insync-share.web.app
```

> **Note:** Replace `.firebaserc`'s `"default"` project ID if your existing Firebase project ID differs from `insync-share`.

---

## 2. Firebase Services Required

Enable ONLY these services in your existing Firebase project:

1. **Cloud Firestore** — stores `textShares` and `fileShares` (metadata only).
2. **Realtime Database** — stores `polls` for instant live vote synchronization.
3. **Firebase Hosting** — serves the built Vite SPA (`dist/`).
4. **Firebase App Check (Recommended)** — protects anonymous endpoints using reCAPTCHA v3 without requiring user accounts.

Do **NOT** enable Firebase Authentication or Firebase Storage.

---

## 3. Cloudinary Unsigned Upload Preset Setup

1. Open **Cloudinary Console → Settings → Upload → Upload presets**.
2. Click **Add upload preset**.
3. Set **Signing Mode** to **Unsigned**.
4. Set **Folder** to `insync-share`.
5. Configure strict restrictions:
   - **Allowed formats:** `png, jpg, jpeg, webp, gif, avif, bmp, mp4, webm, mov, mp3, wav, ogg, m4a, pdf, txt, csv, md, json, doc, docx, xls, xlsx, ppt, pptx, rtf, zip, gz, tar, 7z, rar`
   - **Max file size:** `26214400` bytes (25 MB) — match `VITE_MAX_UPLOAD_MB`.
   - Disable **Overwrite** and disable **Use filename as public ID** (use random public IDs).
   - Disallow `svg`, `html`, `js`, and executable formats.
6. Save the preset and copy its **Preset name** + your **Cloud name** into `.env.local`.
7. **Never** copy your Cloudinary API Secret into the frontend or `.env.local`.

---

## 4. Deploy Rules & Hosting

After `npm run build`:

```bash
# Deploy Firestore security rules
firebase deploy --only firestore:rules

# Deploy Realtime Database security rules
firebase deploy --only database

# Deploy Hosting (SPA rewrites + security headers)
firebase deploy --only hosting

# Or deploy everything together
firebase deploy
```

> **Tip:** Before deploying Firestore rules, update the regex in `firestore.rules` to include your exact Cloudinary cloud name:
> `request.resource.data.fileUrl.matches('^https://res\\.cloudinary\\.com/YOUR_CLOUD_NAME/.+')`

---

## 5. Anonymous Security & Honest Limitations

Because Insync Share intentionally has **no authentication**:

- **Live Poll Repeat-Vote Protection:** Browser `localStorage` prevents accidental duplicate voting from the same browser session, and Realtime Database rules restrict every vote write to `newData.val() === data.val() + 1`. However, clearing browser data or using multiple devices allows voting again. True one-person-one-vote requires authentication or server-side identity checks.
- **Abuse / Spam Prevention:** Combine strict schema rules (already included) with **Firebase App Check (reCAPTCHA v3)** and Cloudinary upload preset restrictions.
- **Firestore `get` vs `list`:** Both `textShares` and `fileShares` deny `list` queries so visitors cannot enumerate other people's links. Only someone possessing the exact 10-character cryptographically random share ID (`~59.5` bits of entropy) can load it.

---

## 6. Expiration & Automated Cleanup Strategy

The app checks `expiresAt` on the client **and** enforces `expiresAt > request.time` in Firestore rules and `expiresAt > now` in Realtime Database rules so expired links stop serving immediately.

However, **hiding expired shares does NOT delete stored records or Cloudinary files automatically**.

Practical cleanup strategies:
1. **Firestore TTL Policy (Zero code):** In Google Cloud / Firebase Console → Firestore → **TTL**, create a TTL policy on the `expiresAt` field for both `textShares` and `fileShares`. Firestore automatically deletes expired documents in the background.
2. **Cloudinary Auto-Cleanup:** Enable an Auto-Backup / Lifecycle rule or run a daily scheduled job (e.g. GitHub Actions cron or Cloud Functions on Blaze plan) using the Cloudinary Admin API (`api.delete_resources_by_prefix` or deleting by `publicId` where `created_at < now - 24h`) and removing expired RTDB `polls`.
3. **RTDB Cleanup:** Run a small scheduled cleanup script (e.g. daily GitHub Action with a restricted service account) deleting any `/polls/{id}` whose `expiresAt < Date.now()`.
