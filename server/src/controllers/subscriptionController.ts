import { Prisma } from '@prisma/client';
import { NextFunction, Response } from 'express';
import { prisma } from '../config/prisma.js';
import { AuthRequest } from '../middleware/auth.js';
import { syncRenewalNotifications } from '../services/notificationService.js';
import { AppError } from '../utils/errors.js';
import {
  advanceBillingDate,
  convertCurrency,
  roundMoney,
  toAnnualEquivalent,
  toMonthlyEquivalent,
  toUtcDateOnly,
} from '../utils/finance.js';
import { subscriptionSchema, subscriptionUpdateSchema } from '../utils/validation.js';

function serializeSubscription(
  sub: {
    id: string;
    userId: string;
    name: string;
    provider: string;
    category: string;
    amount: Prisma.Decimal;
    currency: string;
    billingCycle: string;
    startDate: Date;
    nextBillingDate: Date;
    paymentMethod: string | null;
    website: string | null;
    notes: string | null;
    status: string;
    usageFrequency: string;
    isSample: boolean;
    createdAt: Date;
    updatedAt: Date;
  },
  displayCurrency: string
) {
  const amountNum = Number(sub.amount);
  const monthly = toMonthlyEquivalent(sub.amount.toString(), sub.billingCycle);
  const annual = toAnnualEquivalent(sub.amount.toString(), sub.billingCycle);
  const normalizedMonthly = roundMoney(convertCurrency(monthly, sub.currency, displayCurrency));
  const normalizedAnnual = roundMoney(convertCurrency(annual, sub.currency, displayCurrency));

  return {
    ...sub,
    amount: amountNum,
    monthlyEquivalent: roundMoney(monthly),
    annualEquivalent: roundMoney(annual),
    normalizedMonthly,
    normalizedAnnual,
    displayCurrency,
  };
}

