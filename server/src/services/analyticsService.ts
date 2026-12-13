import { Subscription } from '@prisma/client';
import { Decimal } from 'decimal.js';
import { format, startOfMonth, subMonths } from 'date-fns';
import {
  CATEGORIES,
  EXCHANGE_RATE_SOURCE,
  convertCurrency,
  diffDaysUtc,
  roundMoney,
  toAnnualEquivalent,
  toMonthlyEquivalent,
  toUtcDateOnly,
} from '../utils/finance.js';

export interface CurrencyBreakdown {
  currency: string;
  monthlyTotal: number;
  annualTotal: number;
  count: number;
}

export interface DuplicateWarning {
  reason: string;
  subscriptions: Array<{
    id: string;
    name: string;
    provider: string;
    category: string;
    amount: number;
    currency: string;
  }>;
}

export interface OverlapInsight {
  category: string;
  count: number;
  message: string;
  subscriptions: Array<{
    id: string;
    name: string;
    provider: string;
    monthlyEquivalent: number;
  }>;
}

export interface SmartInsight {
  id: string;
  kind: 'info' | 'warning' | 'trend' | 'usage';
  title: string;
  description: string;
}

function normalizeServiceKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/(plus|pro|premium|individual|family|team|plan|standard|basic)$/g, '');
}

export function computeCurrencyBreakdown(
  subscriptions: Subscription[]
): CurrencyBreakdown[] {
  const map = new Map<string, { monthly: Decimal; annual: Decimal; count: number }>();

  for (const sub of subscriptions) {
    if (sub.status !== 'ACTIVE') continue;
    const entry = map.get(sub.currency) || {
      monthly: new Decimal(0),
      annual: new Decimal(0),
      count: 0,
    };
    entry.monthly = entry.monthly.plus(toMonthlyEquivalent(sub.amount.toString(), sub.billingCycle));
    entry.annual = entry.annual.plus(toAnnualEquivalent(sub.amount.toString(), sub.billingCycle));
    entry.count += 1;
    map.set(sub.currency, entry);
  }

  return Array.from(map.entries()).map(([currency, data]) => ({
    currency,
    monthlyTotal: roundMoney(data.monthly),
    annualTotal: roundMoney(data.annual),
    count: data.count,
  }));
}

/**
 * Calculates historical monthly recurring spend for the last N months
 * using actual subscription startDate, status, and normalized monthly value.
 */
export function computeMonthlyTrends(
  subscriptions: Subscription[],
  targetCurrency: string,
  monthsCount: number
) {
  const now = new Date();
  const points: Array<{
    month: string;
    label: string;
    monthlySpend: number;
    yearlyProjected: number;
    activeCount: number;
  }> = [];

  for (let i = monthsCount - 1; i >= 0; i -= 1) {
    const monthDate = startOfMonth(subMonths(now, i));
    const monthEndUtc = new Date(
      Date.UTC(monthDate.getFullYear(), monthDate.getMonth() + 1, 0, 23, 59, 59)
    );
    const monthStartUtc = new Date(Date.UTC(monthDate.getFullYear(), monthDate.getMonth(), 1));

    let monthTotal = new Decimal(0);
    let activeCount = 0;

    for (const sub of subscriptions) {
      const started = toUtcDateOnly(sub.startDate);
      if (started > monthEndUtc) continue;

      if (sub.status === 'ACTIVE') {
        const monthly = toMonthlyEquivalent(sub.amount.toString(), sub.billingCycle);
        const converted = convertCurrency(monthly, sub.currency, targetCurrency);
        monthTotal = monthTotal.plus(converted);
        activeCount += 1;
      } else if (sub.status === 'CANCELLED' || sub.status === 'PAUSED') {
        // Include historical spend for months before the subscription was updated/cancelled
        const updatedAt = toUtcDateOnly(sub.updatedAt);
        if (updatedAt >= monthStartUtc && i > 0) {
          const monthly = toMonthlyEquivalent(sub.amount.toString(), sub.billingCycle);
          const converted = convertCurrency(monthly, sub.currency, targetCurrency);
          monthTotal = monthTotal.plus(converted);
          activeCount += 1;
        }
      }
    }

    const monthlyVal = roundMoney(monthTotal);
    points.push({
      month: format(monthDate, 'yyyy-MM'),
      label: format(monthDate, 'MMM yyyy'),
      monthlySpend: monthlyVal,
      yearlyProjected: roundMoney(monthTotal.mul(12)),
      activeCount,
    });
  }

  return points;
}

