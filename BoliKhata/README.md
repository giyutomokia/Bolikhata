# BoliKhata — Voice-first digital ledger

A mobile-first prototype for local merchants to record customer credit and repayments using natural speech or typing. It prioritizes explicit confirmation, duplicate prevention, local persistence and quick balance checks.

## Features
- Responsive merchant dashboard with outstanding balance, customers and transaction history.
- Voice input through the browser Web Speech API; Hindi/Hinglish/Telugu/English locale selector.
- Lightweight deterministic parser for common Hindi/Hinglish transaction phrases and basic Telugu intent words.
- Review screen before saving; uncertain or incomplete parses are never committed automatically.
- Local browser persistence using `localStorage`; ledger is available offline after the app has been loaded/cached.
- Duplicate customer matching (case-insensitive exact name match).
- Credit and repayment entries; prevents repayments above outstanding balance.
- Single- and multi-customer balance queries with on-screen and spoken responses.
- Speech confirmations, one-step undo, CSV ledger export and reminder preview (no message is sent).
- Example utterances, setup guide, tests and pitch assets.

## Requirements
- Node.js 18.17+ (Node 20 LTS recommended)
- npm
- Chrome or another browser with Web Speech API support for voice input. Speech recognition may require internet and browser permissions; typed entry works without it.

## Run locally
```bash
npm install
npm run dev
```
Open http://localhost:3000.

## Validate
```bash
npm test
npm run build
```

## Deploy (Vercel)
1. Push this folder to a public GitHub repository.
2. Import the repository at https://vercel.com/new.
3. Framework preset: Next.js. Build command: `npm run build`; output: default.
4. Deploy and test voice permission, transaction confirmation, refresh persistence and mobile layout on the live URL.

## GitHub
```bash
git init
git add .
git commit -m "Build BoliKhata voice-first ledger prototype"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/bolikhata.git
git push -u origin main
```
Replace the remote with your actual public repository URL. No GitHub repository is created by this ZIP.

## Data and privacy
The ledger is stored in the browser's localStorage on the current device/browser profile. It is not synced, encrypted, backed up or shared across devices. Do not use real customer financial information in this prototype. Clear browser storage only if you intend to erase the ledger.

## Voice and language limitations
- The locale selector requests `hi-IN`, `te-IN` or `en-IN` from the browser; actual language availability depends on browser/device speech services.
- The parser is a prototype, not a general-purpose speech understanding model. It supports common numeric amounts, a small set of Hindi/Hinglish number words and common intents. Always review the customer, amount and transaction type.
- Text-to-speech uses the browser speech synthesis engine. If no suitable voice is installed or audio is muted, the balance remains visible on screen.
- Browser text-to-speech availability and voice quality vary by device.

## Deliberate demo boundaries
- SMS/WhatsApp reminders are previews only; no message is delivered.
- PWA service worker is a minimal offline shell cache, not a complete offline deployment guarantee.
- LocalStorage is suitable for a demo, not production financial records. Production requires authenticated accounts, encrypted server storage, audit logs, backups, consent, security review and reliable language understanding.

## Suggested demo phrases
- `Ramesh ko 500 rupaye udhaar`
- `Ramesh paid 200`
- `Ramesh ka balance`
- `Sita ne 300 rupaye diye`
