import { Router, type Request, type Response } from 'express';
import { validatePayment, type PaymentRequestBody } from '../middleware/validatePayment.js';
import { PaymentTransaction } from '../models/Transaction.js';
import { processMockPayment } from '../services/gateway.js';
import { persistTransactionAttempt } from '../services/transactionStore.js';

const router = Router();

router.post('/pay', validatePayment, async (req: Request, res: Response) => {
  const payload = req.body as PaymentRequestBody;
  const transactionId = payload.transactionId!;
  res.setHeader('X-Transaction-Id', transactionId);

  try {
    const outcome = await processMockPayment();
    try {
      await persistTransactionAttempt(payload, outcome);
    } catch {
      // A temporary database outage must not turn a mock gateway approval into a raw server error.
      // The browser also keeps the required local transaction history.
    }

    if (res.destroyed || res.headersSent) return;
    res.status(200).json({ transactionId, ...outcome });
  } catch {
    if (!res.destroyed && !res.headersSent) {
      res.status(503).json({
        error: 'GATEWAY_UNAVAILABLE',
        message: 'The payment service is temporarily unavailable. Please try again.',
      });
    }
  }
});

router.get('/transactions/:transactionId', async (req: Request, res: Response) => {
  try {
    const transaction = await PaymentTransaction.findOne({ transactionId: req.params.transactionId })
      .select('-_id transactionId amount currency status timestamp cardholderName cardLast4 cardType attemptCount failureReason attempts')
      .lean();
    if (!transaction) {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Transaction not found.' });
      return;
    }
    res.json(transaction);
  } catch {
    res.status(503).json({ error: 'STORAGE_UNAVAILABLE', message: 'Transaction details are temporarily unavailable.' });
  }
});

export default router;
