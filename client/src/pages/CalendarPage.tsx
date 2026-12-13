import { useCallback, useEffect, useMemo, useState } from 'react';
import { addMonths, format, subMonths } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ServiceAvatar } from '@/components/ServiceAvatar';
import { SubscriptionDetailModal } from '@/components/SubscriptionDetailModal';
import { SubscriptionModal } from '@/components/SubscriptionModal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { calendarApi, getErrorMessage, subscriptionsApi } from '@/services/api';
import type { CalendarEvent, Subscription } from '@/types';
import { cn } from '@/utils/cn';
import {
  BILLING_CYCLE_LABELS,
  formatMoney,
  formatRenewalDelta,
  formatUtcDate,
} from '@/utils/format';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [currentMonthDate, setCurrentMonthDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [monthTotal, setMonthTotal] = useState(0);
  const [currency, setCurrency] = useState(user?.defaultCurrency || 'INR');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [detailId, setDetailId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Subscription | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const monthKey = format(currentMonthDate, 'yyyy-MM');

  const loadCalendar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await calendarApi.renewals(monthKey);
      setEvents(data.events);
      setMonthTotal(data.estimatedMonthTotal);
      setCurrency(data.currency);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load renewal calendar'));
    } finally {
      setLoading(false);
    }
  }, [monthKey]);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  const calendarCells = useMemo(() => {
    const year = currentMonthDate.getFullYear();
    const month = currentMonthDate.getMonth();
    const firstDayWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const totalCells = Math.ceil((firstDayWeekday + daysInMonth) / 7) * 7;

    const cells: Array<{ day: number | null; dateKey: string | null }> = [];
    for (let i = 0; i < totalCells; i += 1) {
      const dayNumber = i - firstDayWeekday + 1;
      if (dayNumber < 1 || dayNumber > daysInMonth) {
        cells.push({ day: null, dateKey: null });
      } else {
        const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNumber).padStart(
          2,
          '0'
        )}`;
        cells.push({ day: dayNumber, dateKey: key });
      }
    }
    return cells;
  }, [currentMonthDate]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of events) {
      const list = map.get(ev.date) || [];
      list.push(ev);
      map.set(ev.date, list);
    }
    return map;
  }, [events]);

  const todayKey = format(new Date(), 'yyyy-MM-dd');
  const datePattern = user?.dateFormat || 'dd MMM yyyy';

  const handleStatusChange = async (
    sub: Subscription,
    status: 'ACTIVE' | 'PAUSED' | 'CANCELLED'
  ) => {
    try {
      await subscriptionsApi.update(sub.id, { status });
      toast({ title: 'Status updated', description: `${sub.name} updated.`, variant: 'success' });
      loadCalendar();
    } catch (err) {
      toast({ title: 'Failed', description: getErrorMessage(err), variant: 'error' });
    }
  };

  const handleRenew = async (sub: Subscription) => {
    try {
      await subscriptionsApi.renew(sub.id);
      toast({ title: 'Renewal recorded', description: `${sub.name} advanced.`, variant: 'success' });
      loadCalendar();
    } catch (err) {
      toast({ title: 'Failed', description: getErrorMessage(err), variant: 'error' });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await subscriptionsApi.remove(deleteTarget.id);
      toast({ title: 'Subscription deleted', description: `${deleteTarget.name} removed.`, variant: 'success' });
      setDeleteTarget(null);
      loadCalendar();
    } catch (err) {
      toast({ title: 'Delete failed', description: getErrorMessage(err), variant: 'error' });
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#171717] dark:text-white">
            Renewal Calendar
          </h1>
          <p className="mt-0.5 text-xs text-[#737373] dark:text-[#A3A3A3]">
            Visual schedule of upcoming charges. Estimated total for{' '}
            {format(currentMonthDate, 'MMMM yyyy')}:{' '}
            <strong className="font-semibold text-[#171717] dark:text-white">
              {formatMoney(monthTotal, currency)}
            </strong>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const now = new Date();
              setCurrentMonthDate(new Date(now.getFullYear(), now.getMonth(), 1));
            }}
          >
            Today
          </Button>
          <div className="flex items-center rounded-lg border border-[#EAEAEA] bg-white dark:border-[#262629] dark:bg-[#141416]">
            <button
              type="button"
              onClick={() => setCurrentMonthDate((d) => subMonths(d, 1))}
              aria-label="Previous month"
              className="flex h-8 w-8 items-center justify-center rounded-l-lg text-[#737373] hover:bg-[#F3F3F3] hover:text-[#171717] dark:hover:bg-[#222225] dark:hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[126px] px-3 text-center text-xs font-medium text-[#171717] dark:text-white">
              {format(currentMonthDate, 'MMMM yyyy')}
            </span>
            <button
              type="button"
              onClick={() => setCurrentMonthDate((d) => addMonths(d, 1))}
              aria-label="Next month"
              className="flex h-8 w-8 items-center justify-center rounded-r-lg text-[#737373] hover:bg-[#F3F3F3] hover:text-[#171717] dark:hover:bg-[#222225] dark:hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Calendar + Upcoming list */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="overflow-hidden lg:col-span-8">
          <div className="overflow-x-auto">
            <div className="min-w-[640px]">
              <div className="grid grid-cols-7 border-b border-[#EAEAEA] bg-[#FAFAFA] dark:border-[#262629] dark:bg-[#18181B]">
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="px-3 py-2.5 text-[11px] font-medium uppercase tracking-wider text-[#737373] dark:text-[#A3A3A3]"
                  >
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 divide-x divide-y divide-[#EAEAEA] dark:divide-[#262629]">
                {calendarCells.map((cell, idx) => {
                  const dayEvents = cell.dateKey ? eventsByDate.get(cell.dateKey) || [] : [];
                  const isToday = cell.dateKey === todayKey;

                  return (
                    <div
                      key={idx}
                      className={cn(
                        'min-h-[108px] p-2 transition-colors',
                        !cell.day && 'bg-[#FAFAFA]/60 dark:bg-[#111113]',
                        isToday && 'bg-[#F8F8F8] dark:bg-[#1B1B1E]'
                      )}
                    >
                      {cell.day && (
                        <>
                          <div className="mb-1.5 flex items-center justify-between">
                            <span
                              className={cn(
                                'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium',
                                isToday
                                  ? 'bg-[#171717] text-white dark:bg-white dark:text-[#171717]'
                                  : 'text-[#737373] dark:text-[#A3A3A3]'
                              )}
                            >
                              {cell.day}
                            </span>
                          </div>
                          <div className="space-y-1">
                            {dayEvents.map((ev) => (
                              <button
                                key={ev.id}
                                type="button"
                                onClick={() => {
                                  setDetailId(ev.subscriptionId);
                                  setDetailOpen(true);
                                }}
                                className={cn(
                                  'w-full truncate rounded-md border px-1.5 py-1 text-left text-[11px] font-medium transition-colors',
                                  ev.isOverdue
                                    ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300'
                                    : 'border-[#EAEAEA] bg-[#F8F8F8] text-[#171717] hover:bg-[#F3F3F3] dark:border-[#2A2A2D] dark:bg-[#1E1E22] dark:text-white dark:hover:bg-[#27272B]'
                                )}
                                title={`${ev.name} — ${formatMoney(ev.amount, ev.currency)}`}
                              >
                                <span className="truncate block">{ev.name}</span>
                                <span className="text-[10px] font-normal text-[#737373] tabular-nums dark:text-[#A3A3A3]">
                                  {formatMoney(ev.amount, ev.currency)}
                                </span>
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Renewals in {format(currentMonthDate, 'MMMM')}</CardTitle>
            <CardDescription>
              {events.length} scheduled event{events.length === 1 ? '' : 's'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="py-8 text-center text-xs text-[#737373]">Loading renewals...</p>
            ) : events.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#A3A3A3]">
                No renewals scheduled during {format(currentMonthDate, 'MMMM yyyy')}.
              </p>
            ) : (
              <div className="divide-y divide-[#EAEAEA] dark:divide-[#262629]">
                {events.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      setDetailId(ev.subscriptionId);
                      setDetailOpen(true);
                    }}
                    className="flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-[#F8F8F8] px-1 rounded-md dark:hover:bg-[#1B1B1E]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <ServiceAvatar name={ev.name} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-[13px] font-medium text-[#171717] dark:text-white">
                            {ev.name}
                          </p>
                          {ev.isOverdue && <Badge variant="danger">Overdue</Badge>}
                        </div>
                        <p className="text-[11px] text-[#737373]">
                          {formatUtcDate(ev.date, datePattern)} · {formatRenewalDelta(ev.daysUntil)}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <p className="text-[13px] font-medium text-[#171717] dark:text-white">
                        {formatMoney(ev.amount, ev.currency)}
                      </p>
                      <p className="text-[11px] text-[#A3A3A3]">
                        {BILLING_CYCLE_LABELS[ev.billingCycle]}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <SubscriptionDetailModal
        subscriptionId={detailId}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onEdit={(sub) => {
          setEditingSub(sub);
          setFormOpen(true);
        }}
        onStatusChange={handleStatusChange}
        onRenew={handleRenew}
        onRequestDelete={(sub) => setDeleteTarget(sub)}
      />

      <SubscriptionModal
        open={formOpen}
        onOpenChange={setFormOpen}
        subscription={editingSub}
        onSaved={loadCalendar}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.name}?`}
        description="This permanently removes the subscription record from your database."
        confirmLabel="Delete permanently"
        destructive
        loading={deleteLoading}
        onConfirm={handleDelete}
      />
    </div>
  );
}
