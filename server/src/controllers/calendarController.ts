import { Decimal } from 'decimal.js';
import { NextFunction, Response } from 'express';
import { prisma } from '../config/prisma.js';
import { AuthRequest } from '../middleware/auth.js';
import {
  advanceBillingDate,
  convertCurrency,
  diffDaysUtc,
  roundMoney,
  toUtcDateOnly,
} from '../utils/finance.js';

export async function getCalendarRenewals(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    const now = new Date();
    const monthParam =
      typeof req.query.month === 'string' && /^\d{4}-\d{2}$/.test(req.query.month)
        ? req.query.month
        : `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;

    const [yearStr, monthStr] = monthParam.split('-');
    const year = Number(yearStr);
    const monthIndex = Number(monthStr) - 1; // 0-indexed

    const monthStart = new Date(Date.UTC(year, monthIndex, 1));
    const monthEnd = new Date(Date.UTC(year, monthIndex + 1, 0));
    const today = toUtcDateOnly(new Date());

    const activeSubs = await prisma.subscription.findMany({
      where: {
        userId: user.id,
        status: 'ACTIVE',
      },
      orderBy: { nextBillingDate: 'asc' },
    });

    const events: Array<{
      id: string;
      subscriptionId: string;
      name: string;
      provider: string;
      category: string;
      amount: number;
      currency: string;
      billingCycle: string;
      date: string;
      daysUntil: number;
      isOverdue: boolean;
      status: string;
    }> = [];

    let monthTotalInDefaultCurrency = new Decimal(0);

    for (const sub of activeSubs) {
      const anchorDay = toUtcDateOnly(sub.startDate).getUTCDate();
      let cursor = toUtcDateOnly(sub.nextBillingDate);

      // Include overdue date if it falls inside this viewed month, and project forward occurrences inside monthEnd
      let guard = 0;
      while (cursor <= monthEnd && guard < 12) {
        if (cursor >= monthStart && cursor <= monthEnd) {
          const dateStr = cursor.toISOString().slice(0, 10);
          const daysUntil = diffDaysUtc(today, cursor);
          events.push({
            id: `${sub.id}:${dateStr}`,
            subscriptionId: sub.id,
            name: sub.name,
            provider: sub.provider,
            category: sub.category,
            amount: Number(sub.amount),
            currency: sub.currency,
            billingCycle: sub.billingCycle,
            date: dateStr,
            daysUntil,
            isOverdue: daysUntil < 0 && dateStr === toUtcDateOnly(sub.nextBillingDate).toISOString().slice(0, 10),
            status: sub.status,
          });
          monthTotalInDefaultCurrency = monthTotalInDefaultCurrency.plus(
            convertCurrency(sub.amount.toString(), sub.currency, user.defaultCurrency)
          );
        }
        cursor = advanceBillingDate(cursor, sub.billingCycle, anchorDay);
        guard += 1;
      }
    }

    events.sort((a, b) => a.date.localeCompare(b.date));

    res.status(200).json({
      month: monthParam,
      currency: user.defaultCurrency,
      estimatedMonthTotal: roundMoney(monthTotalInDefaultCurrency),
      events,
    });
  } catch (err) {
    next(err);
  }
}
