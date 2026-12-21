<div align="center">

<svg width="56" height="56" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M16 4a12 12 0 1 1-10.39 6" stroke="#2563EB" stroke-width="4.6" stroke-linecap="round"/>
  <circle cx="16" cy="16" r="4.2" fill="#3B82F6"/>
</svg>

# Insync Share

**Instant, anonymous sharing for text, files, and live polls.**  
No sign-ups. No accounts. No usernames. Just a 5-character code.

[![Live Demo](https://img.shields.io/badge/Live-insync--share.web.app-2563EB?style=for-the-badge&logo=firebase&logoColor=white)](https://insync-share.web.app)
[![React](https://img.shields.io/badge/React-18-111111?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-6-111111?style=for-the-badge&logo=vite&logoColor=646CFF)](https://vite.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-111111?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)](https://tailwindcss.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-111111?style=for-the-badge)](LICENSE)

[**Open Live App →**](https://insync-share.web.app)

</div>

---

## Overview

**Insync Share** is a minimalist, OLED pitch-black (`#000000`) sharing utility designed to feel like a fast desktop app rather than a traditional website.

Open the site, drop what you want to share, and get a **5-character case-sensitive code** (plus a direct link and scannable QR code) that expires automatically after **24 hours**.

- **Zero friction:** No login, no registration, no profiles, no custom handles.
- **Only three focused tools:** Text Sharing, File Sharing, and Live Poll.
- **Mobile-first & desktop-grade:** Fixed `100dvh` viewport shells with dedicated thin internal scroll panes and a crisp floating bottom mode switcher.

---

## Features

### 1. Text Sharing (`/text`, `/t/:code`)
- Distraction-free editor directly on a pitch-black canvas (no toolbar clutter).
- Keyboard shortcut `Ctrl / ⌘ + Enter` to publish immediately.
- Clean borderless reading view preserving exact formatting and line breaks.
- Dedicated internal scrollbar for long snippets, keeping the header and dock locked.
- Fixed-width **Copy** and **Copy link** buttons with zero layout shift.

### 2. File Sharing (`/file`, `/f/:code`)
- Upload **1 to 5 files on a single 5-character code** (up to 25 MB each by default).
- Supports drag-and-drop, Browse Files, and clipboard paste (`Ctrl + V`).
- Real combined byte-weighted upload progress bar powered by Cloudinary XHR uploads.
- Client-side **MIME + extension + magic-byte header validation** (blocks executables & SVG XSS scripts).
- Preserves **exact original file format and filename** on download (prevents unwanted `.jxl` transcoding on images and handles `raw/` assets cleanly).
- Clean metadata-only storage in Cloud Firestore — actual file binaries never touch Firestore.

### 3. Live Poll (`/poll`, `/p/:code`)
- Editorial **Live Ballot** composer with headline question input, numbered choices (`01`–`10`), keyboard navigation (`Enter` to jump/add, `Backspace` on empty to remove), and inline hover remove controls.
- Real-time synchronization across connected devices via **Firebase Realtime Database**.
- Atomic transaction-based voting (`runTransaction`) with animated horizontal result bars.
- Transparently notes that browser storage limits accidental repeat votes locally without pretending to be authenticated one-person-one-vote enforcement.

### 4. Share Codes, QR & Lookup
- Cryptographically random **5-character case-sensitive alphanumeric codes** (`crypto.getRandomValues` with rejection sampling, `62⁵ ≈ 916M` combinations).
- Built-in **`Have a code?`** lookup bar (press `/` on desktop) resolving text, file, and poll codes in parallel.
- Split success screen with tappable share code, **Copy code**, **Copy link**, **Native Share**, expiration time, and scannable **QR code**.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite 6, React Router 6, Tailwind CSS 3 |
| Icons & QR | Lucide React, `qrcode.react` |
| Text & File Metadata | Firebase Cloud Firestore (no Auth, no Storage) |
| Live Polls | Firebase Realtime Database |
| File Hosting | Cloudinary (restricted unsigned upload preset) |
| Deployment & Headers | Firebase Hosting (SPA rewrites + strict CSP/HSTS) |

---

## Security Design

Even without user accounts, Insync Share enforces strict defense-in-depth:

- **No private secrets in frontend or Git:** `.env.local` is gitignored. Cloudinary API secrets and Firebase Admin credentials are never used client-side.
- **Strict Firestore Security Rules ([firestore.rules](firestore.rules)):** Blocks collection `list` enumeration, allows `get` only for missing (404) or unexpired documents, validates schema/sizes/Cloudinary HTTPS URLs on `create`, and makes published records immutable (`update, delete: false`).
- **Strict Realtime Database Rules ([database.rules.json](database.rules.json)):** Blocks `/polls` listing, locks `question`/`options`/`status`/`expiresAt` after creation, and restricts subsequent writes strictly to `votes === data.val() + 1` while active and unexpired.
- **Hardened HTTP Headers ([firebase.json](firebase.json)):** Content Security Policy (CSP), HSTS (`preload`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Cross-Origin-Opener-Policy: same-origin`, `Referrer-Policy`, and locked `Permissions-Policy`.
- **Optional App Check:** Ready for reCAPTCHA v3 via `VITE_FIREBASE_RECAPTCHA_SITE_KEY` (no user login required).

> See [SETUP.md](SETUP.md) for Cloudinary preset lockdown, Google Cloud API key domain restrictions, and automated expiration cleanup strategies.

---

## Project Structure

```text
src/
├── cloudinary/              # Validation (magic bytes), XHR upload, original-format download
├── components/              # Logo, FloatingDock, TopBar, ToastContext, ShareSuccessView, SyncDeck
├── features/
│   ├── text-sharing/        # TextEditorPage, TextViewerPage, textShareService
│   ├── file-sharing/        # FileUploadPage, FileViewerPage, fileShareService
│   └── live-poll/           # PollCreatePage, PollViewerPage, pollService
├── firebase/                # Firebase init (Firestore, RTDB, optional App Check — no Auth)
├── hooks/                   # Document title hook
├── pages/                   # HomePage (animated Flat Deck + 3D cuboid flip + code lookup)
├── styles/                  # Tailwind base, pitch-black OLED tokens, .scroll-pane, deck keyframes
├── utils/                   # Cryptographic 5-char ID generator, expiration helpers, formatting
├── App.jsx                  # Lazy-loaded routes & fixed 100dvh shell
└── main.jsx
```

---

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**  
   Copy `.env.example` to `.env.local` and fill in your own Firebase Web App and Cloudinary unsigned preset values:
   ```env
   VITE_FIREBASE_API_KEY=
   VITE_FIREBASE_AUTH_DOMAIN=
   VITE_FIREBASE_DATABASE_URL=
   VITE_FIREBASE_PROJECT_ID=
   VITE_FIREBASE_MESSAGING_SENDER_ID=
   VITE_FIREBASE_APP_ID=
   VITE_FIREBASE_RECAPTCHA_SITE_KEY=   # Optional: App Check (public key only)

   VITE_CLOUDINARY_CLOUD_NAME=
   VITE_CLOUDINARY_UPLOAD_PRESET=      # Must be UNSIGNED
   VITE_MAX_UPLOAD_MB=25
   VITE_PUBLIC_APP_URL=https://insync-share.web.app
   ```

3. **Run locally**
   ```bash
   npm run dev
   ```

4. **Build & deploy**
   ```bash
   npm run build
   firebase deploy --only hosting,firestore:rules,database
   ```

---

## Expiration & Anonymous Limitations

- Shares default to a **24-hour expiration** enforced on both client checks and server rules (`expiresAt > request.time` / `expiresAt > now`).
- Hiding expired shares stops serving them immediately; use **Firestore TTL** on `expiresAt` plus scheduled cleanup for RTDB/Cloudinary to delete stale storage automatically (details in [SETUP.md](SETUP.md)).
- Anonymous polls use `localStorage` to discourage accidental duplicate votes; true one-person-one-vote requires authentication or server-side identity.

---

<div align="center">

Made with ❤️ by **Nitesh Katara**  
[insync-share.web.app](https://insync-share.web.app)

</div>