export async function listSubscriptions(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category : '';
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const sortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'nextBillingDate';
    const sortOrder = req.query.sortOrder === 'desc' ? 'desc' : 'asc';
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 50)));

    const where: Prisma.SubscriptionWhereInput = {
      userId: user.id,
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { provider: { contains: search, mode: 'insensitive' } },
        { notes: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (category && category !== 'ALL') {
      where.category = category;
    }

    if (status && status !== 'ALL') {
      where.status = status;
    }

    let orderBy: Prisma.SubscriptionOrderByWithRelationInput = { nextBillingDate: sortOrder };
    if (sortBy === 'name') {
      orderBy = { name: sortOrder };
    } else if (sortBy === 'amount') {
      orderBy = { amount: sortOrder };
    } else if (sortBy === 'createdAt') {
      orderBy = { createdAt: sortOrder };
    }

    const [total, items] = await Promise.all([
      prisma.subscription.count({ where }),
      prisma.subscription.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    const serialized = items.map((s) => serializeSubscription(s, user.defaultCurrency));

    // If sorting by normalized price across currencies, sort serialized results accurately
    if (sortBy === 'price') {
      serialized.sort((a, b) =>
        sortOrder === 'asc'
          ? a.normalizedMonthly - b.normalizedMonthly
          : b.normalizedMonthly - a.normalizedMonthly
      );
    }

    res.status(200).json({
      items: serialized,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createSubscription(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    const data = subscriptionSchema.parse(req.body);

    const created = await prisma.subscription.create({
      data: {
        userId: user.id,
        name: data.name,
        provider: data.provider,
        category: data.category,
        amount: new Prisma.Decimal(data.amount.toFixed(2)),
        currency: data.currency,
        billingCycle: data.billingCycle,
        startDate: toUtcDateOnly(data.startDate),
        nextBillingDate: toUtcDateOnly(data.nextBillingDate),
        paymentMethod: data.paymentMethod || null,
        website: data.website || null,
        notes: data.notes || null,
        status: data.status,
        usageFrequency: data.usageFrequency,
      },
    });

    await prisma.activity.create({
      data: {
        userId: user.id,
        subscriptionId: created.id,
        action: 'ADDED',
        description: `Added ${created.name} (${created.currency} ${Number(created.amount).toFixed(2)} / ${created.billingCycle.toLowerCase().replace('_', '-')})`,
      },
    });

    await syncRenewalNotifications(user.id);

    res.status(201).json({
      subscription: serializeSubscription(created, user.defaultCurrency),
    });
  } catch (err) {
    next(err);
  }
}

export async function getSubscription(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    const id = String(req.params.id);
    const sub = await prisma.subscription.findFirst({
      where: { id, userId: user.id },
      include: {
        activities: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!sub) {
      throw new AppError('Subscription not found', 404, 'NOT_FOUND');
    }

    res.status(200).json({
      subscription: {
        ...serializeSubscription(sub, user.defaultCurrency),
        activities: sub.activities,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSubscription(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    const id = String(req.params.id);
    const existing = await prisma.subscription.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      throw new AppError('Subscription not found', 404, 'NOT_FOUND');
    }

    const data = subscriptionUpdateSchema.parse(req.body);

    const updated = await prisma.subscription.update({
      where: { id: existing.id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.provider !== undefined ? { provider: data.provider } : {}),
        ...(data.category !== undefined ? { category: data.category } : {}),
        ...(data.amount !== undefined
          ? { amount: new Prisma.Decimal(data.amount.toFixed(2)) }
          : {}),
        ...(data.currency !== undefined ? { currency: data.currency } : {}),
        ...(data.billingCycle !== undefined ? { billingCycle: data.billingCycle } : {}),
        ...(data.startDate !== undefined ? { startDate: toUtcDateOnly(data.startDate) } : {}),
        ...(data.nextBillingDate !== undefined
          ? { nextBillingDate: toUtcDateOnly(data.nextBillingDate) }
          : {}),
        ...(data.paymentMethod !== undefined ? { paymentMethod: data.paymentMethod } : {}),
        ...(data.website !== undefined ? { website: data.website } : {}),
        ...(data.notes !== undefined ? { notes: data.notes } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.usageFrequency !== undefined ? { usageFrequency: data.usageFrequency } : {}),
      },
    });

    let action = 'EDITED';
    let description = `Updated ${updated.name}`;
    if (data.status && data.status !== existing.status) {
      if (data.status === 'PAUSED') {
        action = 'PAUSED';
        description = `Paused ${updated.name}`;
      } else if (data.status === 'CANCELLED') {
        action = 'CANCELLED';
        description = `Cancelled ${updated.name}`;
      } else if (data.status === 'ACTIVE') {
        action = 'RESUMED';
        description = `Resumed ${updated.name}`;
      }
    }

    await prisma.activity.create({
      data: {
        userId: user.id,
        subscriptionId: updated.id,
        action,
        description,
      },
    });

    await syncRenewalNotifications(user.id);

    res.status(200).json({
      subscription: serializeSubscription(updated, user.defaultCurrency),
    });
  } catch (err) {
    next(err);
  }
}

export async function renewSubscription(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    const id = String(req.params.id);
    const existing = await prisma.subscription.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      throw new AppError('Subscription not found', 404, 'NOT_FOUND');
    }

    const anchorDay = toUtcDateOnly(existing.startDate).getUTCDate();
    const nextDate = advanceBillingDate(existing.nextBillingDate, existing.billingCycle, anchorDay);

    const updated = await prisma.subscription.update({
      where: { id: existing.id },
      data: {
        nextBillingDate: nextDate,
        status: 'ACTIVE',
      },
    });

    await prisma.activity.create({
      data: {
        userId: user.id,
        subscriptionId: updated.id,
        action: 'RENEWED',
        description: `Renewed ${updated.name} — next billing date set to ${nextDate.toISOString().slice(0, 10)}`,
      },
    });

    await syncRenewalNotifications(user.id);

    res.status(200).json({
      subscription: serializeSubscription(updated, user.defaultCurrency),
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteSubscription(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    const id = String(req.params.id);
    const existing = await prisma.subscription.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      throw new AppError('Subscription not found', 404, 'NOT_FOUND');
    }

    await prisma.activity.create({
      data: {
        userId: user.id,
        subscriptionId: null,
        action: 'DELETED',
        description: `Deleted ${existing.name} (${existing.provider})`,
      },
    });

    await prisma.subscription.delete({ where: { id: existing.id } });

    res.status(200).json({ message: 'Subscription deleted' });
  } catch (err) {
    next(err);
  }
}
