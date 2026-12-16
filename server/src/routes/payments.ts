import { Router, type Request, type Response } from 'express';
import { validatePayment, type PaymentRequestBody } from '../middleware/validatePayment.js';
import { PaymentTransaction } from '../models/Transaction.js';
import { processMockPayment } from '../services/gateway.js';
import { persistTransactionAttempt } from '../services/transactionStore.js';

const router = Router();

router.post('/pay', validatePayment, async (req: Request, res: Response) => {
  const payload = req.body as PaymentRequestBody;
  const transactionId = payload.transactionId!;
  const gatewayController = new AbortController();

  res.setHeader('X-Transaction-Id', transactionId);

  // A browser timeout closes the response. Cancel the delayed mock request too,
  // so a timed-out attempt is not persisted later as a successful payment.
  res.on('close', () => {
    if (!res.writableEnded) gatewayController.abort();
  });

  try {
    const outcome = await processMockPayment(gatewayController.signal);
    if (gatewayController.signal.aborted || res.destroyed) return;

    try {
      await persistTransactionAttempt(payload, outcome);
    } catch {
      // Browser history remains available if optional MongoDB persistence is offline.
    }

    if (res.destroyed || res.headersSent) return;
    res.status(200).json({ transactionId, ...outcome });
  } catch {
    if (gatewayController.signal.aborted || res.destroyed) return;

    if (!res.headersSent) {
      res.status(503).json({
        error: 'GATEWAY_UNAVAILABLE',
        message: 'The payment service is temporarily unavailable. Please try again.',
      });
    }
  }
});

router.get('/transactions/:transactionId', async (req: Request, res: Response) => {
  try {
    const transaction = await PaymentTransaction.findOne({
      transactionId: req.params.transactionId,
    })
      .select('-_id transactionId amount currency status timestamp cardholderName cardLast4 cardType attemptCount failureReason attempts')
      .lean();

    if (!transaction) {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Transaction not found.' });
      return;
    }

    res.json(transaction);
  } catch {
    res.status(503).json({
      error: 'STORAGE_UNAVAILABLE',
      message: 'Transaction details are temporarily unavailable.',
    });
  }
});

export default router;
