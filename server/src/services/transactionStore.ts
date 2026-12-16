import mongoose from 'mongoose';
import type { PaymentRequestBody } from '../middleware/validatePayment.js';
import { PaymentTransaction, type StoredPaymentStatus } from '../models/Transaction.js';
import type { GatewayResult } from './gateway.js';

/** Saves safe metadata only. Full card number and CVV are never written to MongoDB. */
export async function persistTransactionAttempt(
  payload: PaymentRequestBody,
  outcome: GatewayResult,
): Promise<void> {
  if (mongoose.connection.readyState !== 1) return;

  const timestamp = new Date();
  const failureReason = outcome.status === 'Failed' ? outcome.reason : undefined;
  const attemptRecord = {
    attempt: payload.attempt!,
    status: outcome.status as StoredPaymentStatus,
    timestamp,
    ...(failureReason ? { failureReason } : {}),
  };

  // The filter makes transactionId + attempt idempotent even if a client replays a request.
  const filter = {
    transactionId: payload.transactionId!,
    status: { $ne: 'Success' },
    'attempts.attempt': { $ne: payload.attempt! },
    $or: [
      { attemptCount: { $lt: payload.attempt! } },
      { attemptCount: { $exists: false } },
    ],
  };
  const update = {
    $set: {
      amount: payload.amount!,
      currency: payload.currency!,
      status: outcome.status,
      timestamp,
      cardholderName: payload.cardholderName!,
      cardLast4: payload.cardNumber!.slice(-4),
      cardType: payload.cardType!,
      attemptCount: payload.attempt!,
      ...(failureReason ? { failureReason } : {}),
    },
    $push: { attempts: attemptRecord },
    ...(failureReason ? {} : { $unset: { failureReason: 1 } }),
  };

  try {
    await PaymentTransaction.findOneAndUpdate(filter, update, {
      upsert: true,
      new: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    });
  } catch (error: unknown) {
    // A duplicate-key conflict here means this idempotency key + attempt already exists.
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000) return;
    throw error;
  }
}
