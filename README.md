
# BoliKhata – Voice-First Digital Ledger

**BoliKhata** is a multilingual, voice-first digital ledger designed to help small merchants manage customer credit, record payments, and check outstanding balances using natural language.

The application supports Hindi, Hinglish, Telugu, and English interactions, making everyday ledger management simpler and more accessible.

## Features

- **Voice input:** Speak transactions using the browser's speech recognition feature.
- **Multilingual support:** Language selection for Hindi, Hinglish, Telugu, and English.
- **Smart transaction parsing:** Identifies customer names, amounts, credit entries, and payments.
- **Customer ledger:** Maintain individual customer transaction histories.
- **Balance enquiries:** Check one or multiple customer balances using natural language.
- **Voice responses:** Hear transaction confirmations and balance information.
- **Payment tracking:** Record customer repayments and validate payments against outstanding balances.
- **Duplicate customer detection:** Helps identify existing customer records.
- **Transaction confirmation:** Review parsed details before saving ledger changes.
- **Persistent storage:** Saves ledger information in browser local storage.

## Technology Stack

| Technology | Purpose |
|---|---|
| Next.js 14 | Application framework |
| React | User interface |
| TypeScript | Application logic and type safety |
| Browser Speech Recognition API | Voice input |
| Browser Speech Synthesis API | Spoken responses |
| Local Storage | Persistent local ledger data |
| Vitest | Unit testing |

## Prerequisites

Install the following before running the project:

- Node.js (18.17 or later recommended)
- npm
- Git
- A modern browser such as Google Chrome

Check your installation:

```bash
node -v
npm -v
```

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/BoliKhata.git
```

### 2. Navigate to the project directory

```bash
cd BoliKhata
```

### 3. Install dependencies

```bash
npm install
```

### 4. Run the development server

```bash
npm run dev
```

### 5. Open the application

Visit:

```text
http://localhost:3000
```

The application should now be running locally.

## Example Voice Commands

You can try commands such as:

| Action | Example |
|---|---|
| Add credit | Add Ramesh 500 |
| Add credit | Ramesh add 500 |
| Record payment | Ramesh paid 200 |
| Check balance | What is the balance of Ramesh? |
| Multiple balances | What is the balance of Lasya and Ramesh? |
| Telugu balance | రమేష్ బాలన్స్ ఎంత? |

After interpreting a transaction, review the customer name, amount, and transaction type before confirming it.

## Running Tests

Run the unit test suite:

```bash
npm test
```

## Production Build

Create a production build:

```bash
npm run build
```

Start the production server:

```bash
npm start
```

## Data Storage

BoliKhata currently uses browser local storage to persist ledger information.

- Data remains available after refreshing the same browser.
- Data is stored locally on the device.
- The prototype does not currently provide automatic cloud synchronization or cross-device backup.
- Clearing browser site data may remove locally stored ledger records.

## Browser Compatibility

Voice recognition and speech synthesis depend on browser and operating-system support.

Google Chrome is recommended for testing voice interactions. Telugu speech output depends on the availability of a suitable Telugu voice on the device.

Text-based transaction entry is also available.

## Project Structure

```text
BoliKhata/
├── app/
│   ├── page.tsx
│   ├── layout.tsx
│   └── globals.css
├── lib/
│   ├── parser.ts
│   └── ledger.ts
├── tests/
│   ├── parser.test.ts
│   └── ledger.test.ts
├── package.json
├── package-lock.json
├── tsconfig.json
├── next.config.js
└── README.md
```

## Project Vision

BoliKhata aims to make digital bookkeeping accessible to small merchants through familiar languages and natural voice interactions.

By reducing the effort required to record transactions and check outstanding balances, the project aims to support more organized everyday business operations.

## Current Prototype Limitations

- Ledger data is stored locally in the browser.
- Speech recognition accuracy varies by language and device.
- Cloud synchronization and multi-user access are not yet implemented.
- Payment reminders are prototype functionality and are not automatically delivered.

## License

This project is currently a prototype developed for demonstration and evaluation purposes.
