import { AlertCircle, ArrowLeft, Check, Clock3, RefreshCw, ShieldCheck, X } from 'lucide-react';
import type { PaymentStatus, Transaction } from '../types/payment';
import { formatMoney } from '../utils/card';

interface Props {
  status: PaymentStatus;
  message: string;
  transaction: Transaction | null;
  attempt: number;
  canRetry: boolean;
  onRetry: () => void;
  onNewPayment: () => void;
  onBack: () => void;
}

export default function StatusScreen({
  status,
  message,
  transaction,
  attempt,
  canRetry,
  onRetry,
  onNewPayment,
  onBack,
}: Props) {
  if (status === 'Idle') return null;

  if (status === 'Processing') {
    return (
      <section className="result-panel processing-panel" aria-live="polite" aria-busy="true" tabIndex={-1}>
        <div className="processing-animation"><span /><span /><span /></div>
        <span className="eyebrow">SECURE CHECKOUT</span>
        <h2>Confirming your payment</h2>
        <p>We're connecting to the payment network. This usually takes a moment.</p>
        <div className="processing-steps">
          <span className="step-done"><Check size={13} /> Details validated</span>
          <i />
          <span className="step-active"><span className="mini-spinner" /> Authorising payment</span>
          <i />
          <span>Final confirmation</span>
        </div>
        <div className="processing-caption"><ShieldCheck size={14} /> Please don't close or refresh this window.</div>
      </section>
    );
  }

  const success = status === 'Success';
  const timeout = status === 'Timeout';
  const retriesExhausted = attempt >= 3;
  const retryDisabled = !canRetry || retriesExhausted;
  const title = success
    ? 'Payment successful'
    : timeout
      ? 'That took too long'
      : retriesExhausted
        ? 'Payment not completed'
        : 'Payment declined';

  return (
    <section className={`result-panel ${success ? 'success-panel' : 'failure-panel'}`} aria-live="polite" tabIndex={-1}>
      <div className={`result-icon ${success ? 'success-icon' : timeout ? 'timeout-icon' : 'failure-icon'}`}>
        {success ? <Check size={29} /> : timeout ? <Clock3 size={28} /> : <X size={29} />}
      </div>
      <span className="eyebrow">{success ? 'ALL DONE' : timeout ? 'NETWORK TIMEOUT' : 'PAYMENT UPDATE'}</span>
      <h2>{title}</h2>
      <p className="result-message">{message}</p>

      {transaction && (
        <div className="receipt-card">
          <div className="receipt-top">
            <span className="receipt-label">TRANSACTION RECEIPT</span>
            <span className={`receipt-status ${success ? 'paid' : 'not-paid'}`}>
              {success ? 'PAID' : timeout ? 'STATUS UNKNOWN' : 'NOT PAID'}
            </span>
          </div>
          <div className="receipt-amount">{formatMoney(transaction.amount, transaction.currency)}</div>
          <div className="receipt-grid">
            <div>
              <small>TRANSACTION ID</small>
              <strong>{transaction.transactionId}</strong>
            </div>
            <div>
              <small>PAYMENT METHOD</small>
              <strong>{transaction.cardType} ending in {transaction.cardLast4}</strong>
            </div>
            <div>
              <small>DATE AND TIME</small>
              <strong>{new Date(transaction.timestamp).toLocaleString()}</strong>
            </div>
            <div>
              <small>ATTEMPT</small>
              <strong>{transaction.attemptCount} of 3</strong>
            </div>
          </div>
        </div>
      )}

      {!success && (
        <div className="attempt-note">
          <AlertCircle size={15} />
          <span>
            Attempt {attempt} of 3
            {retriesExhausted ? ' · Retry limit reached' : retryDisabled ? ' · Open the current payment to retry' : ' · You can try again'}
          </span>
        </div>
      )}

      <div className="result-actions">
        {success ? (
          <button className="pay-button" type="button" onClick={onNewPayment}>
            Make another payment <ArrowLeft size={16} />
          </button>
        ) : (
          <>
            <button className="pay-button" type="button" onClick={onRetry} disabled={retryDisabled}>
              <RefreshCw size={16} /> {retryDisabled ? 'Retry unavailable' : 'Try again'}
            </button>
            <button className="secondary-button" type="button" onClick={onBack}>Back to payment form</button>
          </>
        )}
      </div>
      {success && (
        <p className="result-footnote">
          <ShieldCheck size={14} /> This is a simulated transaction. No money was moved.
        </p>
      )}
    </section>
  );
}
