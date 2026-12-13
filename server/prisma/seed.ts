import { Prisma, PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function daysFromToday(offsetDays: number): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offsetDays));
}

function monthsAgo(offsetMonths: number, day = 10): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offsetMonths, day));
}

async function seed() {
  const demoEmail = 'demo@subtrack.app';
  const existing = await prisma.user.findUnique({ where: { email: demoEmail } });

  if (existing) {
    console.log('Demo user already exists. Refreshing demo sample subscriptions...');
    await prisma.notification.deleteMany({ where: { userId: existing.id } });
    await prisma.activity.deleteMany({ where: { userId: existing.id } });
    await prisma.subscription.deleteMany({ where: { userId: existing.id, isSample: true } });
  }

  const passwordHash = await bcrypt.hash('Demo@1234', 12);
  const demoUser =
    existing ||
    (await prisma.user.create({
      data: {
        name: 'Aarav Mehta',
        email: demoEmail,
        passwordHash,
        workspaceName: 'Aarav Personal',
        defaultCurrency: 'INR',
        dateFormat: 'dd MMM yyyy',
        themePreference: 'light',
      },
    }));

  const sampleSubscriptions = [
    {
      name: 'Netflix Standard',
      provider: 'Netflix',
      category: 'Entertainment',
      amount: new Prisma.Decimal('649.00'),
      currency: 'INR',
      billingCycle: 'MONTHLY',
      startDate: monthsAgo(8, 14),
      nextBillingDate: daysFromToday(1), // Renews tomorrow!
      paymentMethod: 'HDFC Visa •••• 4821',
      website: 'https://www.netflix.com',
      notes: 'Demo sample: 1080p streaming plan shared on living room TV.',
      status: 'ACTIVE',
      usageFrequency: 'WEEKLY',
    },
    {
      name: 'Spotify Duo',
      provider: 'Spotify',
      category: 'Music',
      amount: new Prisma.Decimal('149.00'),
      currency: 'INR',
      billingCycle: 'MONTHLY',
      startDate: monthsAgo(10, 5),
      nextBillingDate: daysFromToday(4),
      paymentMethod: 'UPI AutoPay',
      website: 'https://www.spotify.com',
      notes: 'Demo sample: Daily commute music and podcasts.',
      status: 'ACTIVE',
      usageFrequency: 'DAILY',
    },
    {
      name: 'YouTube Premium',
      provider: 'Google',
      category: 'Entertainment',
      amount: new Prisma.Decimal('149.00'),
      currency: 'INR',
      billingCycle: 'MONTHLY',
      startDate: monthsAgo(7, 19),
      nextBillingDate: daysFromToday(6),
      paymentMethod: 'HDFC Visa •••• 4821',
      website: 'https://www.youtube.com/premium',
      notes: 'Demo sample: Ad-free video and background play.',
      status: 'ACTIVE',
      usageFrequency: 'DAILY',
    },
    {
      name: 'Microsoft 365 Personal',
      provider: 'Microsoft',
      category: 'Productivity',
      amount: new Prisma.Decimal('4899.00'),
      currency: 'INR',
      billingCycle: 'YEARLY',
      startDate: monthsAgo(11, 2),
      nextBillingDate: daysFromToday(22),
      paymentMethod: 'ICICI Mastercard •••• 9104',
      website: 'https://www.microsoft.com/microsoft-365',
      notes: 'Demo sample: Annual Office suite + 1TB OneDrive.',
      status: 'ACTIVE',
      usageFrequency: 'WEEKLY',
    },
    {
      name: 'Google One 200GB',
      provider: 'Google',
      category: 'Cloud Storage',
      amount: new Prisma.Decimal('2100.00'),
      currency: 'INR',
      billingCycle: 'YEARLY',
      startDate: monthsAgo(9, 25),
      nextBillingDate: daysFromToday(15),
      paymentMethod: 'Google Play UPI',
      website: 'https://one.google.com',
      notes: 'Demo sample: Photo backups and Drive storage.',
      status: 'ACTIVE',
      usageFrequency: 'DAILY',
    },
    {
      name: 'GitHub Pro',
      provider: 'GitHub',
      category: 'Software',
      amount: new Prisma.Decimal('4.00'),
      currency: 'USD',
      billingCycle: 'MONTHLY',
      startDate: monthsAgo(6, 8),
      nextBillingDate: daysFromToday(11),
      paymentMethod: 'Wise Virtual Card',
      website: 'https://github.com',
      notes: 'Demo sample: Private repo insights and Codespaces allowance.',
      status: 'ACTIVE',
      usageFrequency: 'DAILY',
    },
    {
      name: 'Adobe Creative Cloud',
      provider: 'Adobe',
      category: 'Software',
      amount: new Prisma.Decimal('1675.00'),
      currency: 'INR',
      billingCycle: 'MONTHLY',
      startDate: monthsAgo(4, 3),
      nextBillingDate: daysFromToday(-2), // Overdue sample to demonstrate overdue alert!
      paymentMethod: 'HDFC Visa •••• 4821',
      website: 'https://www.adobe.com',
      notes: 'Demo sample: Photography + Illustrator bundle. Barely opened lately.',
      status: 'ACTIVE',
      usageFrequency: 'RARELY',
    },
    {
      name: 'Notion Plus',
      provider: 'Notion',
      category: 'Productivity',
      amount: new Prisma.Decimal('10.00'),
      currency: 'USD',
      billingCycle: 'MONTHLY',
      startDate: monthsAgo(5, 18),
      nextBillingDate: daysFromToday(19),
      paymentMethod: 'Wise Virtual Card',
      website: 'https://www.notion.so',
      notes: 'Demo sample: Personal knowledge base and project tracker.',
      status: 'ACTIVE',
      usageFrequency: 'DAILY',
    },
    {
      name: 'Amazon Prime',
      provider: 'Amazon',
      category: 'Entertainment',
      amount: new Prisma.Decimal('1499.00'),
      currency: 'INR',
      billingCycle: 'YEARLY',
      startDate: monthsAgo(3, 12),
      nextBillingDate: daysFromToday(42),
      paymentMethod: 'Amazon Pay ICICI',
      website: 'https://www.primevideo.com',
      notes: 'Demo sample: Prime delivery + Prime Video.',
      status: 'ACTIVE',
      usageFrequency: 'MONTHLY',
    },
    {
      name: 'ChatGPT Plus',
      provider: 'OpenAI',
      category: 'Productivity',
      amount: new Prisma.Decimal('20.00'),
      currency: 'USD',
      billingCycle: 'MONTHLY',
      startDate: monthsAgo(2, 20),
      nextBillingDate: daysFromToday(5),
      paymentMethod: 'Wise Virtual Card',
      website: 'https://chatgpt.com',
      notes: 'Demo sample: AI assistant for coding and writing.',
      status: 'ACTIVE',
      usageFrequency: 'DAILY',
    },
    {
      name: 'Coursera Plus',
      provider: 'Coursera',
      category: 'Education',
      amount: new Prisma.Decimal('4999.00'),
      currency: 'INR',
      billingCycle: 'QUARTERLY',
      startDate: monthsAgo(3, 1),
      nextBillingDate: daysFromToday(28),
      paymentMethod: 'ICICI Mastercard •••• 9104',
      website: 'https://www.coursera.org',
      notes: 'Demo sample: Quarterly learning pass — not used recently.',
      status: 'ACTIVE',
      usageFrequency: 'NEVER',
    },
    {
      name: 'Figma Professional',
      provider: 'Figma',
      category: 'Software',
      amount: new Prisma.Decimal('15.00'),
      currency: 'USD',
      billingCycle: 'MONTHLY',
      startDate: monthsAgo(5, 11),
      nextBillingDate: daysFromToday(17),
      paymentMethod: 'Wise Virtual Card',
      website: 'https://www.figma.com',
      notes: 'Demo sample: Paused while between UI design projects.',
      status: 'PAUSED',
      usageFrequency: 'RARELY',
    },
  ];

  const createdSubs = [];
  for (const sub of sampleSubscriptions) {
    const created = await prisma.subscription.create({
      data: {
        ...sub,
        userId: demoUser.id,
        isSample: true,
      },
    });
    createdSubs.push(created);
  }

  // Create realistic recent activities
  const activityRecords = [
    {
      subscriptionId: createdSubs[9].id,
      action: 'ADDED',
      description: 'Added ChatGPT Plus (USD 20.00 / monthly)',
    },
    {
      subscriptionId: createdSubs[11].id,
      action: 'PAUSED',
      description: 'Paused Figma Professional',
    },
    {
      subscriptionId: createdSubs[0].id,
      action: 'RENEWED',
      description: 'Renewed Netflix Standard for current billing period',
    },
    {
      subscriptionId: createdSubs[6].id,
      action: 'EDITED',
      description: 'Updated usage frequency on Adobe Creative Cloud to Rarely',
    },
  ];

  for (const act of activityRecords) {
    await prisma.activity.create({
      data: {
        userId: demoUser.id,
        subscriptionId: act.subscriptionId,
        action: act.action,
        description: act.description,
      },
    });
  }

  console.log(`Seeded ${createdSubs.length} demo subscriptions for ${demoEmail} (password: Demo@1234)`);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
