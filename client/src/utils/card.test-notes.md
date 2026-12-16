Manual validation checklist for `utils/card.ts`:
- Visa: 4242424242424242 passes Luhn and is classified Visa.
- Mastercard: 5555555555554444 passes Luhn and is classified Mastercard.
- Amex: 378282246310005 passes Luhn and is classified Amex; CVV length is 4.
- Invalid Luhn number is rejected.
- Expiry current month/year is accepted; prior month is rejected.
- INR and USD formatting uses Intl.NumberFormat.
