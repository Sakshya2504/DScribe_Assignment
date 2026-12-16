import type { NextFunction, Request, Response } from 'express';

export interface PaymentRequestBody {
  transactionId?: string;
  cardholderName?: string;
  cardNumber?: string;
  expiryDate?: string;
  cvv?: string;
  amount?: number;
  currency?: 'INR' | 'USD';
  cardType?: 'Visa' | 'Mastercard' | 'Amex';
  attempt?: number;
}

function luhnValid(cardNumber: string): boolean {
  let sum = 0;
  let doubleDigit = false;

  for (let index = cardNumber.length - 1; index >= 0; index -= 1) {
    let digit = Number(cardNumber[index]);
    if (doubleDigit) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    doubleDigit = !doubleDigit;
  }

  return sum % 10 === 0;
}

function cardTypeOf(cardNumber: string): PaymentRequestBody['cardType'] {
  if (/^4/.test(cardNumber)) return 'Visa';
  if (/^3[47]/.test(cardNumber)) return 'Amex';

  const firstTwo = Number(cardNumber.slice(0, 2));
  const firstFour = Number(cardNumber.slice(0, 4));
  if ((firstTwo >= 51 && firstTwo <= 55) || (firstFour >= 2221 && firstFour <= 2720)) {
    return 'Mastercard';
  }

  return undefined;
}

function expiryIsCurrent(expiryDate: string): boolean {
  if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiryDate)) return false;

  const [monthText, yearText] = expiryDate.split('/');
  const month = Number(monthText);
  const year = 2000 + Number(yearText);
  const now = new Date();

  return year > now.getFullYear()
    || (year === now.getFullYear() && month >= now.getMonth() + 1);
}

export function validatePayment(req: Request, res: Response, next: NextFunction): void {
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as PaymentRequestBody;
  const cardNumber = typeof body.cardNumber === 'string' ? body.cardNumber.replace(/\D/g, '') : '';
  const cardType = cardTypeOf(cardNumber);

  const validId = typeof body.transactionId === 'string'
    && /^[A-Za-z0-9_-]{16,64}$/.test(body.transactionId);
  const validName = typeof body.cardholderName === 'string'
    && /^[\p{L}][\p{L}\s.'-]{0,48}$/u.test(body.cardholderName.trim());
  const validCard = Boolean(cardType)
    && (cardType === 'Amex' ? cardNumber.length === 15 : cardNumber.length === 16)
    && luhnValid(cardNumber);
  const validExpiry = typeof body.expiryDate === 'string' && expiryIsCurrent(body.expiryDate);
  const validCvv = typeof body.cvv === 'string'
    && (cardType === 'Amex' ? /^\d{4}$/.test(body.cvv) : /^\d{3}$/.test(body.cvv));
  const validAmount = typeof body.amount === 'number'
    && Number.isFinite(body.amount)
    && body.amount > 0
    && body.amount <= 10_000_000;
  const validCurrency = body.currency === 'INR' || body.currency === 'USD';
  const validCardType = body.cardType === cardType;
  const validAttempt = typeof body.attempt === 'number'
    && Number.isInteger(body.attempt)
    && body.attempt >= 1
    && body.attempt <= 3;

  if (!validId || !validName || !validCard || !validExpiry || !validCvv
    || !validAmount || !validCurrency || !validCardType || !validAttempt) {
    res.status(400).json({
      error: 'INVALID_PAYMENT',
      message: 'Some payment details are invalid or expired. Please review the form and try again.',
    });
    return;
  }

  next();
}
