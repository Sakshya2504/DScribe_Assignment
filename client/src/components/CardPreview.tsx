import { Wifi, ShieldCheck } from 'lucide-react';
import type { CardType } from '../types/payment';

interface Props { name: string; number: string; expiry: string; cardType: CardType; }
export default function CardPreview({ name, number, expiry, cardType }: Props) {
  const brand = cardType === 'Unknown' ? 'CARD' : cardType.toUpperCase();
  return (
    <section className="preview-wrap" aria-label="Live card preview">
      <div className="preview-heading"><span>YOUR CARD</span><span className="preview-live"><i /> LIVE PREVIEW</span></div>
      <div className="bank-card">
        <div className="card-top"><div className="card-chip"><span /><span /><span /><span /></div><Wifi size={24} strokeWidth={1.6} className="contactless" /></div>
        <div className="card-number">{number || '••••  ••••  ••••  ••••'}</div>
        <div className="card-bottom">
          <div className="card-owner"><small>CARDHOLDER NAME</small><strong>{name.trim().toUpperCase() || 'YOUR NAME HERE'}</strong></div>
          <div className="card-expiry"><small>EXPIRES</small><strong>{expiry || 'MM/YY'}</strong></div>
          <div className={`card-brand ${cardType.toLowerCase()}`}>{brand}</div>
        </div>
        <div className="card-glow" />
      </div>
      <div className="preview-note"><ShieldCheck size={14} /> Demo mode · No real card details are transmitted</div>
    </section>
  );
}
