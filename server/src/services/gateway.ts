import { randomInt } from 'node:crypto';

export type GatewayResult =
  | { status: 'Success'; message: string }
  | { status: 'Failed'; reason: string };

const FAILURE_REASONS = [
  'Insufficient funds',
  'Your bank declined this payment',
  'The card could not be authorised',
];

/** 60% success, 25% decline and 15% slow response (8 seconds). */
export function processMockPayment(): Promise<GatewayResult> {
  const roll = Math.random();
  const delay = roll >= 0.85 ? 8000 : 2000;

  return new Promise((resolve) => {
    setTimeout(() => {
      if (roll < 0.60 || roll >= 0.85) {
        resolve({ status: 'Success', message: 'Payment authorised by the simulated gateway.' });
        return;
      }
      resolve({ status: 'Failed', reason: FAILURE_REASONS[randomInt(FAILURE_REASONS.length)]! });
    }, delay);
  });
}
