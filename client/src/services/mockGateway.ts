import type { GatewayOutcome, PaymentPayload } from '../types/payment';

const NORMAL_RESPONSE_MS = 2000;
const SLOW_RESPONSE_MS = 8000;

class GatewayRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GatewayRequestError';
  }
}

function createAbortError(): DOMException {
  return new DOMException('The payment request was cancelled.', 'AbortError');
}

function simulateInBrowser(_payload: PaymentPayload, signal: AbortSignal): Promise<GatewayOutcome> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(createAbortError());
      return;
    }

    const roll = Math.random();
    const isSlow = roll >= 0.85;
    const delay = isSlow ? SLOW_RESPONSE_MS : NORMAL_RESPONSE_MS;
    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      if (isSlow || roll < 0.60) {
        resolve({ status: 'Success', message: 'Payment authorised by the simulated gateway.' });
      } else {
        const reasons = [
          'Insufficient funds',
          'Your bank declined this payment',
          'The card could not be authorised',
        ];
        resolve({ status: 'Failed', reason: reasons[Math.floor(Math.random() * reasons.length)]! });
      }
    }, delay);

    function onAbort() {
      window.clearTimeout(timer);
      signal.removeEventListener('abort', onAbort);
      reject(createAbortError());
    }

    signal.addEventListener('abort', onAbort, { once: true });
  });
}

async function callExpressGateway(
  baseUrl: string,
  payload: PaymentPayload,
  signal: AbortSignal,
): Promise<GatewayOutcome> {
  let response: Response;
  try {
    response = await fetch(`${baseUrl.replace(/\/$/, '')}/api/pay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    });
  } catch {
    if (signal.aborted) throw createAbortError();
    throw new GatewayRequestError('We could not reach the payment service. Please check your connection and try again.');
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new GatewayRequestError('The payment service returned an unreadable response. Please try again.');
  }

  if (!response.ok) {
    const message = data && typeof data === 'object' && 'message' in data && typeof data.message === 'string'
      ? data.message
      : 'The payment service could not complete this request. Please try again.';
    throw new GatewayRequestError(message);
  }

  if (!data || typeof data !== 'object' || !('status' in data)) {
    throw new GatewayRequestError('The payment service returned an invalid response. Please try again.');
  }
  const result = data as { status?: unknown; reason?: unknown; message?: unknown };
  if (result.status === 'Success') {
    return { status: 'Success', message: typeof result.message === 'string' ? result.message : 'Payment authorised.' };
  }
  if (result.status === 'Failed') {
    return { status: 'Failed', reason: typeof result.reason === 'string' ? result.reason : 'The card could not be authorised' };
  }
  throw new GatewayRequestError('The payment service returned an unknown payment status. Please try again.');
}

/**
 * Simulates a processor. Configure VITE_API_URL to use the optional Express/MongoDB
 * service; without it, the exact same gateway outcomes are simulated in-browser.
 * Card data is transient and never written to localStorage or MongoDB.
 */
export function mockGateway(payload: PaymentPayload, signal: AbortSignal): Promise<GatewayOutcome> {
  const apiUrl = import.meta.env.VITE_API_URL?.trim();
  return apiUrl
    ? callExpressGateway(apiUrl, payload, signal)
    : simulateInBrowser(payload, signal);
}
