import { model, Schema, type Document } from 'mongoose';

export type StoredPaymentStatus = 'Success' | 'Failed';

export interface StoredAttempt {
  attempt: number;
  status: StoredPaymentStatus;
  timestamp: Date;
  failureReason?: string;
}

export interface TransactionDocument extends Document {
  transactionId: string;
  amount: number;
  currency: 'INR' | 'USD';
  status: StoredPaymentStatus;
  timestamp: Date;
  cardholderName: string;
  cardLast4: string;
  cardType: 'Visa' | 'Mastercard' | 'Amex';
  attemptCount: number;
  failureReason?: string;
  attempts: StoredAttempt[];
}

const AttemptSchema = new Schema<StoredAttempt>({
  attempt: { type: Number, required: true, min: 1, max: 3 },
  status: { type: String, enum: ['Success', 'Failed'], required: true },
  timestamp: { type: Date, required: true },
  failureReason: { type: String, maxlength: 160 },
}, { _id: false });

const TransactionSchema = new Schema<TransactionDocument>({
  transactionId: { type: String, required: true, unique: true, index: true },
  amount: { type: Number, required: true, min: 0.01 },
  currency: { type: String, enum: ['INR', 'USD'], required: true },
  status: { type: String, enum: ['Success', 'Failed'], required: true },
  timestamp: { type: Date, required: true },
  cardholderName: { type: String, required: true, maxlength: 50 },
  cardLast4: { type: String, required: true, minlength: 4, maxlength: 4 },
  cardType: { type: String, enum: ['Visa', 'Mastercard', 'Amex'], required: true },
  attemptCount: { type: Number, required: true, min: 1, max: 3 },
  failureReason: { type: String, maxlength: 160 },
  attempts: { type: [AttemptSchema], default: [] },
}, { timestamps: true, versionKey: false });

export const PaymentTransaction = model<TransactionDocument>('PaymentTransaction', TransactionSchema);
