import { useCallback, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '../store';
import { finishPayment, resetPayment, startPayment } from '../store/paymentSlice';
import { mockGateway } from '../services/mockGateway';
import type { CardType, Currency, PaymentPayload, Transaction } from '../types/payment';
import { digitsOnly } from '../utils/card';

const MAX_ATTEMPTS = 3;
const REQUEST_TIMEOUT_MS = 6000;

interface PaymentInput {
  cardholderName: string;
  cardNumber: string;
  expiryDate: string;
  cvv: string;
  amount: string;
  currency: Currency;
  cardType: CardType;
}

export function usePayment() {
  const dispatch = useDispatch<AppDispatch>();
  const payment = useSelector((state: RootState) => state.payment);
  const controllerRef = useRef<AbortController | null>(null);
  const activePayloadRef = useRef<Omit<PaymentPayload, 'attempt'> | null>(null);
  const attemptRef = useRef(0);
  const completedRef = useRef(false);
  const isProcessingRef = useRef(false);
  const statusRef = useRef(payment.status);
  const selectedIdRef = useRef(payment.selectedTransactionId);
  statusRef.current = payment.status;
  selectedIdRef.current = payment.selectedTransactionId;

  const attemptPayment = useCallback(async (attempt: number) => {
    const base = activePayloadRef.current;
    if (!base || attempt > MAX_ATTEMPTS || isProcessingRef.current || statusRef.current === 'Processing') return;

    isProcessingRef.current = true;
    attemptRef.current = attempt;
    completedRef.current = false;
    dispatch(startPayment({ transactionId: base.transactionId, attempt }));

    const controller = new AbortController();
    controllerRef.current = controller;
    const startedAt = Date.now();
    const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const payload: PaymentPayload = { ...base, attempt };

    try {
      const [outcome] = await Promise.all([
        mockGateway(payload, controller.signal),
        new Promise<void>((resolve) => window.setTimeout(
          resolve,
          Math.max(0, 2000 - (Date.now() - startedAt)),
        )),
      ]);

      if (controller.signal.aborted || completedRef.current) return;
      completedRef.current = true;
      isProcessingRef.current = false;
      const transaction: Transaction = {
        transactionId: base.transactionId,
        amount: base.amount,
        currency: base.currency,
        status: outcome.status,
        timestamp: new Date().toISOString(),
        cardholderName: base.cardholderName,
        cardLast4: base.cardNumber.slice(-4),
        cardType: base.cardType,
        attemptCount: attempt,
        ...(outcome.status === 'Failed' ? { failureReason: outcome.reason } : {}),
      };
      const message = outcome.status === 'Success'
        ? 'Your payment has been authorised by the simulated gateway.'
        : `${outcome.reason}. No real payment has been taken.`;
      dispatch(finishPayment({ transaction, message }));
      if (outcome.status === 'Success' || attempt >= MAX_ATTEMPTS) activePayloadRef.current = null;
    } catch (error: unknown) {
      if (completedRef.current) return;
      completedRef.current = true;
      isProcessingRef.current = false;
      const isTimeout = controller.signal.aborted;
      const friendlyMessage = isTimeout
        ? 'The payment gateway did not respond within 6 seconds. The status is uncertain in a real payment system; check before attempting another charge.'
        : error instanceof Error && error.message
          ? error.message
          : 'We could not reach the payment service. Please check your connection and try again.';
      const transaction: Transaction = {
        transactionId: base.transactionId,
        amount: base.amount,
        currency: base.currency,
        status: isTimeout ? 'Timeout' : 'Failed',
        timestamp: new Date().toISOString(),
        cardholderName: base.cardholderName,
        cardLast4: base.cardNumber.slice(-4),
        cardType: base.cardType,
        attemptCount: attempt,
        failureReason: friendlyMessage,
      };
      dispatch(finishPayment({ transaction, message: friendlyMessage }));
      if (attempt >= MAX_ATTEMPTS) activePayloadRef.current = null;
    } finally {
      window.clearTimeout(timeoutId);
      if (controllerRef.current === controller) controllerRef.current = null;
      if (!completedRef.current) isProcessingRef.current = false;
    }
  }, [dispatch]);

  const pay = useCallback((input: PaymentInput) => {
    if (isProcessingRef.current || statusRef.current === 'Processing') return;
    const transactionId = crypto.randomUUID();
    activePayloadRef.current = {
      transactionId,
      cardholderName: input.cardholderName.trim(),
      cardNumber: digitsOnly(input.cardNumber),
      expiryDate: input.expiryDate,
      cvv: input.cvv,
      currency: input.currency,
      amount: Number(input.amount),
      cardType: input.cardType,
    };
    attemptRef.current = 0;
    void attemptPayment(1);
  }, [attemptPayment]);

  const canRetry = Boolean(
    activePayloadRef.current
    && activePayloadRef.current.transactionId === selectedIdRef.current
    && attemptRef.current < MAX_ATTEMPTS
    && (payment.status === 'Failed' || payment.status === 'Timeout'),
  );

  const retry = useCallback(() => {
    const active = activePayloadRef.current;
    if (!active || active.transactionId !== selectedIdRef.current
      || attemptRef.current >= MAX_ATTEMPTS || isProcessingRef.current
      || statusRef.current === 'Processing') return;
    void attemptPayment(attemptRef.current + 1);
  }, [attemptPayment]);

  const newPayment = useCallback(() => {
    if (statusRef.current === 'Processing') return;
    activePayloadRef.current = null;
    attemptRef.current = 0;
    dispatch(resetPayment());
  }, [dispatch]);

  return {
    ...payment,
    pay,
    retry,
    newPayment,
    canRetry,
    currentAttempt: payment.attempt,
    maxAttempts: MAX_ATTEMPTS,
  };
}
