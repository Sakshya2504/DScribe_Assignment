export type Currency = 'INR' | 'USD';
export type CardType = 'Visa' | 'Mastercard' | 'Amex' | 'Unknown';
export type PaymentStatus = 'Idle' | 'Processing' | 'Success' | 'Failed' | 'Timeout';
export type FinalPaymentStatus = Exclude<PaymentStatus, 'Idle' | 'Processing'>;

/** Transient payment data. Never persist this interface or log its contents. */
export interface PaymentPayload {
  transactionId: string;
  cardholderName: string;
  cardNumber: string;
  expiryDate: string;
  cvv: string;
  currency: Currency;
  amount: number;
  cardType: CardType;
  attempt: number;
}

/** Safe transaction metadata only; PAN and CVV are intentionally excluded. */
export interface Transaction {
  transactionId: string;
  amount: number;
  currency: Currency;
  status: FinalPaymentStatus;
  timestamp: string;
  cardholderName: string;
  cardLast4: string;
  cardType: CardType;
  attemptCount: number;
  failureReason?: string;
}

export interface GatewaySuccess {
  status: 'Success';
  message: string;
}
export interface GatewayFailure {
  status: 'Failed';
  reason: string;
}
export type GatewayOutcome = GatewaySuccess | GatewayFailure;
