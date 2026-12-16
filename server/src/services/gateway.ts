import { randomInt } from 'node:crypto';

export type GatewayResult =
  | { status: 'Success'; message: string }
  | { status: 'Failed'; reason: string };

const FAILURE_REASONS = [
  'Insufficient funds',
  'Your bank declined this payment',
  'The card could not be authorised',
];

/**
 * Simulates the gateway distribution required by the assignment:
 * 60 percent success, 25 percent decline and 15 percent slow response.
 * Slow requests resolve after eight seconds; the client aborts at six seconds.
 */
export function processMockPayment(signal: AbortSignal): Promise<GatewayResult> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      const error = new Error('The payment request was cancelled.');
      error.name = 'AbortError';
      reject(error);
      return;
    }

    const roll = randomInt(0, 100);
    const isSlow = roll >= 85;
    const delay = isSlow ? 8000 : 2000;

    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);

      if (roll < 60 || isSlow) {
        resolve({
          status: 'Success',
          message: 'Payment authorised by the simulated gateway.',
        });
        return;
      }

      resolve({
        status: 'Failed',
        reason: FAILURE_REASONS[randomInt(0, FAILURE_REASONS.length)]!,
      });
    }, delay);

    function onAbort() {
      clearTimeout(timer);
      signal.removeEventListener('abort', onAbort);
      const error = new Error('The payment request was cancelled.');
      error.name = 'AbortError';
      reject(error);
    }

    signal.addEventListener('abort', onAbort, { once: true });
  });
}
