import type { CardType } from '../types/payment';

export function digitsOnly(value: string): string { return value.replace(/\D/g, ''); }

export function formatCardNumber(value: string): string {
  const digits = digitsOnly(value).slice(0, 19);
  return digits.match(/.{1,4}/g)?.join(' ') ?? '';
}

export function detectCardType(value: string): CardType {
  const digits = digitsOnly(value);
  if (/^4/.test(digits)) return 'Visa';
  if (/^3[47]/.test(digits)) return 'Amex';
  const firstTwo = Number(digits.slice(0, 2));
  const firstFour = Number(digits.slice(0, 4));
  if ((firstTwo >= 51 && firstTwo <= 55) || (firstFour >= 2221 && firstFour <= 2720)) return 'Mastercard';
  return 'Unknown';
}

export function luhnCheck(value: string): boolean {
  const digits = digitsOnly(value);
  if (digits.length < 12 || digits.length > 19) return false;
  let sum = 0;
  let doubleDigit = false;
  for (let index = digits.length - 1; index >= 0; index -= 1) {
    let digit = Number(digits[index]);
    if (doubleDigit) { digit *= 2; if (digit > 9) digit -= 9; }
    sum += digit;
    doubleDigit = !doubleDigit;
  }
  return sum % 10 === 0;
}

export function isValidExpiry(value: string, now = new Date()): boolean {
  if (!/^((0[1-9])|(1[0-2]))\/\d{2}$/.test(value)) return false;
  const [monthText, yearText] = value.split('/');
  const month = Number(monthText);
  const year = 2000 + Number(yearText);
  return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
}

export function formatExpiry(value: string): string {
  const digits = digitsOnly(value).slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

export function formatMoney(amount: number, currency: 'INR' | 'USD'): string {
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency', currency, maximumFractionDigits: 2,
  }).format(amount || 0);
}

export function validateCardholder(name: string): string {
  if (!name.trim()) return 'Cardholder name is required';
  if (!/^[\p{L}][\p{L}\s'.-]{1,49}$/u.test(name.trim())) return 'Enter a valid full name';
  return '';
}

export function validateCardNumber(value: string): string {
  const digits = digitsOnly(value);
  if (!digits) return 'Card number is required';
  if (!luhnCheck(digits)) return 'Enter a valid card number';
  const type = detectCardType(digits);
  if (type === 'Unknown') return 'Supported cards: Visa, Mastercard or Amex';
  if (type === 'Amex' && digits.length !== 15) return 'American Express cards have 15 digits';
  if (type !== 'Amex' && digits.length !== 16) return 'Enter a 16-digit card number';
  return '';
}

export function validateExpiry(value: string): string {
  if (!value) return 'Expiry date is required';
  if (!/^((0[1-9])|(1[0-2]))\/\d{2}$/.test(value)) return 'Enter a valid MM/YY date';
  return isValidExpiry(value) ? '' : 'This card has expired';
}

export function validateCvv(value: string, cardType: CardType): string {
  if (!value) return 'Security code is required';
  const expected = cardType === 'Amex' ? 4 : 3;
  return new RegExp(`^\\d{${expected}}$`).test(value) ? '' : `Enter a ${expected}-digit security code`;
}

export function validateAmount(value: string): string {
  if (!value.trim()) return 'Amount is required';
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) return 'Enter an amount greater than zero';
  if (amount > 10000000) return 'Amount exceeds the demo limit';
  return '';
}
