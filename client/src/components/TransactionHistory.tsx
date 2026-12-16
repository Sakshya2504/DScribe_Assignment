import { ArrowUpRight, CheckCircle2, Clock3, XCircle } from 'lucide-react';
import type { Transaction } from '../types/payment';
import { formatMoney } from '../utils/card';

interface Props { transactions: Transaction[]; selectedId: string | null; onSelect: (id: string) => void; }
export default function TransactionHistory({ transactions, selectedId, onSelect }: Props) {
  return (
    <section className="history-card">
      <div className="history-heading"><div><span className="eyebrow">YOUR ACTIVITY</span><h2>Recent transactions</h2></div><span className="history-count">{transactions.length.toString().padStart(2, '0')}</span></div>
      {transactions.length === 0 ? <div className="history-empty"><div className="empty-icon"><Clock3 size={21} /></div><strong>No transactions yet</strong><p>Your payment activity will appear here.</p></div> : <div className="transaction-list">{transactions.map((transaction) => {
        const successful = transaction.status === 'Success';
        return <button type="button" className={`transaction-row${selectedId === transaction.transactionId ? ' selected' : ''}`} key={transaction.transactionId} onClick={() => onSelect(transaction.transactionId)}>
          <span className={`transaction-icon ${successful ? 'is-success' : 'is-failed'}`}>{successful ? <CheckCircle2 size={17} /> : <XCircle size={17} />}</span>
          <span className="transaction-main"><strong>{successful ? 'Card payment' : 'Payment attempt'}</strong><small>{new Date(transaction.timestamp).toLocaleString()} · {transaction.cardType}</small><small className="transaction-id">{transaction.transactionId}</small></span>
          <span className="transaction-amount"><strong>{formatMoney(transaction.amount, transaction.currency)}</strong><small className={successful ? 'text-success' : 'text-failure'}>{successful ? 'Completed' : transaction.status}</small></span>
          <ArrowUpRight size={14} className="row-arrow" />
        </button>;
      })}</div>}
      <div className="history-footer"><span>Stored on this device</span><span>View details <ArrowUpRight size={12} /></span></div>
    </section>
  );
}
