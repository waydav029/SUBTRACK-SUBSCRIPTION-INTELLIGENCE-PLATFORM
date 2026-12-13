import { Decimal } from 'decimal.js';

export const CATEGORIES = [
  'Entertainment',
  'Software',
  'Productivity',
  'Cloud Storage',
  'Music',
  'Education',
  'Other',
] as const;

export const BILLING_CYCLES = [
  'WEEKLY',
  'MONTHLY',
  'QUARTERLY',
  'HALF_YEARLY',
  'YEARLY',
] as const;

export const SUBSCRIPTION_STATUSES = ['ACTIVE', 'PAUSED', 'CANCELLED'] as const;

export const USAGE_FREQUENCIES = ['DAILY', 'WEEKLY', 'MONTHLY', 'RARELY', 'NEVER'] as const;

export const SUPPORTED_CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AUD', 'CAD', 'SGD'] as const;

/**
 * Documented static reference exchange rates relative to 1 USD.
 * Used when normalizing multi-currency subscriptions into the user's preferred display currency.
 * Separate native-currency totals are also returned by analytics endpoints for transparency.
 */
export const EXCHANGE_RATES_PER_USD: Record<string, number> = {
  USD: 1.0,
  INR: 85.0,
  EUR: 0.92,
  GBP: 0.79,
  AUD: 1.54,
  CAD: 1.41,
  SGD: 1.34,
};

export const EXCHANGE_RATE_SOURCE =
  'SubTrack Static Reference FX Table (1 USD = 85.00 INR, 0.92 EUR, 0.79 GBP, 1.54 AUD, 1.41 CAD, 1.34 SGD)';

export function convertCurrency(
  amount: Decimal.Value,
  fromCurrency: string,
  toCurrency: string
): Decimal {
  const value = new Decimal(amount);
  const from = fromCurrency.toUpperCase();
  const to = toCurrency.toUpperCase();
  if (from === to) {
    return value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  }
  const fromRate = EXCHANGE_RATES_PER_USD[from];
  const toRate = EXCHANGE_RATES_PER_USD[to];
  if (!fromRate || !toRate) {
    return value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  }
  const usdAmount = value.div(fromRate);
  return usdAmount.mul(toRate).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}

/**
 * Monthly equivalent:
 * - Weekly: amount * 52 / 12
 * - Monthly: amount
 * - Quarterly: amount / 3
 * - Half-yearly: amount / 6
 * - Yearly: amount / 12
 */
export function toMonthlyEquivalent(amount: Decimal.Value, billingCycle: string): Decimal {
  const val = new Decimal(amount);
  switch (billingCycle) {
    case 'WEEKLY':
      return val.mul(52).div(12).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    case 'MONTHLY':
      return val.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    case 'QUARTERLY':
      return val.div(3).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    case 'HALF_YEARLY':
      return val.div(6).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    case 'YEARLY':
      return val.div(12).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    default:
      return val.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  }
}

/**
 * Annual equivalent:
 * - Weekly: amount * 52
 * - Monthly: amount * 12
 * - Quarterly: amount * 4
 * - Half-yearly: amount * 2
 * - Yearly: amount
 */
export function toAnnualEquivalent(amount: Decimal.Value, billingCycle: string): Decimal {
  const val = new Decimal(amount);
  switch (billingCycle) {
    case 'WEEKLY':
      return val.mul(52).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    case 'MONTHLY':
      return val.mul(12).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    case 'QUARTERLY':
      return val.mul(4).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    case 'HALF_YEARLY':
      return val.mul(2).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    case 'YEARLY':
      return val.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    default:
      return val.mul(12).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  }
}

export function roundMoney(val: Decimal): number {
  return val.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber();
}

/**
 * UTC date-only helpers to avoid timezone & month-end drift.
 */
export function toUtcDateOnly(dateInput: Date | string): Date {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export function addMonthsUtcSafe(date: Date, months: number, anchorDay?: number): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + months;
  const targetDay = anchorDay ?? date.getUTCDate();
  const firstOfTarget = new Date(Date.UTC(year, month, 1));
  const lastDayOfTargetMonth = new Date(
    Date.UTC(firstOfTarget.getUTCFullYear(), firstOfTarget.getUTCMonth() + 1, 0)
  ).getUTCDate();
  const clampedDay = Math.min(targetDay, lastDayOfTargetMonth);
  return new Date(Date.UTC(firstOfTarget.getUTCFullYear(), firstOfTarget.getUTCMonth(), clampedDay));
}

export function advanceBillingDate(date: Date, billingCycle: string, anchorDay?: number): Date {
  const utc = toUtcDateOnly(date);
  switch (billingCycle) {
    case 'WEEKLY':
      return new Date(Date.UTC(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate() + 7));
    case 'MONTHLY':
      return addMonthsUtcSafe(utc, 1, anchorDay);
    case 'QUARTERLY':
      return addMonthsUtcSafe(utc, 3, anchorDay);
    case 'HALF_YEARLY':
      return addMonthsUtcSafe(utc, 6, anchorDay);
    case 'YEARLY':
      return addMonthsUtcSafe(utc, 12, anchorDay);
    default:
      return addMonthsUtcSafe(utc, 1, anchorDay);
  }
}

export function diffDaysUtc(fromDate: Date, toDate: Date): number {
  const a = toUtcDateOnly(fromDate).getTime();
  const b = toUtcDateOnly(toDate).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}
