import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CalendarDays,
  CreditCard,
  CircleDollarSign,
  LockKeyhole,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import type { Currency } from '../types/payment';
import {
  detectCardType,
  digitsOnly,
  formatCardNumber,
  formatExpiry,
  validateAmount,
  validateCardNumber,
  validateCardholder,
  validateCvv,
  validateExpiry,
} from '../utils/card';

export interface PaymentFormValues {
  cardholderName: string;
  cardNumber: string;
  expiryDate: string;
  cvv: string;
  amount: string;
  currency: Currency;
}

export type PaymentPreviewValues = Pick<PaymentFormValues, 'cardholderName' | 'cardNumber' | 'expiryDate'>;

interface Props {
  disabled: boolean;
  onSubmit: (values: PaymentFormValues) => void;
  onValuesChange: (values: PaymentPreviewValues) => void;
}

const initialValues: PaymentFormValues = {
  cardholderName: '',
  cardNumber: '',
  expiryDate: '',
  cvv: '',
  amount: '2499',
  currency: 'INR',
};

type FieldName = keyof PaymentFormValues;
type ErrorField = Exclude<FieldName, 'currency'>;

export default function PaymentForm({ disabled, onSubmit, onValuesChange }: Props) {
  const [values, setValues] = useState<PaymentFormValues>(initialValues);
  const [touched, setTouched] = useState<Partial<Record<ErrorField, boolean>>>({});
  const cardType = useMemo(() => detectCardType(values.cardNumber), [values.cardNumber]);

  const errors = useMemo<Record<ErrorField, string>>(() => ({
    cardholderName: validateCardholder(values.cardholderName),
    cardNumber: validateCardNumber(values.cardNumber),
    expiryDate: validateExpiry(values.expiryDate),
    cvv: validateCvv(values.cvv, cardType),
    amount: validateAmount(values.amount),
  }), [values, cardType]);

  const valid = Object.values(errors).every((error) => error.length === 0);
  const fieldError = (field: ErrorField) => (touched[field] ? errors[field] : '');

  useEffect(() => {
    onValuesChange({ cardholderName: values.cardholderName, cardNumber: values.cardNumber, expiryDate: values.expiryDate });
  }, [values, onValuesChange]);

  function update<K extends FieldName>(field: K, value: PaymentFormValues[K]) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function blur(field: ErrorField) {
    setTouched((current) => ({ ...current, [field]: true }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched({ cardholderName: true, cardNumber: true, expiryDate: true, cvv: true, amount: true });
    if (!valid || disabled) return;
    onSubmit(values);
  }

  function inputClass(field: ErrorField) {
    return `field-control${fieldError(field) ? ' invalid' : ''}`;
  }

  function touchWhileTyping(field: ErrorField) {
    if (touched[field]) setTouched((current) => ({ ...current, [field]: true }));
  }

  const cvvLength = cardType === 'Amex' ? 4 : 3;

  return (
    <form className="payment-form" onSubmit={submit} noValidate>
      <div className="section-heading">
        <div><span className="eyebrow">PAYMENT DETAILS</span><h2>Card information</h2></div>
        <span className="secure-chip"><LockKeyhole size={12} /> SECURE FORM</span>
      </div>

      <div className="form-grid">
        <div className="field full-field">
          <label htmlFor="cardholderName">Cardholder name</label>
          <div className="input-shell">
            <UserRound size={17} />
            <input
              id="cardholderName"
              className={inputClass('cardholderName')}
              autoComplete="cc-name"
              placeholder="Name as shown on card"
              value={values.cardholderName}
              onChange={(event) => { update('cardholderName', event.target.value); touchWhileTyping('cardholderName'); }}
              onBlur={() => blur('cardholderName')}
              aria-invalid={Boolean(fieldError('cardholderName'))}
              aria-describedby="cardholderName-error"
            />
          </div>
          <p id="cardholderName-error" className="field-error" aria-live="polite">{fieldError('cardholderName')}</p>
        </div>

        <div className="field full-field">
          <div className="label-row"><label htmlFor="cardNumber">Card number</label><span className="card-brands">VISA · MC · AMEX</span></div>
          <div className="input-shell">
            <CreditCard size={17} />
            <input
              id="cardNumber"
              className={inputClass('cardNumber')}
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="0000 0000 0000 0000"
              value={values.cardNumber}
              onChange={(event) => {
                update('cardNumber', formatCardNumber(event.target.value));
                setTouched((current) => ({ ...current, cardNumber: true }));
              }}
              onBlur={() => blur('cardNumber')}
              aria-invalid={Boolean(fieldError('cardNumber'))}
              aria-describedby="cardNumber-error"
            />
            {cardType !== 'Unknown' && <span className={`type-badge ${cardType.toLowerCase()}`}>{cardType}</span>}
          </div>
          <p id="cardNumber-error" className="field-error" aria-live="polite">{fieldError('cardNumber')}</p>
        </div>

        <div className="field">
          <label htmlFor="expiryDate">Expiry date</label>
          <div className="input-shell">
            <CalendarDays size={17} />
            <input
              id="expiryDate"
              className={inputClass('expiryDate')}
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="MM / YY"
              value={values.expiryDate}
              onChange={(event) => { update('expiryDate', formatExpiry(event.target.value)); touchWhileTyping('expiryDate'); }}
              onBlur={() => blur('expiryDate')}
              aria-invalid={Boolean(fieldError('expiryDate'))}
              aria-describedby="expiryDate-error"
            />
          </div>
          <p id="expiryDate-error" className="field-error" aria-live="polite">{fieldError('expiryDate')}</p>
        </div>

        <div className="field">
          <div className="label-row"><label htmlFor="cvv">Security code</label><span className="hint">{cvvLength} digits</span></div>
          <div className="input-shell">
            <LockKeyhole size={17} />
            <input
              id="cvv"
              className={inputClass('cvv')}
              inputMode="numeric"
              autoComplete="cc-csc"
              maxLength={cvvLength}
              placeholder={cardType === 'Amex' ? '••••' : '•••'}
              value={values.cvv}
              onChange={(event) => { update('cvv', digitsOnly(event.target.value).slice(0, cvvLength)); touchWhileTyping('cvv'); }}
              onBlur={() => blur('cvv')}
              aria-invalid={Boolean(fieldError('cvv'))}
              aria-describedby="cvv-error"
            />
          </div>
          <p id="cvv-error" className="field-error" aria-live="polite">{fieldError('cvv')}</p>
        </div>

        <div className="field full-field">
          <label htmlFor="amount">Payment amount</label>
          <div className="amount-shell">
            <div className="currency-select">
              <CircleDollarSign size={16} />
              <select aria-label="Currency" value={values.currency} onChange={(event) => update('currency', event.target.value as Currency)}>
                <option value="INR">INR</option>
                <option value="USD">USD</option>
              </select>
            </div>
            <input
              id="amount"
              className={inputClass('amount')}
              type="number"
              min="0.01"
              max="10000000"
              step="0.01"
              inputMode="decimal"
              placeholder="0.00"
              value={values.amount}
              onChange={(event) => { update('amount', event.target.value); touchWhileTyping('amount'); }}
              onBlur={() => blur('amount')}
              aria-invalid={Boolean(fieldError('amount'))}
              aria-describedby="amount-error"
            />
          </div>
          <p id="amount-error" className="field-error" aria-live="polite">{fieldError('amount')}</p>
        </div>
      </div>

      <div className="form-footnote"><ShieldCheck size={15} /><span>Use test card details only. This form does not process real payments.</span></div>
      <button className="pay-button" type="submit" disabled={!valid || disabled}>
        {disabled ? 'Processing payment…' : <>Pay securely <ArrowRight size={17} /></>}
      </button>
      <div className="payment-legal"><LockKeyhole size={12} /> Simulated checkout <span>•</span> No payment SDK</div>
    </form>
  );
}
