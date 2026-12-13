import { Decimal } from 'decimal.js';
import { NextFunction, Response } from 'express';
import { prisma } from '../config/prisma.js';
import { AuthRequest } from '../middleware/auth.js';
import {
  computeCategoryBreakdown,
  computeCurrencyBreakdown,
  computeMonthlyTrends,
} from '../services/analyticsService.js';
import { syncRenewalNotifications } from '../services/notificationService.js';
import {
  EXCHANGE_RATE_SOURCE,
  convertCurrency,
  diffDaysUtc,
  roundMoney,
  toAnnualEquivalent,
  toMonthlyEquivalent,
  toUtcDateOnly,
} from '../utils/finance.js';

export async function getDashboardSummary(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    await syncRenewalNotifications(user.id);

    const [subscriptions, activities] = await Promise.all([
      prisma.subscription.findMany({ where: { userId: user.id } }),
      prisma.activity.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
    ]);

    const activeSubs = subscriptions.filter((s) => s.status === 'ACTIVE');
    const pausedCount = subscriptions.filter((s) => s.status === 'PAUSED').length;
    const cancelledCount = subscriptions.filter((s) => s.status === 'CANCELLED').length;

    let monthlyTotal = new Decimal(0);
    let annualTotal = new Decimal(0);
    const today = toUtcDateOnly(new Date());
    let upcoming7DaysCount = 0;

    for (const sub of activeSubs) {
      const m = convertCurrency(
        toMonthlyEquivalent(sub.amount.toString(), sub.billingCycle),
        sub.currency,
        user.defaultCurrency
      );
      const a = convertCurrency(
        toAnnualEquivalent(sub.amount.toString(), sub.billingCycle),
        sub.currency,
        user.defaultCurrency
      );
      monthlyTotal = monthlyTotal.plus(m);
      annualTotal = annualTotal.plus(a);

      const diff = diffDaysUtc(today, sub.nextBillingDate);
      if (diff >= 0 && diff <= 7) {
        upcoming7DaysCount += 1;
      }
    }

    const trends = computeMonthlyTrends(subscriptions, user.defaultCurrency, 2);
    const prevMonth = trends.length >= 2 ? trends[0].monthlySpend : 0;
    const currentMonthVal = roundMoney(monthlyTotal);
    const monthChangePct =
      prevMonth > 0
        ? new Decimal(currentMonthVal - prevMonth)
            .div(prevMonth)
            .mul(100)
            .toDecimalPlaces(1)
            .toNumber()
        : 0;

    const currencyBreakdown = computeCurrencyBreakdown(subscriptions);

    res.status(200).json({
      currency: user.defaultCurrency,
      monthlySpending: currentMonthVal,
      previousMonthSpending: prevMonth,
      monthlyChangePct: monthChangePct,
      annualProjection: roundMoney(annualTotal),
      activeCount: activeSubs.length,
      pausedCount,
      cancelledCount,
      upcomingRenewalsCount: upcoming7DaysCount,
      currencyBreakdown,
      exchangeRateSource: EXCHANGE_RATE_SOURCE,
      recentActivity: activities,
    });
  } catch (err) {
    next(err);
  }
}

export async function getDashboardSpending(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    const subscriptions = await prisma.subscription.findMany({
      where: { userId: user.id },
    });

    const monthlySeries = computeMonthlyTrends(subscriptions, user.defaultCurrency, 6);
    const categoryBreakdown = computeCategoryBreakdown(subscriptions, user.defaultCurrency);

    res.status(200).json({
      currency: user.defaultCurrency,
      series: monthlySeries,
      categories: categoryBreakdown,
    });
  } catch (err) {
    next(err);
  }
}

export async function getDashboardUpcoming(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    const today = toUtcDateOnly(new Date());

    const activeSubs = await prisma.subscription.findMany({
      where: {
        userId: user.id,
        status: 'ACTIVE',
      },
      orderBy: { nextBillingDate: 'asc' },
    });

    const enriched = activeSubs
      .map((sub) => {
        const daysUntil = diffDaysUtc(today, sub.nextBillingDate);
        return {
          id: sub.id,
          name: sub.name,
          provider: sub.provider,
          category: sub.category,
          amount: Number(sub.amount),
          currency: sub.currency,
          billingCycle: sub.billingCycle,
          nextBillingDate: sub.nextBillingDate,
          daysUntil,
          isOverdue: daysUntil < 0,
        };
      })
      .sort((a, b) => a.daysUntil - b.daysUntil)
      .slice(0, 5);

    res.status(200).json({
      upcoming: enriched,
    });
  } catch (err) {
    next(err);
  }
}