export function computeCategoryBreakdown(
  subscriptions: Subscription[],
  targetCurrency: string
) {
  const activeSubs = subscriptions.filter((s) => s.status === 'ACTIVE');
  let totalMonthly = new Decimal(0);
  const categoryTotals = new Map<
    string,
    { monthly: Decimal; annual: Decimal; count: number }
  >();

  for (const cat of CATEGORIES) {
    categoryTotals.set(cat, {
      monthly: new Decimal(0),
      annual: new Decimal(0),
      count: 0,
    });
  }

  for (const sub of activeSubs) {
    const monthly = convertCurrency(
      toMonthlyEquivalent(sub.amount.toString(), sub.billingCycle),
      sub.currency,
      targetCurrency
    );
    const annual = convertCurrency(
      toAnnualEquivalent(sub.amount.toString(), sub.billingCycle),
      sub.currency,
      targetCurrency
    );
    totalMonthly = totalMonthly.plus(monthly);

    const bucket = categoryTotals.get(sub.category) || {
      monthly: new Decimal(0),
      annual: new Decimal(0),
      count: 0,
    };
    bucket.monthly = bucket.monthly.plus(monthly);
    bucket.annual = bucket.annual.plus(annual);
    bucket.count += 1;
    categoryTotals.set(sub.category, bucket);
  }

  return Array.from(categoryTotals.entries())
    .map(([category, data]) => {
      const percentage = totalMonthly.gt(0)
        ? data.monthly.div(totalMonthly).mul(100).toDecimalPlaces(1).toNumber()
        : 0;
      return {
        category,
        monthlyAmount: roundMoney(data.monthly),
        annualAmount: roundMoney(data.annual),
        percentage,
        count: data.count,
      };
    })
    .sort((a, b) => b.monthlyAmount - a.monthlyAmount);
}

export function detectDuplicates(subscriptions: Subscription[]): DuplicateWarning[] {
  const activeSubs = subscriptions.filter((s) => s.status !== 'CANCELLED');
  const warnings: DuplicateWarning[] = [];
  const seenGroupIds = new Set<string>();

  // Group by normalized name or same provider + same category
  for (let i = 0; i < activeSubs.length; i += 1) {
    const a = activeSubs[i];
    const matches = [a];

    for (let j = i + 1; j < activeSubs.length; j += 1) {
      const b = activeSubs[j];
      const sameNormalizedName =
        normalizeServiceKey(a.name) !== '' &&
        normalizeServiceKey(a.name) === normalizeServiceKey(b.name);
      const sameProviderAndCategory =
        a.provider.trim().toLowerCase() === b.provider.trim().toLowerCase() &&
        a.category === b.category;

      if (sameNormalizedName || sameProviderAndCategory) {
        matches.push(b);
      }
    }

    if (matches.length > 1) {
      const signature = matches
        .map((m) => m.id)
        .sort()
        .join(':');
      if (!seenGroupIds.has(signature)) {
        seenGroupIds.add(signature);
        warnings.push({
          reason: `Possible duplicate subscriptions under ${a.provider} (${a.category})`,
          subscriptions: matches.map((m) => ({
            id: m.id,
            name: m.name,
            provider: m.provider,
            category: m.category,
            amount: Number(m.amount),
            currency: m.currency,
          })),
        });
      }
    }
  }

  return warnings;
}

export function detectOverlaps(
  subscriptions: Subscription[],
  targetCurrency: string
): OverlapInsight[] {
  const activeSubs = subscriptions.filter((s) => s.status === 'ACTIVE');
  const byCategory = new Map<string, Subscription[]>();

  for (const sub of activeSubs) {
    const list = byCategory.get(sub.category) || [];
    list.push(sub);
    byCategory.set(sub.category, list);
  }

  const overlaps: OverlapInsight[] = [];
  for (const [category, subs] of byCategory.entries()) {
    if (subs.length >= 2) {
      overlaps.push({
        category,
        count: subs.length,
        message: `You have ${subs.length} active subscriptions in the ${category} category.`,
        subscriptions: subs.map((s) => ({
          id: s.id,
          name: s.name,
          provider: s.provider,
          monthlyEquivalent: roundMoney(
            convertCurrency(
              toMonthlyEquivalent(s.amount.toString(), s.billingCycle),
              s.currency,
              targetCurrency
            )
          ),
        })),
      });
    }
  }

  return overlaps.sort((a, b) => b.count - a.count);
}

export function computePotentialSavings(
  subscriptions: Subscription[],
  targetCurrency: string
) {
  const candidates = subscriptions.filter(
    (s) => s.status === 'ACTIVE' && (s.usageFrequency === 'RARELY' || s.usageFrequency === 'NEVER')
  );

  let monthlyTotal = new Decimal(0);
  let annualTotal = new Decimal(0);

  const items = candidates.map((sub) => {
    const monthly = convertCurrency(
      toMonthlyEquivalent(sub.amount.toString(), sub.billingCycle),
      sub.currency,
      targetCurrency
    );
    const annual = convertCurrency(
      toAnnualEquivalent(sub.amount.toString(), sub.billingCycle),
      sub.currency,
      targetCurrency
    );
    monthlyTotal = monthlyTotal.plus(monthly);
    annualTotal = annualTotal.plus(annual);

    return {
      id: sub.id,
      name: sub.name,
      provider: sub.provider,
      category: sub.category,
      usageFrequency: sub.usageFrequency,
      monthlyEquivalent: roundMoney(monthly),
      annualEquivalent: roundMoney(annual),
      originalAmount: Number(sub.amount),
      originalCurrency: sub.currency,
      billingCycle: sub.billingCycle,
    };
  });

  return {
    monthlySavings: roundMoney(monthlyTotal),
    annualSavings: roundMoney(annualTotal),
    disclaimer:
      'These figures are estimates based on subscriptions you marked as rarely or never used. Review each service before deciding whether to pause or cancel.',
    subscriptions: items.sort((a, b) => b.monthlyEquivalent - a.monthlyEquivalent),
  };
}

