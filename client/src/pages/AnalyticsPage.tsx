import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Layers,
  Lightbulb,
  PiggyBank,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MonochromeDonutChart } from '@/components/MonochromeDonutChart';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { analyticsApi, getErrorMessage } from '@/services/api';
import type {
  AnalyticsInsightsResponse,
  AnalyticsOverview,
  CategoryBreakdownItem,
  SpendingSeriesPoint,
} from '@/types';
import { cn } from '@/utils/cn';
import { BILLING_CYCLE_LABELS, USAGE_LABELS, formatMoney } from '@/utils/format';

export function AnalyticsPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [categories, setCategories] = useState<CategoryBreakdownItem[]>([]);
  const [trends, setTrends] = useState<SpendingSeriesPoint[]>([]);
  const [insightsData, setInsightsData] = useState<AnalyticsInsightsResponse | null>(null);
  const [timeframe, setTimeframe] = useState<3 | 6 | 12>(6);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async (months: 3 | 6 | 12) => {
    setLoading(true);
    setError(null);
    try {
      const [ov, cat, tr, ins] = await Promise.all([
        analyticsApi.overview(),
        analyticsApi.categories(),
        analyticsApi.trends(months),
        analyticsApi.insights(),
      ]);
      setOverview(ov);
      setCategories(cat.categories);
      setTrends(tr.trends);
      setInsightsData(ins);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load analytics'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics(timeframe);
  }, [loadAnalytics, timeframe]);

  const currency = overview?.currency || user?.defaultCurrency || 'INR';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#171717] dark:text-white">
            Spending Intelligence & Analytics
          </h1>
          <p className="mt-0.5 text-xs text-[#737373] dark:text-[#A3A3A3]">
            Deep financial breakdown, category concentration, overlap detection, and savings
            opportunities.
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* A. Spending Analytics KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-[#737373]">Monthly Spend</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-semibold tabular-nums text-[#171717] dark:text-white">
              {loading ? '—' : formatMoney(overview?.totalMonthly || 0, currency)}
            </p>
            <p className="mt-1 text-[11px] text-[#737373]">Normalized active total</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-[#737373]">Yearly Spend</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-semibold tabular-nums text-[#171717] dark:text-white">
              {loading ? '—' : formatMoney(overview?.totalYearly || 0, currency)}
            </p>
            <p className="mt-1 text-[11px] text-[#737373]">Projected 12-month total</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-[#737373]">Average Cost</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-semibold tabular-nums text-[#171717] dark:text-white">
              {loading ? '—' : formatMoney(overview?.averageCost || 0, currency)}
            </p>
            <p className="mt-1 text-[11px] text-[#737373]">Per active subscription / mo</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardTitle className="text-xs font-medium text-[#737373]">Highest Cost</CardTitle>
            <ArrowUp className="h-3.5 w-3.5 text-[#A3A3A3]" />
          </CardHeader>
          <CardContent>
            <p className="text-xl font-semibold tabular-nums text-[#171717] dark:text-white">
              {loading || !overview?.highestCost
                ? '—'
                : formatMoney(overview.highestCost.normalizedMonthly, currency)}
            </p>
            <p className="mt-1 truncate text-[11px] text-[#737373]">
              {overview?.highestCost ? `${overview.highestCost.name} / mo` : 'No active plans'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardTitle className="text-xs font-medium text-[#737373]">Lowest Cost</CardTitle>
            <ArrowDown className="h-3.5 w-3.5 text-[#A3A3A3]" />
          </CardHeader>
          <CardContent>
            <p className="text-xl font-semibold tabular-nums text-[#171717] dark:text-white">
              {loading || !overview?.lowestCost
                ? '—'
                : formatMoney(overview.lowestCost.normalizedMonthly, currency)}
            </p>
            <p className="mt-1 truncate text-[11px] text-[#737373]">
              {overview?.lowestCost ? `${overview.lowestCost.name} / mo` : 'No active plans'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* C. Spending Trends & B. Category Analysis */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle>Historical Spending Trends</CardTitle>
              <CardDescription>Normalized monthly recurring commitment over time</CardDescription>
            </div>
            <div className="inline-flex rounded-lg border border-[#EAEAEA] bg-[#F8F8F8] p-0.5 dark:border-[#262629] dark:bg-[#1B1B1E]">
              {([3, 6, 12] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTimeframe(m)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                    timeframe === m
                      ? 'bg-white text-[#171717] dark:bg-[#141416] dark:text-white'
                      : 'text-[#737373] hover:text-[#171717] dark:text-[#A3A3A3]'
                  )}
                >
                  {`${m}M`}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex h-64 items-center justify-center text-xs text-[#737373]">
                Loading trend data...
              </div>
            ) : trends.every((t) => t.monthlySpend === 0) ? (
              <div className="flex h-64 items-center justify-center text-xs text-[#A3A3A3]">
                No spending history available for this period.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trends} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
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
                      formatter={(value: number) => [
                        formatMoney(value, currency),
                        'Monthly Spend',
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
                    <Line
                      type="monotone"
                      dataKey="monthlySpend"
                      stroke="#171717"
                      strokeWidth={2}
                      dot={{ r: 3, fill: '#171717', strokeWidth: 0 }}
                      activeDot={{ r: 5, fill: '#171717' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Category Analysis</CardTitle>
            <CardDescription>Share of active recurring expenditure by category</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex h-64 items-center justify-center text-xs text-[#737373]">
                Analyzing categories...
              </div>
            ) : (
              <MonochromeDonutChart categories={categories} currency={currency} />
            )}
          </CardContent>
        </Card>
      </div>

      {/* D. Subscription Insights & Overlap/Duplicate Intelligence */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-[#737373]" />
              <CardTitle>Subscription Insights</CardTitle>
            </div>
            <CardDescription>
              Rule-based observations generated from your active subscriptions
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <p className="text-xs text-[#737373]">Generating insights...</p>
            ) : !insightsData || insightsData.insights.length === 0 ? (
              <p className="text-xs text-[#A3A3A3]">
                Add more subscriptions to surface spending and renewal patterns.
              </p>
            ) : (
              insightsData.insights.map((ins) => (
                <div
                  key={ins.id}
                  className="rounded-lg border border-[#EAEAEA] bg-[#FAFAFA] p-3.5 dark:border-[#262629] dark:bg-[#18181B]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[13px] font-medium text-[#171717] dark:text-white">
                      {ins.title}
                    </p>
                    <Badge
                      variant={ins.kind === 'warning' ? 'warning' : 'subtle'}
                      className="uppercase"
                    >
                      {ins.kind}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#737373] dark:text-[#A3A3A3]">
                    {ins.description}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#737373]" />
              <CardTitle>Overlap & Duplicate Detection</CardTitle>
            </div>
            <CardDescription>
              Multiple plans in the same category or matching providers for manual review
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <p className="text-xs text-[#737373]">Scanning for overlaps...</p>
            ) : (
              <>
                {insightsData?.duplicates.map((dup, i) => (
                  <div
                    key={`dup-${i}`}
                    className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-900/60 dark:bg-amber-950/30"
                  >
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      <p className="text-xs font-semibold text-[#171717] dark:text-white">
                        {dup.reason}
                      </p>
                    </div>
                    <p className="mt-1 text-xs text-[#737373] dark:text-[#D4D4D8]">
                      Matching plans: {dup.subscriptions.map((s) => s.name).join(', ')}
                    </p>
                  </div>
                ))}

                {insightsData?.overlaps.map((ov) => (
                  <div
                    key={ov.category}
                    className="rounded-lg border border-[#EAEAEA] bg-[#FAFAFA] p-3.5 dark:border-[#262629] dark:bg-[#18181B]"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-[13px] font-medium text-[#171717] dark:text-white">
                        {ov.category}
                      </p>
                      <Badge variant="default">{ov.count} active</Badge>
                    </div>
                    <p className="mt-1 text-xs text-[#737373] dark:text-[#A3A3A3]">{ov.message}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {ov.subscriptions.map((sub) => (
                        <span
                          key={sub.id}
                          className="rounded-md border border-[#EAEAEA] bg-white px-2 py-0.5 text-[11px] text-[#171717] dark:border-[#262629] dark:bg-[#141416] dark:text-[#E5E5E5]"
                        >
                          {sub.name} ({formatMoney(sub.monthlyEquivalent, currency)}/mo)
                        </span>
                      ))}
                    </div>
                  </div>
                ))}

                {(!insightsData?.duplicates.length && !insightsData?.overlaps.length) && (
                  <p className="text-xs text-[#A3A3A3]">
                    No category overlaps or potential duplicates detected.
                  </p>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* E. Potential Savings */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <PiggyBank className="h-4 w-4 text-[#737373]" />
              <CardTitle>Potential Savings Estimate</CardTitle>
            </div>
            <CardDescription>
              Calculated from active subscriptions marked as Rarely or Never used
            </CardDescription>
          </div>
          <Link
            to="/subscriptions"
            className="text-xs font-medium text-[#171717] hover:underline dark:text-white"
          >
            Review subscriptions →
          </Link>
        </CardHeader>
        <CardContent>
          {loading || !insightsData ? (
            <p className="text-xs text-[#737373]">Estimating savings...</p>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#EAEAEA] bg-[#F8F8F8] p-4 dark:border-[#262629] dark:bg-[#1B1B1E]">
                  <p className="text-xs text-[#737373]">Estimated Monthly Savings</p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums text-[#171717] dark:text-white">
                    {formatMoney(insightsData.potentialSavings.monthlySavings, currency)}
                  </p>
                </div>
                <div className="rounded-xl border border-[#EAEAEA] bg-[#F8F8F8] p-4 dark:border-[#262629] dark:bg-[#1B1B1E]">
                  <p className="text-xs text-[#737373]">Estimated Annual Savings</p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums text-[#171717] dark:text-white">
                    {formatMoney(insightsData.potentialSavings.annualSavings, currency)}
                  </p>
                </div>
              </div>

              {insightsData.potentialSavings.subscriptions.length === 0 ? (
                <p className="text-xs text-[#737373]">
                  None of your active subscriptions are marked as Rarely or Never used.
                </p>
              ) : (
                <div className="divide-y divide-[#EAEAEA] rounded-xl border border-[#EAEAEA] dark:divide-[#262629] dark:border-[#262629]">
                  {insightsData.potentialSavings.subscriptions.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-medium text-[#171717] dark:text-white">
                            {item.name}
                          </span>
                          <Badge variant="warning">{USAGE_LABELS[item.usageFrequency]}</Badge>
                        </div>
                        <p className="text-xs text-[#737373]">
                          {item.provider} · {item.category} ·{' '}
                          {formatMoney(item.originalAmount, item.originalCurrency)} /{' '}
                          {BILLING_CYCLE_LABELS[item.billingCycle].toLowerCase()}
                        </p>
                      </div>
                      <div className="text-left sm:text-right tabular-nums">
                        <p className="text-[13px] font-medium text-[#171717] dark:text-white">
                          {formatMoney(item.monthlyEquivalent, currency)} / mo
                        </p>
                        <p className="text-[11px] text-[#737373]">
                          {formatMoney(item.annualEquivalent, currency)} / yr
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-start gap-2 rounded-lg border border-[#EAEAEA] bg-[#FAFAFA] p-3 text-[11px] text-[#737373] dark:border-[#262629] dark:bg-[#18181B] dark:text-[#A3A3A3]">
                <TrendingUp className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{insightsData.potentialSavings.disclaimer}</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
