import { Decimal } from 'decimal.js';
import { NextFunction, Response } from 'express';
import { prisma } from '../config/prisma.js';
import { AuthRequest } from '../middleware/auth.js';
import {
  computeCategoryBreakdown,
  computeCurrencyBreakdown,
  computeMonthlyTrends,
  generateInsights,
} from '../services/analyticsService.js';
import {
  EXCHANGE_RATE_SOURCE,
  convertCurrency,
  roundMoney,
  toAnnualEquivalent,
  toMonthlyEquivalent,
} from '../utils/finance.js';

export async function getAnalyticsOverview(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    const subscriptions = await prisma.subscription.findMany({
      where: { userId: user.id },
    });

    const activeSubs = subscriptions.filter((s) => s.status === 'ACTIVE');

    let totalMonthly = new Decimal(0);
    let totalYearly = new Decimal(0);

    const normalizedList = activeSubs.map((sub) => {
      const m = convertCurrency(
        toMonthlyEquivalent(sub.amount.toString(), sub.billingCycle),
        sub.currency,
        user.defaultCurrency
      );
      const y = convertCurrency(
        toAnnualEquivalent(sub.amount.toString(), sub.billingCycle),
        sub.currency,
        user.defaultCurrency
      );
      totalMonthly = totalMonthly.plus(m);
      totalYearly = totalYearly.plus(y);

      return {
        id: sub.id,
        name: sub.name,
        provider: sub.provider,
        category: sub.category,
        amount: Number(sub.amount),
        currency: sub.currency,
        billingCycle: sub.billingCycle,
        normalizedMonthly: roundMoney(m),
        normalizedAnnual: roundMoney(y),
      };
    });

    const sortedByCost = [...normalizedList].sort(
      (a, b) => b.normalizedMonthly - a.normalizedMonthly
    );

    const averageMonthlyCost =
      activeSubs.length > 0
        ? roundMoney(totalMonthly.div(activeSubs.length))
        : 0;

    res.status(200).json({
      currency: user.defaultCurrency,
      totalMonthly: roundMoney(totalMonthly),
      totalYearly: roundMoney(totalYearly),
      averageCost: averageMonthlyCost,
      activeCount: activeSubs.length,
      highestCost: sortedByCost[0] || null,
      lowestCost: sortedByCost[sortedByCost.length - 1] || null,
      currencyBreakdown: computeCurrencyBreakdown(subscriptions),
      exchangeRateSource: EXCHANGE_RATE_SOURCE,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAnalyticsCategories(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    const subscriptions = await prisma.subscription.findMany({
      where: { userId: user.id },
    });

    const categories = computeCategoryBreakdown(subscriptions, user.defaultCurrency);
    res.status(200).json({
      currency: user.defaultCurrency,
      categories,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAnalyticsTrends(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    const rawMonths = Number(req.query.months || 6);
    const months = [3, 6, 12].includes(rawMonths) ? rawMonths : 6;

    const subscriptions = await prisma.subscription.findMany({
      where: { userId: user.id },
    });

    const trends = computeMonthlyTrends(subscriptions, user.defaultCurrency, months);
    res.status(200).json({
      currency: user.defaultCurrency,
      months,
      trends,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAnalyticsInsights(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    const subscriptions = await prisma.subscription.findMany({
      where: { userId: user.id },
    });

    const result = generateInsights(subscriptions, user.defaultCurrency);
    res.status(200).json({
      currency: user.defaultCurrency,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}
