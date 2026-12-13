import { useCallback, useEffect, useState } from 'react';
import { format } from 'date-fns';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CreditCard,
  Plus,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MonochromeDonutChart } from '@/components/MonochromeDonutChart';
import { ServiceAvatar } from '@/components/ServiceAvatar';
import { SubscriptionModal } from '@/components/SubscriptionModal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { dashboardApi, getErrorMessage } from '@/services/api';
import type {
  CategoryBreakdownItem,
  DashboardSummary,
  SpendingSeriesPoint,
  UpcomingRenewal,
} from '@/types';
import { cn } from '@/utils/cn';
import {
  BILLING_CYCLE_LABELS,
  formatMoney,
  formatRenewalDelta,
  formatUtcDate,
  getGreeting,
} from '@/utils/format';

export function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [series, setSeries] = useState<SpendingSeriesPoint[]>([]);
  const [categories, setCategories] = useState<CategoryBreakdownItem[]>([]);
  const [upcoming, setUpcoming] = useState<UpcomingRenewal[]>([]);
  const [chartView, setChartView] = useState<'monthly' | 'yearly'>('monthly');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [summaryData, spendingData, upcomingData] = await Promise.all([
        dashboardApi.summary(),
        dashboardApi.spending(),
        dashboardApi.upcoming(),
      ]);
      setSummary(summaryData);
      setSeries(spendingData.series);
      setCategories(spendingData.categories);
      setUpcoming(upcomingData);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard overview'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const currency = summary?.currency || user?.defaultCurrency || 'INR';
  const datePattern = user?.dateFormat || 'dd MMM yyyy';
  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <div className="space-y-6">
      {/* A. Welcome Section */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#737373] dark:text-[#A3A3A3]">
            {format(new Date(), 'EEEE, dd MMMM yyyy')}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#171717] dark:text-white">
            {getGreeting()}, {firstName}
          </h1>
          <p className="mt-1 text-[13px] text-[#737373] dark:text-[#A3A3A3]">
            Here&apos;s an overview of your recurring expenses.
          </p>
        </div>

        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Add subscription
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Multi-currency transparency banner if multiple currencies active */}
      {summary && summary.currencyBreakdown.length > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAEAEA] bg-[#F8F8F8] px-4 py-2.5 text-xs text-[#737373] dark:border-[#262629] dark:bg-[#141416] dark:text-[#A3A3A3]">
          <span>
            Totals normalized to <strong className="text-[#171717] dark:text-white">{currency}</strong>{' '}
            using reference rates. Native monthly breakdown:{' '}
            {summary.currencyBreakdown
              .map((c) => `${formatMoney(c.monthlyTotal, c.currency)} (${c.count})`)
              .join(' + ')}
          </span>
          <Link to="/settings" className="font-medium text-[#171717] hover:underline dark:text-white">
            Currency settings
          </Link>
        </div>
      )}

      {/* B. Summary Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-[#737373] dark:text-[#A3A3A3]">
              Monthly Spending
            </CardTitle>
            <Wallet className="h-4 w-4 text-[#A3A3A3]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tracking-tight tabular-nums text-[#171717] dark:text-white">
              {loading ? '—' : formatMoney(summary?.monthlySpending || 0, currency)}
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs">
              {summary && summary.monthlyChangePct !== 0 ? (
                <span
                  className={cn(
                    'inline-flex items-center gap-0.5 font-medium',
                    summary.monthlyChangePct > 0 ? 'text-amber-700' : 'text-emerald-700'
                  )}
                >
                  {summary.monthlyChangePct > 0 ? (
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  ) : (
                    <ArrowDownRight className="h-3.5 w-3.5" />
                  )}
                  {Math.abs(summary.monthlyChangePct)}%
                </span>
              ) : (
                <span className="font-medium text-[#737373]">0%</span>
              )}
              <span className="text-[#737373] dark:text-[#A3A3A3]">vs previous month</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-[#737373] dark:text-[#A3A3A3]">
              Annual Projection
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-[#A3A3A3]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tracking-tight tabular-nums text-[#171717] dark:text-white">
              {loading ? '—' : formatMoney(summary?.annualProjection || 0, currency)}
            </div>
            <p className="mt-1.5 text-xs text-[#737373] dark:text-[#A3A3A3]">
              Estimated 12-month active commitment
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-[#737373] dark:text-[#A3A3A3]">
              Active Subscriptions
            </CardTitle>
            <CreditCard className="h-4 w-4 text-[#A3A3A3]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tracking-tight tabular-nums text-[#171717] dark:text-white">
              {loading ? '—' : summary?.activeCount || 0}
            </div>
            <p className="mt-1.5 text-xs text-[#737373] dark:text-[#A3A3A3]">
              {summary ? `${summary.pausedCount} paused · ${summary.cancelledCount} cancelled` : 'Active plans'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-[#737373] dark:text-[#A3A3A3]">
              Upcoming Renewals
            </CardTitle>
            <CalendarClock className="h-4 w-4 text-[#A3A3A3]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tracking-tight tabular-nums text-[#171717] dark:text-white">
              {loading ? '—' : summary?.upcomingRenewalsCount || 0}
            </div>
            <p className="mt-1.5 text-xs text-[#737373] dark:text-[#A3A3A3]">
              Scheduled within the next 7 days
            </p>
          </CardContent>
        </Card>
      </div>

      {/* C. Spending Overview & D. Upcoming Renewals */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle>Spending Overview</CardTitle>
              <CardDescription>Last 6 months of normalized recurring spend</CardDescription>
            </div>
            <div className="inline-flex rounded-lg border border-[#EAEAEA] bg-[#F8F8F8] p-0.5 dark:border-[#262629] dark:bg-[#1B1B1E]">
              <button
                type="button"
                onClick={() => setChartView('monthly')}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                  chartView === 'monthly'
                    ? 'bg-white text-[#171717] shadow-none dark:bg-[#141416] dark:text-white'
                    : 'text-[#737373] hover:text-[#171717] dark:text-[#A3A3A3]'
                )}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setChartView('yearly')}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                  chartView === 'yearly'
                    ? 'bg-white text-[#171717] shadow-none dark:bg-[#141416] dark:text-white'
                    : 'text-[#737373] hover:text-[#171717] dark:text-[#A3A3A3]'
                )}
              >
                Yearly
              </button>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex h-64 items-center justify-center text-xs text-[#737373]">
                Calculating spending history...
              </div>
            ) : series.every((p) => p.monthlySpend === 0) ? (
              <div className="flex h-64 items-center justify-center text-xs text-[#A3A3A3]">
                Add active subscriptions to visualize your spending trend.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={series} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EAEAEA" />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: '#737373', fontSize: 11 }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: '#737373', fontSize: 11 }}
                      tickFormatter={(v) =>
                        v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)
                      }
                    />
                    <Tooltip
                      cursor={{ fill: '#F8F8F8' }}
                      formatter={(value: number) => [
                        formatMoney(value, currency),
                        chartView === 'monthly' ? 'Monthly Spend' : 'Annualized Run-Rate',
                      ]}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#EAEAEA',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#171717',
                        boxShadow: 'none',
                      }}
                    />
                    <Bar
                      dataKey={chartView === 'monthly' ? 'monthlySpend' : 'yearlyProjected'}
                      fill="#171717"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={40}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Upcoming Renewals</CardTitle>
              <CardDescription>Next 5 scheduled subscription charges</CardDescription>
            </div>
            <Link
              to="/subscriptions"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#737373] hover:text-[#171717] dark:text-[#A3A3A3] dark:hover:text-white"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="py-12 text-center text-xs text-[#737373]">Loading renewals...</div>
            ) : upcoming.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#A3A3A3]">
                No upcoming active renewals found.
              </div>
            ) : (
              <div className="divide-y divide-[#EAEAEA] dark:divide-[#262629]">
                {upcoming.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <ServiceAvatar name={item.name} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-[#171717] dark:text-white">
                          {item.name}
                        </p>
                        <div className="flex items-center gap-2 text-[11px] text-[#737373]">
                          <span>{formatUtcDate(item.nextBillingDate, datePattern)}</span>
                          <span>·</span>
                          <span
                            className={cn(
                              item.isOverdue
                                ? 'font-medium text-red-600'
                                : item.daysUntil <= 1
                                  ? 'font-medium text-amber-700'
                                  : ''
                            )}
                          >
                            {formatRenewalDelta(item.daysUntil)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <p className="text-[13px] font-medium text-[#171717] dark:text-white">
                        {formatMoney(item.amount, item.currency)}
                      </p>
                      <p className="text-[11px] text-[#A3A3A3]">
                        {BILLING_CYCLE_LABELS[item.billingCycle]}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* E. Subscription Breakdown & F. Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Subscription Breakdown</CardTitle>
            <CardDescription>Monthly spend distribution across categories</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex h-48 items-center justify-center text-xs text-[#737373]">
                Loading category breakdown...
              </div>
            ) : (
              <MonochromeDonutChart categories={categories} currency={currency} />
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest changes across your subscriptions</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="py-10 text-center text-xs text-[#737373]">Loading activity...</div>
            ) : !summary || summary.recentActivity.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#A3A3A3]">
                No subscription activity recorded yet.
              </div>
            ) : (
              <div className="space-y-3">
                {summary.recentActivity.map((act) => (
                  <div
                    key={act.id}
                    className="flex items-start justify-between gap-3 border-b border-[#EAEAEA] pb-2.5 last:border-0 last:pb-0 dark:border-[#262629]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge variant="subtle" className="text-[10px] uppercase">
                          {act.action}
                        </Badge>
                        <span className="text-[11px] text-[#A3A3A3]">
                          {formatUtcDate(act.createdAt, datePattern)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#171717] dark:text-[#E5E5E5]">
                        {act.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <SubscriptionModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onSaved={loadDashboard}
      />
    </div>
  );
}
