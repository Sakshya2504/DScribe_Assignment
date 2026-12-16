# Northstar Pay - Simulated Payment Gateway

A responsive payment checkout built with the MERN stack: MongoDB, Express, React and Node.js. The client uses React, TypeScript, Vite and Redux Toolkit. The gateway is simulated locally, so no real payments are made and no third-party payment SDK is required.

## Features

- Payment form for cardholder name, card number, expiry date, CVV, amount and INR or USD currency.
- Field validation on blur and while editing a field after it has been touched.
- Luhn validation, automatic card-number spacing and Visa, Mastercard and Amex detection.
- Expiry-date validation and card-specific CVV length.
- Live card preview.
- Full payment lifecycle: Idle, Processing, Success, Failed and Timeout.
- Mock gateway outcomes with approximately 60 percent success, 25 percent decline and 15 percent slow response.
- Normal responses after two seconds and slow responses after eight seconds.
- Client timeout after six seconds using AbortController.
- Up to three attempts per payment, reusing the same transaction ID.
- Redux Toolkit state management and transaction history persisted in localStorage.
- Selectable transaction history with receipt details.
- Optional Express API and MongoDB persistence.
- Responsive layout, keyboard focus handling, accessible input labels and linked validation messages.

## Technology

- React 18, TypeScript and Vite
- Redux Toolkit and React Redux
- Lucide React and responsive CSS
- Node.js, Express and TypeScript
- MongoDB and Mongoose

## Requirements

- Node.js 20 or later. Node.js 22 is recommended.
- npm 10 or later.
- MongoDB is optional for the browser-only mock flow. It is required only when server-side transaction persistence is enabled.

## Run locally

Install the dependencies from the repository root:

```bash
npm install
```

Start the client and API together:

```bash
npm run dev
```

The client is available at `http://localhost:5173` and the Express API is available at `http://localhost:4000`.

Create a production build:

```bash
npm run build
```

For separate development processes, use:

```bash
npm run dev:client
npm run dev:server
```

## Enable the Express and MongoDB flow

The browser mock gateway works without external services. To route checkout requests through Express:

1. Copy `.env.example` to `.env` in the repository root.
2. Set `MONGODB_URI` to your MongoDB connection string.
3. Set `PORT=4000`.
4. Set `CLIENT_ORIGIN=http://localhost:5173` for local development.
5. Copy `client/.env.example` to `client/.env`.
6. Keep `VITE_API_URL=http://localhost:4000` in `client/.env`.
7. Restart the development processes.

The API exposes `GET /api/health`, `POST /api/pay` and `GET /api/transactions/:transactionId`.

When `VITE_API_URL` is not set, the client runs the same mock outcomes directly in the browser. If MongoDB is not configured, the Express mock API can still run, but server-side persistence is disabled. Browser transaction history continues to use localStorage.

## Demo card values

Use test card data only.

- Visa: `4242 4242 4242 4242`, any future expiry date, CVV `123`.
- Mastercard: `5555 5555 5555 4444`, any future expiry date, CVV `123`.
- American Express: `3782 822463 10005`, any future expiry date, CVV `1234`.

Gateway outcomes are random. The slow outcome takes eight seconds. The browser cancels the request after six seconds and displays a timeout state.

## Project structure

```text
DScribe_Assignment/
  client/
    src/
      components/
      hooks/
      services/
      store/
      types/
      utils/
      App.tsx
      main.tsx
      styles.css
    index.html
    package.json
    tsconfig.json
    vite.config.ts
  server/
    src/
      middleware/
      models/
      routes/
      services/
      index.ts
    package.json
    tsconfig.json
  .env.example
  package.json
  README.md
```

## State, history and retry behaviour

Redux Toolkit owns the payment lifecycle, selected transaction, attempt count and transaction history. The form fields remain local to the payment form.

The client creates a UUID with `crypto.randomUUID()` before the first attempt. Every retry reuses that ID, so the history entry is updated instead of duplicated. The retry limit is three attempts per transaction.

Transaction history is saved in localStorage and survives a page refresh. Selecting a history row opens that transaction's receipt.

When MongoDB is enabled, Mongoose stores safe transaction metadata and attempt records. The full card number and CVV are not saved in MongoDB or localStorage. Only the card's last four digits are retained.

## Safety and assumptions

This is an educational mock gateway, not a production payment processor and not a PCI-compliant payment system. It does not move money. Use only the demo card values listed above.

A timeout means the browser did not receive a response within six seconds. In a real payment system, this can be an ambiguous state, so the backend should reconcile the transaction before another charge is attempted. The mock API also cancels its delayed request when the client disconnects.

No real payment SDK, acquiring bank or card network is connected.
