import { prisma } from '../config/prisma.js';
import { diffDaysUtc, toUtcDateOnly } from '../utils/finance.js';

export async function syncRenewalNotifications(userId: string): Promise<void> {
  const today = toUtcDateOnly(new Date());
  const subscriptions = await prisma.subscription.findMany({
    where: {
      userId,
      status: 'ACTIVE',
    },
  });

  const activeKeys: string[] = [];

  for (const sub of subscriptions) {
    const daysUntil = diffDaysUtc(today, sub.nextBillingDate);
    const dateKey = toUtcDateOnly(sub.nextBillingDate).toISOString().slice(0, 10);

    let type: string | null = null;
    let title = '';
    let message = '';

    if (daysUntil < 0) {
      type = 'OVERDUE';
      const overdueDays = Math.abs(daysUntil);
      title = `Overdue renewal: ${sub.name}`;
      message = `${sub.name} (${sub.currency} ${Number(sub.amount).toFixed(2)}) was due ${overdueDays} day${overdueDays === 1 ? '' : 's'} ago.`;
    } else if (daysUntil === 0) {
      type = 'DUE_TOMORROW';
      title = `Renewing today: ${sub.name}`;
      message = `${sub.name} (${sub.currency} ${Number(sub.amount).toFixed(2)}) renews today.`;
    } else if (daysUntil === 1) {
      type = 'DUE_TOMORROW';
      title = `Renewing tomorrow: ${sub.name}`;
      message = `${sub.name} (${sub.currency} ${Number(sub.amount).toFixed(2)}) is scheduled to renew tomorrow.`;
    } else if (daysUntil <= 7) {
      type = 'UPCOMING_7D';
      title = `Upcoming renewal: ${sub.name}`;
      message = `${sub.name} (${sub.currency} ${Number(sub.amount).toFixed(2)}) renews in ${daysUntil} days.`;
    }

    if (type) {
      const dedupeKey = `${type}:${sub.id}:${dateKey}`;
      activeKeys.push(dedupeKey);

      await prisma.notification.upsert({
        where: {
          userId_dedupeKey: {
            userId,
            dedupeKey,
          },
        },
        update: {
          title,
          message,
          type,
        },
        create: {
          userId,
          subscriptionId: sub.id,
          title,
          message,
          type,
          dedupeKey,
        },
      });
    }
  }
}
