# Northstar Pay — Payment Gateway Assignment

A responsive simulated payment gateway checkout built with the **MERN stack**: MongoDB, Express, React and Node.js. The frontend uses TypeScript, Vite and Redux Toolkit. No real payment provider or payment SDK is used.

> **Demo safety:** This project simulates a gateway; it does not move money. Use test card numbers only. Card number and CVV are transient request/form data and are never saved to browser history or MongoDB. Persisted transaction records contain only the card's last four digits and other non-sensitive metadata.

## Assignment requirements covered

- Cardholder name, card number, expiry, CVV, amount and INR/USD currency fields.
- Per-field validation on blur and while editing a field after it has been touched.
- Luhn card-number validation, auto-spacing and Visa / Mastercard / Amex detection.
- Expiry-date validation that rejects past dates; 3-digit CVV, or 4 digits for Amex.
- Live card preview.
- Payment lifecycle: Idle, Processing, Success, Failed and Timeout.
- Mock outcomes: approximately 60% success, 25% decline and 15% slow response.
- A 2-second normal response, an 8-second slow response and a 6-second frontend AbortController timeout.
- Up to three attempts per payment, reusing one `crypto.randomUUID()` transaction ID.
- Redux Toolkit for shared payment state and localStorage for refresh-persistent transaction history.
- Clickable transaction history with transaction receipt details.
- Friendly handling of declined payments, timeouts and network errors.
- Double-submit protection, accessible labels/error descriptions, focus management and responsive layouts.

## Technology

| Layer | Technology |
| --- | --- |
| Frontend | React 18, TypeScript, Vite |
| State | Redux Toolkit, React Redux |
| UI | Lucide React, responsive CSS |
| Backend | Node.js, Express, TypeScript |
| Database | MongoDB with Mongoose |
| Gateway | Local mock gateway; optionally routed through Express |

## Requirements

- Node.js 20+ (Node 22 recommended)
- npm`10+
- MongoDB connection string only when you want server-side transaction persistence

## Run the project

At the repository root:

```bash
npm install
npm run dev
```

The React app runs at `http://localhost:5173`. The Express API runs at `http://localhost:4000`.

Build both workspaces:

```bash
npm run build
```

Run only the frontend:

```bash
npm --workspace client run dev
npm --workspace client run build
```

Run only the backend:

```bash
npm --workspace server run dev
npm --workspace server run build
npm --workspace server run start
```

## Configure MongoDB and the Express API

The browser-only mock gateway works without MongoDB and is the default, so the frontend can be evaluated without a database. The Express/MongoDB path is available when you want the complete MERN flow.

1. Copy `.env.example` to `.env` in the repository root.
2. Set `MONGODB_URI` to your MongoDB connection string.
3. Keep `PORT=4000` and set `CLIENT_ORIGIN` to the frontend origin (locally `http://localhost:5173`).
4. Copy `client/.env.example` to `client/.env` to enable the Express API. Leave `VITE_API_URL` unset to keep using the in-browser mock gateway.
5. Restart the development servers.

When `VITE_API_URL` is configured, checkout requests use `POST /api/pay`. Without it, the frontend runs the same 60/25/15 mock simulation in the browser. The backend exposes `GET /api/health` and `GET /api/transactions/:transactionId` as well.

If MongoDB is not configured, the Express mock gateway still starts, but server-side persistence is disabled. The required transaction history continues to persist in the browser's localStorage.

## Demo card values

Use only these test card numbers:

| Network | Test number | Expiry | CVV |
| --- | --- | --- | --- |
| Visa | `4242 4242 4242 4242` | Any future MM/YY | `123` |
| Mastercard | `5555 5555 5555 4444` | Any future MM/YY | `123` |
| American Express | `3782 822463 10005` | Any future MM/YY | `1234` |

The gateway result is random. The slow outcome resolves after eight seconds, but the frontend cancels the request at six seconds and displays Timeout. The same transaction ID is reused on retry.

## Project structure

```text
DScribe_Assignment/
├── client/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   └── src/
│       ├── components/       # CardPreview, PaymentForm, StatusScreen, TransactionHistory
│       ├── hooks/            # Payment lifecycle and retry orchestration
│       ├── services/         # AbortSignal-aware mock/API gateway client
│       ├── store/            # Redux Toolkit store and payment slice
│       ├── types/            # PaymentPayload, Transaction, PaymentStatus, CardType
│       ├── utils/            # Card detection, formatting and validation
│       ├── App.tsx
│       ├── main.tsx
│       └── styles.css
├── server/
│   ├── src/
│   │   ├── middleware/       # Request validation
│   │   ├── models/           # Mongoose transaction model
│   │   ├── routes/           # Payment and transaction endpoints
│   │   ├── services/         # Mock gateway and transaction persistence
│   │   └── index.ts
│   └── package.json
├── .env.example
├── package.json
└── client/.env.example
```

## State, history and idempotency

Redux Toolkit owns the global payment lifecycle, selected transaction, attempt count and transaction history. Form fields remain in component state. The frontend creates a UUID once before the first attempt, then reuses that ID for every retry. The browser history uses the UUID as its key, so retry attempts update one entry rather than creating duplicate transactions.

When MongoDB is enabled, Mongoose also stores one transaction document per transaction ID and appends attempt metadata. The database schema deliberately excludes the full card number and CVV. The frontend's localStorage history stores safe metadata only, including the last four digits.

## Notes and assumptions

- This is a mock payment gateway, not a PCI-compliant production payment processor.
- A timeout means the client did not receive a response within six seconds. In a real payment system, this can be an ambiguous state; a backend must reconcile the transaction before retrying a real charge.
- The assignment explicitly permits a frontend mock service or a small backend. The browser mock is the default so the assignment works without external credentials; the optional Express API and MongoDB integration provide the MERN implementation.
- No third-party payment SDK is included.
- No raw CVV or complete card number is stored in localStorage or MongoDB.
