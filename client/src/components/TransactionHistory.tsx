import { ArrowUpRight, CheckCircle2, Clock3, XCircle } from 'lucide-react';
import type { Transaction } from '../types/payment';
import { formatMoney } from '../utils/card';

interface Props {
  transactions: Transaction[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export default function TransactionHistory({ transactions, selectedId, onSelect }: Props) {
  return (
    <section className="history-card">
      <div className="history-heading">
        <div>
          <span className="eyebrow">YOUR ACTIVITY</span>
          <h2>Recent transactions</h2>
        </div>
        <span className="history-count" aria-label={`${transactions.length} transactions`}>
          {transactions.length.toString().padStart(2, '0')}
        </span>
      </div>

      {transactions.length === 0 ? (
        <div className="history-empty">
          <div className="empty-icon"><Clock3 size={21} /></div>
          <strong>No transactions yet</strong>
          <p>Your payment activity will appear here.</p>
        </div>
      ) : (
        <div className="transaction-list">
          {transactions.map((transaction) => {
            const successful = transaction.status === 'Success';
            const isSelected = selectedId === transaction.transactionId;
            const statusLabel = successful ? 'Completed' : transaction.status;
            return (
              <button
                type="button"
                className={`transaction-row${isSelected ? ' selected' : ''}`}
                key={transaction.transactionId}
                onClick={() => onSelect(transaction.transactionId)}
                aria-pressed={isSelected}
                aria-label={`${statusLabel} payment for ${formatMoney(transaction.amount, transaction.currency)}. View transaction details.`}
              >
                <span className={`transaction-icon ${successful ? 'is-success' : 'is-failed'}`}>
                  {successful ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                </span>
                <span className="transaction-main">
                  <strong>{successful ? 'Card payment' : 'Payment attempt'}</strong>
                  <small>{new Date(transaction.timestamp).toLocaleString()} <span aria-hidden="true">·</span> {transaction.cardType}</small>
                  <small className="transaction-id">{transaction.transactionId}</small>
                </span>
                <span className="transaction-amount">
                  <strong>{formatMoney(transaction.amount, transaction.currency)}</strong>
                  <small className={successful ? 'text-success' : 'text-failure'}>{statusLabel}</small>
                </span>
                <ArrowUpRight size={15} className="row-arrow" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      )}

      <div className="history-footer">
        <span>Saved on this device</span>
        <span>Select a transaction to view details</span>
      </div>
    </section>
  );
}
