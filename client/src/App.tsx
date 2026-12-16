import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowUpRight, BadgeCheck, ChevronDown, Github, Globe2, ShieldCheck, Sparkles, WalletCards } from 'lucide-react';
import CardPreview from './components/CardPreview';
import PaymentForm from './components/PaymentForm';
import type { PaymentFormValues, PaymentPreviewValues } from './components/PaymentForm';
import StatusScreen from './components/StatusScreen';
import TransactionHistory from './components/TransactionHistory';
import { usePayment } from './hooks/usePayment';
import { selectTransaction } from './store/paymentSlice';
import type { RootState, AppDispatch } from './store';
import { detectCardType } from './utils/card';
import './styles.css';

export default function App() {
  const payment = usePayment();
  const dispatch = useDispatch<AppDispatch>();
  const transactions = useSelector((state: RootState) => state.payment.transactions);
  const selectedTransactionId = useSelector((state: RootState) => state.payment.selectedTransactionId);
  const [preview, setPreview] = useState({ cardholderName: '', cardNumber: '', expiryDate: '' });
  const resultRef = useRef<HTMLDivElement>(null);
  const selectedTransaction = useMemo(
    () => transactions.find((item) => item.transactionId === selectedTransactionId) ?? null,
    [transactions, selectedTransactionId],
  );
  const showResult = payment.status !== 'Idle';

  useEffect(() => {
    if (!showResult) return undefined;
    const frame = window.requestAnimationFrame(() => resultRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [showResult, payment.status, selectedTransactionId]);

  const handlePreviewChange = useCallback((values: PaymentPreviewValues) => {
    setPreview({
      cardholderName: values.cardholderName,
      cardNumber: values.cardNumber,
      expiryDate: values.expiryDate,
    });
  }, []);

  function handlePay(values: PaymentFormValues) {
    payment.pay({ ...values, cardType: detectCardType(values.cardNumber) });
  }

  function handleNewPayment() {
    setPreview({ cardholderName: '', cardNumber: '', expiryDate: '' });
    payment.newPayment();
    window.location.hash = 'checkout';
  }

  function handleSelect(id: string) {
    dispatch(selectTransaction(id));
    window.location.hash = 'checkout';
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a href="#home" className="brand" aria-label="Northstar Pay home">
          <span className="brand-mark"><Sparkles size={18} /></span>
          <span>northstar<span className="brand-pay">pay</span></span>
        </a>
        <nav className="topnav" aria-label="Main navigation">
          <a href="#checkout" className={!showResult ? 'nav-active' : ''}>Checkout</a>
          <a href="#history">Activity</a>
          <a href="#security">Security</a>
        </nav>
        <div className="topbar-right">
          <span className="environment-pill"><i /> DEMO MODE</span>
        </div>
      </header>

      <main id="home">
        <section className="hero-section">
          <div className="hero-copy">
            <div className="hero-kicker"><span /> SIMPLE. SECURE. SEAMLESS.</div>
            <h1>Payments, made<br /><em>thoughtfully.</em></h1>
            <p>A calmer way to check out. Complete your payment in a few simple steps, with security and clarity at every turn.</p>
            <div className="hero-trust">
              <span><ShieldCheck size={15} /> Secure checkout</span>
              <span><BadgeCheck size={15} /> Instant confirmation</span>
            </div>
          </div>
          <div className="hero-side-note">
            <div className="orbit-art">
              <div className="orbit-ring ring-one" />
              <div className="orbit-ring ring-two" />
              <span className="orbit-center"><WalletCards size={27} /></span>
              <i className="orbit-dot dot-one" />
              <i className="orbit-dot dot-two" />
            </div>
            <span>PAY WITH CONFIDENCE</span>
            <small>Built for a smooth experience</small>
          </div>
        </section>

        <section className="checkout-layout" id="checkout">
          <div className="checkout-main">
            <div className="checkout-intro">
              <div>
                <span className="eyebrow">THE CHECKOUT</span>
                <h2>{showResult ? 'Payment update' : 'Complete your payment'}</h2>
                <p>{showResult ? 'Your transaction details are shown below.' : 'Enter your card details below to continue.'}</p>
              </div>
              <div className="step-indicator">
                <span className="step-number">01</span>
                <span>PAYMENT</span>
                <ChevronDown size={13} />
              </div>
            </div>

            <div className="checkout-card">
              {showResult ? (
                <div ref={resultRef} tabIndex={-1} className="result-focus">
                  <StatusScreen
                    status={payment.status}
                    message={payment.message}
                    transaction={selectedTransaction}
                    attempt={payment.currentAttempt}
                    canRetry={payment.canRetry}
                    onRetry={payment.retry}
                    onNewPayment={handleNewPayment}
                    onBack={handleNewPayment}
                  />
                </div>
              ) : (
                <PaymentForm
                  disabled={payment.status === 'Processing'}
                  onSubmit={handlePay}
                  onValuesChange={handlePreviewChange}
                />
              )}
            </div>
          </div>

          <aside className="checkout-aside">
            <CardPreview
              name={preview.cardholderName}
              number={preview.cardNumber}
              expiry={preview.expiryDate}
              cardType={detectCardType(preview.cardNumber)}
            />
            <div className="aside-security" id="security">
              <div className="security-icon"><ShieldCheck size={18} /></div>
              <div>
                <strong>Your security matters</strong>
                <p>Card numbers and security codes are not saved in transaction history.</p>
              </div>
            </div>
            <div className="aside-steps">
              <span className="eyebrow">HOW IT WORKS</span>
              <div><i>1</i><p><strong>Enter your details</strong><small>Fill in your card information</small></p></div>
              <div><i>2</i><p><strong>We process securely</strong><small>Simulated authorisation flow</small></p></div>
              <div><i>3</i><p><strong>You're all set</strong><small>See your payment confirmation</small></p></div>
            </div>
          </aside>
        </section>

        <section id="history" className="history-section" aria-label="Transaction history">
          <TransactionHistory
            transactions={transactions}
            selectedId={selectedTransactionId}
            onSelect={handleSelect}
          />
        </section>
      </main>

      <footer className="footer">
        <a href="#home" className="footer-brand">northstar<span>pay</span></a>
        <span className="footer-tagline">Thoughtful payments, brighter possibilities.</span>
        <div className="footer-links">
          <span><Globe2 size={13} /> Demo environment</span>
          <a href="https://github.com/Sakshya2504/DScribe_Assignment" target="_blank" rel="noreferrer">
            Source code <Github size={13} /><ArrowUpRight size={11} />
          </a>
        </div>
      </footer>
    </div>
  );
}
