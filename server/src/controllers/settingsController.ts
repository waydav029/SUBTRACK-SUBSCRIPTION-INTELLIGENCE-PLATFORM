import bcrypt from 'bcryptjs';
import { NextFunction, Response } from 'express';
import { prisma } from '../config/prisma.js';
import { AuthRequest } from '../middleware/auth.js';
import {
  computeCategoryBreakdown,
  computePotentialSavings,
} from '../services/analyticsService.js';
import { AppError } from '../utils/errors.js';
import {
  EXCHANGE_RATES_PER_USD,
  EXCHANGE_RATE_SOURCE,
  convertCurrency,
  roundMoney,
  toAnnualEquivalent,
  toMonthlyEquivalent,
} from '../utils/finance.js';
import { updateSettingsSchema } from '../utils/validation.js';

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function getSettings(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    res.status(200).json({
      settings: user,
      exchangeRateSource: EXCHANGE_RATE_SOURCE,
      exchangeRates: EXCHANGE_RATES_PER_USD,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSettings(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    const data = updateSettingsSchema.parse(req.body);

    const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
    if (!dbUser) {
      throw new AppError('User not found', 404, 'NOT_FOUND');
    }

    let passwordHashUpdate: string | undefined;
    if (data.newPassword) {
      if (!data.currentPassword) {
        throw new AppError(
          'Current password is required to set a new password',
          400,
          'PASSWORD_REQUIRED'
        );
      }
      const matches = await bcrypt.compare(data.currentPassword, dbUser.passwordHash);
      if (!matches) {
        throw new AppError('Current password is incorrect', 400, 'INVALID_PASSWORD');
      }
      passwordHashUpdate = await bcrypt.hash(data.newPassword, 12);
    }

    if (data.email && data.email !== dbUser.email) {
      const emailTaken = await prisma.user.findUnique({ where: { email: data.email } });
      if (emailTaken) {
        throw new AppError('Email address is already in use', 409, 'EMAIL_EXISTS');
      }
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(data.workspaceName !== undefined ? { workspaceName: data.workspaceName } : {}),
        ...(data.defaultCurrency !== undefined ? { defaultCurrency: data.defaultCurrency } : {}),
        ...(data.dateFormat !== undefined ? { dateFormat: data.dateFormat } : {}),
        ...(data.themePreference !== undefined ? { themePreference: data.themePreference } : {}),
        ...(passwordHashUpdate ? { passwordHash: passwordHashUpdate } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        workspaceName: true,
        defaultCurrency: true,
        dateFormat: true,
        themePreference: true,
        createdAt: true,
      },
    });

    res.status(200).json({ settings: updated });
  } catch (err) {
    next(err);
  }
}

export async function exportSubscriptionsCsv(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    const subscriptions = await prisma.subscription.findMany({
      where: { userId: user.id },
      orderBy: { name: 'asc' },
    });

    const headers = [
      'Name',
      'Provider',
      'Category',
      'Amount',
      'Currency',
      'Billing Cycle',
      `Monthly Equivalent (${user.defaultCurrency})`,
      `Annual Equivalent (${user.defaultCurrency})`,
      'Status',
      'Usage Frequency',
      'Start Date',
      'Next Billing Date',
      'Payment Method',
      'Website',
      'Notes',
    ];

    const rows = subscriptions.map((sub) => {
      const monthly = roundMoney(
        convertCurrency(
          toMonthlyEquivalent(sub.amount.toString(), sub.billingCycle),
          sub.currency,
          user.defaultCurrency
        )
      );
      const annual = roundMoney(
        convertCurrency(
          toAnnualEquivalent(sub.amount.toString(), sub.billingCycle),
          sub.currency,
          user.defaultCurrency
        )
      );

      return [
        sub.name,
        sub.provider,
        sub.category,
        Number(sub.amount).toFixed(2),
        sub.currency,
        sub.billingCycle,
        monthly.toFixed(2),
        annual.toFixed(2),
        sub.status,
        sub.usageFrequency,
        sub.startDate.toISOString().slice(0, 10),
        sub.nextBillingDate.toISOString().slice(0, 10),
        sub.paymentMethod || '',
        sub.website || '',
        sub.notes || '',
      ]
        .map(escapeCsvCell)
        .join(',');
    });

    const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="subtrack-subscriptions.csv"');
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
}

export async function exportSpendingReport(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    const subscriptions = await prisma.subscription.findMany({
      where: { userId: user.id },
      orderBy: { category: 'asc' },
    });

    const categories = computeCategoryBreakdown(subscriptions, user.defaultCurrency);
    const savings = computePotentialSavings(subscriptions, user.defaultCurrency);

    const lines: string[] = [
      `SubTrack Spending Report - ${user.workspaceName}`,
      `Generated For,${escapeCsvCell(user.name)} (${escapeCsvCell(user.email)})`,
      `Generated At,${new Date().toISOString()}`,
      `Display Currency,${user.defaultCurrency}`,
      `Exchange Rate Source,${escapeCsvCell(EXCHANGE_RATE_SOURCE)}`,
      '',
      'CATEGORY BREAKDOWN',
      `Category,Active Subscriptions,Monthly (${user.defaultCurrency}),Annual (${user.defaultCurrency}),Share (%)`,
      ...categories.map((c) =>
        [
          escapeCsvCell(c.category),
          c.count,
          c.monthlyAmount.toFixed(2),
          c.annualAmount.toFixed(2),
          `${c.percentage}%`,
        ].join(',')
      ),
      '',
      'POTENTIAL SAVINGS ESTIMATE (RARELY / NEVER USED)',
      `Estimated Monthly Savings (${user.defaultCurrency}),${savings.monthlySavings.toFixed(2)}`,
      `Estimated Annual Savings (${user.defaultCurrency}),${savings.annualSavings.toFixed(2)}`,
      `Disclaimer,${escapeCsvCell(savings.disclaimer)}`,
    ];

    const csv = lines.join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="subtrack-spending-report.csv"');
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
}

export async function deleteAccount(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    await prisma.user.delete({ where: { id: user.id } });
    res.status(200).json({ message: 'Account and all associated data deleted permanently.' });
  } catch (err) {
    next(err);
  }
}
