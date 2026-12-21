<div align="center">

<img src="assets/logo.svg" width="56"/>

# Insync Share

**Instant, anonymous sharing for text, files, and live polls.**  
No sign-ups. No accounts. No usernames. Just a 5-character code.

[![Live Site](https://img.shields.io/badge/Live-insync--share.web.app-2563EB?style=for-the-badge&logo=firebase&logoColor=white)](https://insync-share.web.app)
[![Built with React](https://img.shields.io/badge/React-Vite-111111?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev)
[![Styled with Tailwind](https://img.shields.io/badge/Tailwind-CSS-111111?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)](https://tailwindcss.com)
[![Powered by Firebase](https://img.shields.io/badge/Firebase-Cloudinary-111111?style=for-the-badge&logo=firebase&logoColor=FFCA28)](https://firebase.google.com)

### [**Launch Insync Share →**](https://insync-share.web.app)

</div>

---

> **Note:** This repository is a **public showcase** for **Insync Share**. Source code is kept private to protect deployment configuration and backend architecture. Try every feature live at [**insync-share.web.app**](https://insync-share.web.app).

---

## Why I Built It

Sharing a quick snippet, a few files, or a fast group poll shouldn't require creating an account, logging in, or fighting cluttered web pages. **Insync Share** strips sharing down to its purest form: open the app, drop your content, and share a **5-character case-sensitive code**, link, or **QR code** — gone automatically after **24 hours**.

---

## Core Features

| Feature | What It Does |
| --- | --- |
| **Text Sharing** | Distraction-free pitch-black editor (`Ctrl / ⌘ + Enter` to publish), clean borderless reader, dedicated internal scrollbar, and fixed-width copy actions. |
| **File Sharing** | Upload **up to 5 files on one 5-character code** via drag-and-drop, browse, or paste. Magic-byte validation, combined upload progress, and exact original-format downloads. |
| **Live Poll** | Editorial **Live Ballot** composer (2–10 choices) with instant real-time vote sync across devices, atomic vote transactions, and animated result bars. |
| **Codes & QR** | Cryptographically random 5-character case-sensitive codes (`62⁵ ≈ 916M` combinations), quick **`Have a code?`** lookup (`/` shortcut), and instant scannable QR codes. |

---

## Design & Craft

- **OLED Pitch-Black (`#000000`)** aesthetic with restrained electric-blue (`#2563EB`) accents.
- **Custom Geometric Branding** — transparent **Signal Orb** logo and favicon.
- **Synchronized Hero Motion** — opaque physical bottom-to-top **Flat Deck** card shuffle synced to a **4-sided 3D cuboidal** flipping headline.
- **Desktop-App Feel** — fixed `100dvh` viewport shells across every screen with sleek thin internal scroll panes and a centered floating bottom mode switcher.
- **Responsive Everywhere** — tuned for compact mobile phones (`360px`–`430px`), tablets, and desktops with zero layout shift.

---


## Screenshots

### Desktop Experience

<div align="center">
  <img src="screenshots/home-desktop.PNG" width="720" alt="Insync Share Desktop Homepage" />
</div>

### Mobile Experience

<table>
  <tr>
    <td align="center" width="33%">
      <strong>Home</strong><br/><br/>
      <img src="screenshots/home-mobile.png" width="160" alt="Mobile Homepage" />
    </td>
    <td align="center" width="33%">
      <strong>Live Ballot</strong><br/><br/>
      <img src="screenshots/poll.png" width="160" alt="Mobile Live Poll" />
    </td>
    <td align="center" width="33%">
      <strong>Text Sharing</strong><br/><br/>
      <img src="screenshots/text.png" width="160" alt="Mobile Text Sharing" />
    </td>
  </tr>
  <tr>
    <td align="center">
      <strong>File Sharing</strong><br/><br/>
      <img src="screenshots/files.png" width="160" alt="Mobile File Sharing" />
    </td>
    <td align="center">
      <strong>Share Success & QR</strong><br/><br/>
      <img src="screenshots/share-qr.png" width="160" alt="Share Success and QR Code" />
    </td>
    <td></td>
  </tr>
</table>

---

## Tech Stack

- **Frontend:** React, Vite, React Router, Tailwind CSS, Lucide Icons, `qrcode.react`
- **Databases:** Cloud Firestore *(text & file metadata)*, Firebase Realtime Database *(live polls)*
- **File Delivery:** Cloudinary *(restricted unsigned uploads, original-format delivery)*
- **Hosting & Edge Security:** Firebase Hosting *(SPA rewrites, strict CSP, HSTS, COOP, Referrer & Permissions policies)*

---

## Security Highlights

- **Zero accounts / zero PII** — no authentication, profiles, tracking, or user collections.
- **Defense-in-depth validation** — MIME + extension + magic-byte header checks blocking executables and SVG scripts.
- **Immutable shares & enumeration protection** — collection listing blocked, strict server-side schema & expiration enforcement, and `+1`-only atomic poll vote rules.
- **Hardened networking** — strict Content Security Policy (CSP), HSTS (`preload`), `X-Frame-Options: DENY`, and `nosniff` headers.

---

<div align="center">

Designed & built with ❤️ by **Nitesh Katara**  
[**insync-share.web.app**](https://insync-share.web.app)

</div>
