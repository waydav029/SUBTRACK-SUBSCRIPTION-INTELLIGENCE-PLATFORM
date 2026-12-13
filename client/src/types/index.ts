export type BillingCycle = 'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'HALF_YEARLY' | 'YEARLY';
export type SubscriptionStatus = 'ACTIVE' | 'PAUSED' | 'CANCELLED';
export type UsageFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'RARELY' | 'NEVER';
export type Category =
  | 'Entertainment'
  | 'Software'
  | 'Productivity'
  | 'Cloud Storage'
  | 'Music'
  | 'Education'
  | 'Other';

export interface User {
  id: string;
  name: string;
  email: string;
  workspaceName: string;
  defaultCurrency: string;
  dateFormat: string;
  themePreference: string;
  createdAt?: string;
}

export interface Activity {
  id: string;
  userId: string;
  subscriptionId: string | null;
  action: string;
  description: string;
  createdAt: string;
}

export interface Subscription {
  id: string;
  userId: string;
  name: string;
  provider: string;
  category: Category;
  amount: number;
  currency: string;
  billingCycle: BillingCycle;
  startDate: string;
  nextBillingDate: string;
  paymentMethod: string | null;
  website: string | null;
  notes: string | null;
  status: SubscriptionStatus;
  usageFrequency: UsageFrequency;
  isSample: boolean;
  createdAt: string;
  updatedAt: string;
  monthlyEquivalent: number;
  annualEquivalent: number;
  normalizedMonthly: number;
  normalizedAnnual: number;
  displayCurrency: string;
  activities?: Activity[];
}

export interface CurrencyBreakdown {
  currency: string;
  monthlyTotal: number;
  annualTotal: number;
  count: number;
}

export interface DashboardSummary {
  currency: string;
  monthlySpending: number;
  previousMonthSpending: number;
  monthlyChangePct: number;
  annualProjection: number;
  activeCount: number;
  pausedCount: number;
  cancelledCount: number;
  upcomingRenewalsCount: number;
  currencyBreakdown: CurrencyBreakdown[];
  exchangeRateSource: string;
  recentActivity: Activity[];
}

export interface SpendingSeriesPoint {
  month: string;
  label: string;
  monthlySpend: number;
  yearlyProjected: number;
  activeCount: number;
}

export interface CategoryBreakdownItem {
  category: string;
  monthlyAmount: number;
  annualAmount: number;
  percentage: number;
  count: number;
}

export interface UpcomingRenewal {
  id: string;
  name: string;
  provider: string;
  category: string;
  amount: number;
  currency: string;
  billingCycle: BillingCycle;
  nextBillingDate: string;
  daysUntil: number;
  isOverdue: boolean;
}

export interface AnalyticsOverview {
  currency: string;
  totalMonthly: number;
  totalYearly: number;
  averageCost: number;
  activeCount: number;
  highestCost: {
    id: string;
    name: string;
    provider: string;
    category: string;
    amount: number;
    currency: string;
    billingCycle: BillingCycle;
    normalizedMonthly: number;
    normalizedAnnual: number;
  } | null;
  lowestCost: {
    id: string;
    name: string;
    provider: string;
    category: string;
    amount: number;
    currency: string;
    billingCycle: BillingCycle;
    normalizedMonthly: number;
    normalizedAnnual: number;
  } | null;
  currencyBreakdown: CurrencyBreakdown[];
  exchangeRateSource: string;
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

export interface PotentialSavings {
  monthlySavings: number;
  annualSavings: number;
  disclaimer: string;
  subscriptions: Array<{
    id: string;
    name: string;
    provider: string;
    category: string;
    usageFrequency: UsageFrequency;
    monthlyEquivalent: number;
    annualEquivalent: number;
    originalAmount: number;
    originalCurrency: string;
    billingCycle: BillingCycle;
  }>;
}

export interface AnalyticsInsightsResponse {
  currency: string;
  insights: SmartInsight[];
  duplicates: DuplicateWarning[];
  overlaps: OverlapInsight[];
  potentialSavings: PotentialSavings;
  exchangeRateSource: string;
}

export interface CalendarEvent {
  id: string;
  subscriptionId: string;
  name: string;
  provider: string;
  category: string;
  amount: number;
  currency: string;
  billingCycle: BillingCycle;
  date: string;
  daysUntil: number;
  isOverdue: boolean;
  status: SubscriptionStatus;
}

export interface NotificationItem {
  id: string;
  userId: string;
  subscriptionId: string | null;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}
