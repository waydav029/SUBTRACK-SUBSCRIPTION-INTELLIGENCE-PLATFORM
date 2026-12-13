import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  Eye,
  LayoutGrid,
  List,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { ServiceAvatar } from '@/components/ServiceAvatar';
import { SubscriptionDetailModal } from '@/components/SubscriptionDetailModal';
import { SubscriptionModal } from '@/components/SubscriptionModal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { analyticsApi, getErrorMessage, subscriptionsApi } from '@/services/api';
import type { DuplicateWarning, Subscription, UsageFrequency } from '@/types';
import { cn } from '@/utils/cn';
import {
  BILLING_CYCLE_LABELS,
  CATEGORIES,
  STATUS_LABELS,
  USAGE_LABELS,
  formatMoney,
  formatUtcDate,
} from '@/utils/format';

export function SubscriptionsPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [duplicates, setDuplicates] = useState<DuplicateWarning[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [sortBy, setSortBy] = useState<'nextBillingDate' | 'price' | 'name'>('nextBillingDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'cards' : 'table'
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const [confirmAction, setConfirmAction] = useState<{
    type: 'delete' | 'cancel';
    sub: Subscription;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [subsRes, insightsRes] = await Promise.all([
        subscriptionsApi.list({
          search: search.trim() || undefined,
          category,
          status,
          sortBy,
          sortOrder,
          limit: 100,
        }),
        analyticsApi.insights(),
      ]);
      setSubscriptions(subsRes.items);
      setDuplicates(insightsRes.duplicates);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load subscriptions'));
    } finally {
      setLoading(false);
    }
  }, [search, category, status, sortBy, sortOrder]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleStatusUpdate = async (
    sub: Subscription,
    nextStatus: 'ACTIVE' | 'PAUSED' | 'CANCELLED'
  ) => {
    try {
      await subscriptionsApi.update(sub.id, { status: nextStatus });
      toast({
        title: `Subscription ${nextStatus.toLowerCase()}`,
        description: `${sub.name} is now ${STATUS_LABELS[nextStatus].toLowerCase()}.`,
        variant: 'success',
      });
      loadData();
    } catch (err) {
      toast({ title: 'Action failed', description: getErrorMessage(err), variant: 'error' });
    }
  };

  const handleUsageUpdate = async (sub: Subscription, usageFrequency: UsageFrequency) => {
    try {
      await subscriptionsApi.update(sub.id, { usageFrequency });
      setSubscriptions((prev) =>
        prev.map((item) => (item.id === sub.id ? { ...item, usageFrequency } : item))
      );
      toast({
        title: 'Usage updated',
        description: `${sub.name} marked as "${USAGE_LABELS[usageFrequency]}".`,
      });
    } catch (err) {
      toast({ title: 'Update failed', description: getErrorMessage(err), variant: 'error' });
    }
  };

  const handleRenew = async (sub: Subscription) => {
    try {
      const updated = await subscriptionsApi.renew(sub.id);
      toast({
        title: 'Renewal recorded',
        description: `${updated.name} advanced to ${formatUtcDate(
          updated.nextBillingDate,
          user?.dateFormat || 'dd MMM yyyy'
        )}.`,
        variant: 'success',
      });
      loadData();
    } catch (err) {
      toast({ title: 'Renewal failed', description: getErrorMessage(err), variant: 'error' });
    }
  };

  const handleConfirmExecute = async () => {
    if (!confirmAction) return;
    setConfirmLoading(true);
    try {
      if (confirmAction.type === 'delete') {
        await subscriptionsApi.remove(confirmAction.sub.id);
        toast({
          title: 'Subscription deleted',
          description: `${confirmAction.sub.name} has been permanently removed.`,
          variant: 'success',
        });
      } else {
        await subscriptionsApi.update(confirmAction.sub.id, { status: 'CANCELLED' });
        toast({
          title: 'Subscription cancelled',
          description: `${confirmAction.sub.name} marked as cancelled and excluded from active totals.`,
          variant: 'success',
        });
      }
      setConfirmAction(null);
      loadData();
    } catch (err) {
      toast({ title: 'Operation failed', description: getErrorMessage(err), variant: 'error' });
    } finally {
      setConfirmLoading(false);
    }
  };

  const datePattern = user?.dateFormat || 'dd MMM yyyy';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#171717] dark:text-white">
            Subscriptions
          </h1>
          <p className="mt-0.5 text-xs text-[#737373] dark:text-[#A3A3A3]">
            Create, filter, and track usage across all your recurring expenses.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingSub(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add subscription
        </Button>
      </div>

      {/* Duplicate Detection Banner */}
      {duplicates.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/60 dark:bg-amber-950/30">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div className="space-y-1 text-xs">
              <p className="font-medium text-[#171717] dark:text-white">
                Potential duplicate subscriptions detected
              </p>
              {duplicates.map((dup, idx) => (
                <p key={idx} className="text-[#737373] dark:text-[#D4D4D8]">
                  {dup.reason}: {dup.subscriptions.map((s) => s.name).join(', ')}. Review whether both
                  plans are needed.
                </p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Toolbar: Search, Filters, Sorting, Layout Toggle */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#EAEAEA] bg-[#FAFAFA] p-3.5 dark:border-[#262629] dark:bg-[#141416]">
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#A3A3A3]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search service, provider, or notes..."
              className="pl-9"
              aria-label="Search subscriptions"
            />
          </div>

          <div className="md:col-span-2">
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="ALL">All categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PAUSED">Paused</option>
              <option value="CANCELLED">Cancelled</option>
            </Select>
          </div>

          <div className="flex items-center gap-2 md:col-span-3">
            <Select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'nextBillingDate' | 'price' | 'name')
              }
              aria-label="Sort subscriptions"
            >
              <option value="nextBillingDate">Sort: Renewal date</option>
              <option value="price">Sort: Normalized price</option>
              <option value="name">Sort: Alphabetical</option>
            </Select>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
              title={`Sort order: ${sortOrder === 'asc' ? 'Ascending' : 'Descending'}`}
              aria-label="Toggle sort order"
            >
              <ArrowUpDown className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex items-center justify-end gap-1 md:col-span-1">
            <Button
              type="button"
              variant={viewMode === 'table' ? 'default' : 'outline'}
              size="icon"
              onClick={() => setViewMode('table')}
              aria-label="Table layout"
              title="Table layout"
            >
              <List className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant={viewMode === 'cards' ? 'default' : 'outline'}
              size="icon"
              onClick={() => setViewMode('cards')}
              aria-label="Card layout"
              title="Card layout"
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="rounded-xl border border-[#EAEAEA] bg-white p-12 text-center text-xs text-[#737373] dark:border-[#262629] dark:bg-[#141416]">
          Loading subscriptions...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-xs text-red-700">
          {error}
        </div>
      ) : subscriptions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#EAEAEA] bg-[#FAFAFA] p-12 text-center dark:border-[#262629] dark:bg-[#141416]">
          <p className="text-sm font-medium text-[#171717] dark:text-white">
            No subscriptions match your criteria
          </p>
          <p className="mt-1 text-xs text-[#737373]">
            {search || category !== 'ALL' || status !== 'ALL'
              ? 'Try clearing your search or filters.'
              : 'Add your first recurring subscription to start tracking spending.'}
          </p>
          <div className="mt-4 flex justify-center gap-2">
            {(search || category !== 'ALL' || status !== 'ALL') && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setCategory('ALL');
                  setStatus('ALL');
                }}
              >
                Clear filters
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => {
                setEditingSub(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Add subscription
            </Button>
          </div>
        </div>
      ) : viewMode === 'table' ? (
        <div className="overflow-hidden rounded-xl border border-[#EAEAEA] bg-white dark:border-[#262629] dark:bg-[#141416]">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#EAEAEA] bg-[#FAFAFA] text-[11px] font-medium uppercase tracking-wider text-[#737373] dark:border-[#262629] dark:bg-[#18181B] dark:text-[#A3A3A3]">
                  <th className="py-3 pl-4 pr-2.5">Service</th>
                  <th className="px-2.5 py-3">Category</th>
                  <th className="px-2.5 py-3">Amount</th>
                  <th className="px-2.5 py-3">Cycle</th>
                  <th className="px-2.5 py-3">Next renewal</th>
                  <th className="px-2.5 py-3">Usage</th>
                  <th className="px-2.5 py-3">Status</th>
                  <th className="py-3 pl-2.5 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEAEA] dark:divide-[#262629]">
                {subscriptions.map((sub) => (
                  <tr
                    key={sub.id}
                    className="transition-colors hover:bg-[#F8F8F8] dark:hover:bg-[#1B1B1E]"
                  >
                    <td className="py-3 pl-4 pr-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setDetailId(sub.id);
                          setDetailOpen(true);
                        }}
                        className="flex items-center gap-2.5 text-left"
                      >
                        <ServiceAvatar name={sub.name} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#171717] hover:underline dark:text-white">
                            {sub.name}
                          </p>
                          <p className="truncate text-[11px] text-[#737373]">{sub.provider}</p>
                        </div>
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-2.5 py-3 text-xs text-[#737373] dark:text-[#A3A3A3]">
                      {sub.category}
                    </td>
                    <td className="whitespace-nowrap px-2.5 py-3 tabular-nums">
                      <p className="font-medium text-[#171717] dark:text-white">
                        {formatMoney(sub.amount, sub.currency)}
                      </p>
                      {sub.currency !== sub.displayCurrency && (
                        <p className="whitespace-nowrap text-[11px] text-[#A3A3A3]">
                          ≈ {formatMoney(sub.normalizedMonthly, sub.displayCurrency)}/mo
                        </p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-2.5 py-3 text-xs text-[#737373] dark:text-[#A3A3A3]">
                      {BILLING_CYCLE_LABELS[sub.billingCycle]}
                    </td>
                    <td className="whitespace-nowrap px-2.5 py-3 text-xs tabular-nums text-[#171717] dark:text-[#E5E5E5]">
                      {formatUtcDate(sub.nextBillingDate, datePattern)}
                    </td>
                    <td className="px-2.5 py-3">
                      <select
                        value={sub.usageFrequency}
                        onChange={(e) =>
                          handleUsageUpdate(sub, e.target.value as UsageFrequency)
                        }
                        aria-label={`Usage frequency for ${sub.name}`}
                        className="rounded-md border border-[#EAEAEA] bg-white px-2 py-1 text-xs text-[#171717] focus:border-[#171717] focus:outline-none dark:border-[#2A2A2D] dark:bg-[#141416] dark:text-white"
                      >
                        <option value="DAILY">Daily</option>
                        <option value="WEEKLY">Weekly</option>
                        <option value="MONTHLY">Monthly</option>
                        <option value="RARELY">Rarely</option>
                        <option value="NEVER">Never</option>
                      </select>
                    </td>
                    <td className="whitespace-nowrap px-2.5 py-3">
                      <Badge
                        variant={
                          sub.status === 'ACTIVE'
                            ? 'success'
                            : sub.status === 'PAUSED'
                              ? 'warning'
                              : 'subtle'
                        }
                      >
                        {STATUS_LABELS[sub.status]}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap py-3 pl-2.5 pr-4">
                      <div className="flex items-center justify-end gap-0.5">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7"
                          title="View details"
                          aria-label={`View ${sub.name}`}
                          onClick={() => {
                            setDetailId(sub.id);
                            setDetailOpen(true);
                          }}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7"
                          title="Edit subscription"
                          aria-label={`Edit ${sub.name}`}
                          onClick={() => {
                            setEditingSub(sub);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        {sub.status === 'ACTIVE' ? (
                          <>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7"
                              title="Mark renewed"
                              aria-label={`Renew ${sub.name}`}
                              onClick={() => handleRenew(sub)}
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7"
                              title="Pause subscription"
                              aria-label={`Pause ${sub.name}`}
                              onClick={() => handleStatusUpdate(sub, 'PAUSED')}
                            >
                              <Pause className="h-3.5 w-3.5" />
                            </Button>
                          </>
                        ) : (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            title="Resume subscription"
                            aria-label={`Resume ${sub.name}`}
                            onClick={() => handleStatusUpdate(sub, 'ACTIVE')}
                          >
                            <Play className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {sub.status !== 'CANCELLED' && (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            title="Cancel subscription"
                            aria-label={`Cancel ${sub.name}`}
                            onClick={() => setConfirmAction({ type: 'cancel', sub })}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          title="Delete subscription"
                          aria-label={`Delete ${sub.name}`}
                          onClick={() => setConfirmAction({ type: 'delete', sub })}
                          className="h-7 w-7 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subscriptions.map((sub) => (
            <div
              key={sub.id}
              className="flex flex-col justify-between rounded-xl border border-[#EAEAEA] bg-white p-4 transition-colors hover:border-[#D4D4D4] dark:border-[#262629] dark:bg-[#141416] dark:hover:border-[#3A3A3F]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <ServiceAvatar name={sub.name} />
                    <div>
                      <button
                        type="button"
                        onClick={() => {
                          setDetailId(sub.id);
                          setDetailOpen(true);
                        }}
                        className="text-left text-sm font-semibold text-[#171717] hover:underline dark:text-white"
                      >
                        {sub.name}
                      </button>
                      <p className="text-xs text-[#737373]">
                        {sub.provider} · {sub.category}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant={
                      sub.status === 'ACTIVE'
                        ? 'success'
                        : sub.status === 'PAUSED'
                          ? 'warning'
                          : 'subtle'
                    }
                  >
                    {STATUS_LABELS[sub.status]}
                  </Badge>
                </div>

                <div className="mt-4 flex items-baseline justify-between border-t border-[#EAEAEA] pt-3 dark:border-[#262629]">
                  <div>
                    <p className="text-lg font-semibold tabular-nums text-[#171717] dark:text-white">
                      {formatMoney(sub.amount, sub.currency)}
                    </p>
                    <p className="text-[11px] text-[#737373]">
                      {BILLING_CYCLE_LABELS[sub.billingCycle]}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-[#737373]">Next renewal</p>
                    <p className="text-xs font-medium tabular-nums text-[#171717] dark:text-white">
                      {formatUtcDate(sub.nextBillingDate, datePattern)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#EAEAEA] pt-3 dark:border-[#262629]">
                <span
                  className={cn(
                    'text-[11px]',
                    sub.usageFrequency === 'NEVER' || sub.usageFrequency === 'RARELY'
                      ? 'font-medium text-amber-700 dark:text-amber-400'
                      : 'text-[#737373]'
                  )}
                >
                  Usage: {USAGE_LABELS[sub.usageFrequency]}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setDetailId(sub.id);
                      setDetailOpen(true);
                    }}
                  >
                    Details
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => {
                      setEditingSub(sub);
                      setFormOpen(true);
                    }}
                    aria-label={`Edit ${sub.name}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => setConfirmAction({ type: 'delete', sub })}
                    aria-label={`Delete ${sub.name}`}
                    className="hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <SubscriptionModal
        open={formOpen}
        onOpenChange={setFormOpen}
        subscription={editingSub}
        onSaved={loadData}
      />

      {/* Detail Modal */}
      <SubscriptionDetailModal
        subscriptionId={detailId}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onEdit={(sub) => {
          setEditingSub(sub);
          setFormOpen(true);
        }}
        onStatusChange={handleStatusUpdate}
        onRenew={handleRenew}
        onRequestDelete={(sub) => setConfirmAction({ type: 'delete', sub })}
      />

      {/* Destructive Action Confirmation */}
      <ConfirmDialog
        open={Boolean(confirmAction)}
        onOpenChange={(open) => !open && setConfirmAction(null)}
        title={
          confirmAction?.type === 'delete'
            ? `Delete ${confirmAction.sub.name}?`
            : `Cancel ${confirmAction?.sub.name}?`
        }
        description={
          confirmAction?.type === 'delete'
            ? 'This permanently removes the subscription record from your database. This action cannot be undone.'
            : 'Cancelled subscriptions are kept in your history but excluded from active monthly and annual spending projections.'
        }
        confirmLabel={confirmAction?.type === 'delete' ? 'Delete permanently' : 'Mark as cancelled'}
        destructive={confirmAction?.type === 'delete'}
        loading={confirmLoading}
        onConfirm={handleConfirmExecute}
      />
    </div>
  );
}
