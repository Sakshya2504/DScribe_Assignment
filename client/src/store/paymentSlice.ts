import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { PaymentStatus, Transaction } from '../types/payment';

const HISTORY_KEY = 'northstar-pay:transactions:v1';
const FINAL_STATUSES = ['Success', 'Failed', 'Timeout'];

function isTransaction(value: unknown): value is Transaction {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<Transaction>;
  return typeof item.transactionId === 'string'
    && typeof item.amount === 'number'
    && (item.currency === 'INR' || item.currency === 'USD')
    && typeof item.timestamp === 'string'
    && typeof item.cardholderName === 'string'
    && typeof item.cardLast4 === 'string'
    && typeof item.cardType === 'string'
    && typeof item.attemptCount === 'number'
    && FINAL_STATUSES.includes(String(item.status));
}

function loadHistory(): Transaction[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(HISTORY_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter(isTransaction) : [];
  } catch {
    return [];
  }
}

interface PaymentState {
  status: PaymentStatus;
  transactions: Transaction[];
  selectedTransactionId: string | null;
  /** Last transaction initiated in this tab; retained after completion for retry checks. */
  activeTransactionId: string | null;
  attempt: number;
  message: string;
}

const initialState: PaymentState = {
  status: 'Idle',
  transactions: loadHistory(),
  selectedTransactionId: null,
  activeTransactionId: null,
  attempt: 0,
  message: '',
};

const paymentSlice = createSlice({
  name: 'payment',
  initialState,
  reducers: {
    startPayment(state, action: PayloadAction<{ transactionId: string; attempt: number }>) {
      state.status = 'Processing';
      state.activeTransactionId = action.payload.transactionId;
      state.selectedTransactionId = action.payload.transactionId;
      state.attempt = action.payload.attempt;
      state.message = '';
    },
    finishPayment(state, action: PayloadAction<{ transaction: Transaction; message: string }>) {
      const { transaction, message } = action.payload;
      state.status = transaction.status;
      state.message = message;
      state.attempt = transaction.attemptCount;
      const index = state.transactions.findIndex((item) => item.transactionId === transaction.transactionId);
      if (index >= 0) state.transactions[index] = transaction;
      else state.transactions.unshift(transaction);
      state.transactions = state.transactions.slice(0, 100);
      state.selectedTransactionId = transaction.transactionId;
      try {
        window.localStorage.setItem(HISTORY_KEY, JSON.stringify(state.transactions));
      } catch {
        // Storage can be disabled or full. The in-memory history remains usable.
      }
    },
    selectTransaction(state, action: PayloadAction<string | null>) {
      if (state.status === 'Processing') return;
      state.selectedTransactionId = action.payload;
      const selected = state.transactions.find((item) => item.transactionId === action.payload);
      if (selected) {
        state.status = selected.status;
        state.message = selected.failureReason
          ?? (selected.status === 'Success' ? 'Payment completed successfully.' : 'This payment attempt was not completed.');
        state.attempt = selected.attemptCount;
      } else {
        state.status = 'Idle';
        state.message = '';
        state.attempt = 0;
      }
    },
    resetPayment(state) {
      if (state.status === 'Processing') return;
      state.status = 'Idle';
      state.message = '';
      state.attempt = 0;
      state.activeTransactionId = null;
      state.selectedTransactionId = null;
    },
  },
});

export const { startPayment, finishPayment, selectTransaction, resetPayment } = paymentSlice.actions;
export default paymentSlice.reducer;