export function generateInsights(
  subscriptions: Subscription[],
  targetCurrency: string
) {
  const activeSubs = subscriptions.filter((s) => s.status === 'ACTIVE');
  const today = toUtcDateOnly(new Date());
  const insights: SmartInsight[] = [];

  const categories = computeCategoryBreakdown(subscriptions, targetCurrency).filter(
    (c) => c.count > 0
  );

  if (categories.length > 0) {
    const top = categories[0];
    insights.push({
      id: 'top-category',
      kind: 'info',
      title: `${top.category} leads your recurring spend`,
      description: `${top.category} accounts for ${top.percentage}% of your normalized monthly subscription spending.`,
    });
  }

  const renewingSoon = activeSubs.filter((s) => {
    const diff = diffDaysUtc(today, s.nextBillingDate);
    return diff >= 0 && diff <= 7;
  });

  if (renewingSoon.length > 0) {
    insights.push({
      id: 'renewing-week',
      kind: 'warning',
      title: `${renewingSoon.length} subscription${renewingSoon.length === 1 ? '' : 's'} renewing this week`,
      description: `You have ${renewingSoon.length} subscription${renewingSoon.length === 1 ? '' : 's'} scheduled for renewal within the next 7 days (${renewingSoon.map((s) => s.name).slice(0, 3).join(', ')}${renewingSoon.length > 3 ? '...' : ''}).`,
    });
  }

  // Yearly billing share
  let totalAnnual = new Decimal(0);
  let yearlyCycleAnnual = new Decimal(0);
  for (const sub of activeSubs) {
    const annual = convertCurrency(
      toAnnualEquivalent(sub.amount.toString(), sub.billingCycle),
      sub.currency,
      targetCurrency
    );
    totalAnnual = totalAnnual.plus(annual);
    if (sub.billingCycle === 'YEARLY') {
      yearlyCycleAnnual = yearlyCycleAnnual.plus(annual);
    }
  }

  if (totalAnnual.gt(0) && yearlyCycleAnnual.gt(0)) {
    const pct = yearlyCycleAnnual.div(totalAnnual).mul(100).toDecimalPlaces(0).toNumber();
    insights.push({
      id: 'yearly-share',
      kind: 'info',
      title: 'Annual billing footprint',
      description: `Your yearly subscriptions account for ${pct}% of your projected annual spending.`,
    });
  }

  // Unused / rarely used
  const unused = activeSubs.filter(
    (s) => s.usageFrequency === 'NEVER' || s.usageFrequency === 'RARELY'
  );
  for (const sub of unused.slice(0, 2)) {
    insights.push({
      id: `usage-${sub.id}`,
      kind: 'usage',
      title: `Low reported usage: ${sub.name}`,
      description: `You marked ${sub.name} as "${sub.usageFrequency.toLowerCase()}" used. Consider reviewing whether it still fits your needs.`,
    });
  }

  // Month-over-month spending comparison
  const trends = computeMonthlyTrends(subscriptions, targetCurrency, 2);
  if (trends.length === 2) {
    const prev = trends[0].monthlySpend;
    const curr = trends[1].monthlySpend;
    if (prev > 0 && curr !== prev) {
      const changePct = new Decimal(curr - prev)
        .div(prev)
        .mul(100)
        .toDecimalPlaces(1)
        .toNumber();
      if (changePct > 0) {
        insights.push({
          id: 'mom-increase',
          kind: 'trend',
          title: 'Monthly spending increased',
          description: `Your recurring subscription spending increased by ${changePct}% compared with last month.`,
        });
      } else {
        insights.push({
          id: 'mom-decrease',
          kind: 'trend',
          title: 'Monthly spending decreased',
          description: `Your recurring subscription spending decreased by ${Math.abs(changePct)}% compared with last month.`,
        });
      }
    }
  }

  const duplicates = detectDuplicates(subscriptions);
  const overlaps = detectOverlaps(subscriptions, targetCurrency);
  const potentialSavings = computePotentialSavings(subscriptions, targetCurrency);

  return {
    insights,
    duplicates,
    overlaps,
    potentialSavings,
    exchangeRateSource: EXCHANGE_RATE_SOURCE,
  };
}
