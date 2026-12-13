import { useEffect, useState } from 'react';
import {
  Calendar,
  CreditCard,
  ExternalLink,
  Pause,
  Pencil,
  Play,
  RefreshCw,
  Trash2,
  XCircle,
} from 'lucide-react';
import { ServiceAvatar } from '@/components/ServiceAvatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from '@/contexts/AuthContext';
import { subscriptionsApi } from '@/services/api';
import type { Subscription } from '@/types';
import {
  BILLING_CYCLE_LABELS,
  STATUS_LABELS,
  USAGE_LABELS,
  formatMoney,
  formatUtcDate,
} from '@/utils/format';

interface SubscriptionDetailModalProps {
  subscriptionId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (sub: Subscription) => void;
  onStatusChange: (sub: Subscription, status: 'ACTIVE' | 'PAUSED' | 'CANCELLED') => void;
  onRenew: (sub: Subscription) => void;
  onRequestDelete: (sub: Subscription) => void;
}

export function SubscriptionDetailModal({
  subscriptionId,
  open,
  onOpenChange,
  onEdit,
  onStatusChange,
  onRenew,
  onRequestDelete,
}: SubscriptionDetailModalProps) {
  const { user } = useAuth();
  const [sub, setSub] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !subscriptionId) return;
    let active = true;
    setLoading(true);
    subscriptionsApi
      .get(subscriptionId)
      .then((data) => {
        if (active) setSub(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, subscriptionId]);

  const datePattern = user?.dateFormat || 'dd MMM yyyy';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        {loading || !sub ? (
          <div className="py-10 text-center text-xs text-[#737373]">
            Loading subscription details...
          </div>
        ) : (
          <>
            <DialogHeader>
              <div className="flex items-start gap-3">
                <ServiceAvatar name={sub.name} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <DialogTitle>{sub.name}</DialogTitle>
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
                  <DialogDescription className="mt-0.5">
                    {sub.provider} · {sub.category}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#EAEAEA] bg-[#F8F8F8] p-4 dark:border-[#262629] dark:bg-[#1B1B1E]">
              <div>
                <p className="text-[11px] text-[#737373]">Billing amount</p>
                <p className="mt-0.5 text-lg font-semibold tabular-nums text-[#171717] dark:text-white">
                  {formatMoney(sub.amount, sub.currency)}
                </p>
                <p className="text-[11px] text-[#737373]">
                  {BILLING_CYCLE_LABELS[sub.billingCycle]}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#737373]">Normalized cost</p>
                <p className="mt-0.5 text-sm font-medium tabular-nums text-[#171717] dark:text-white">
                  {formatMoney(sub.normalizedMonthly, sub.displayCurrency)} / mo
                </p>
                <p className="text-[11px] tabular-nums text-[#737373]">
                  {formatMoney(sub.normalizedAnnual, sub.displayCurrency)} / yr
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-[#EAEAEA] py-2 dark:border-[#262629]">
                <span className="flex items-center gap-2 text-[#737373]">
                  <Calendar className="h-3.5 w-3.5" />
                  Next billing date
                </span>
                <span className="font-medium text-[#171717] dark:text-white">
                  {formatUtcDate(sub.nextBillingDate, datePattern)}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-[#EAEAEA] py-2 dark:border-[#262629]">
                <span className="text-[#737373]">Started on</span>
                <span className="font-medium text-[#171717] dark:text-white">
                  {formatUtcDate(sub.startDate, datePattern)}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-[#EAEAEA] py-2 dark:border-[#262629]">
                <span className="text-[#737373]">Reported usage</span>
                <span className="font-medium text-[#171717] dark:text-white">
                  {USAGE_LABELS[sub.usageFrequency]}
                </span>
              </div>

              {sub.paymentMethod && (
                <div className="flex items-center justify-between border-b border-[#EAEAEA] py-2 dark:border-[#262629]">
                  <span className="flex items-center gap-2 text-[#737373]">
                    <CreditCard className="h-3.5 w-3.5" />
                    Payment method
                  </span>
                  <span className="font-medium text-[#171717] dark:text-white">
                    {sub.paymentMethod}
                  </span>
                </div>
              )}

              {sub.website && (
                <div className="flex items-center justify-between border-b border-[#EAEAEA] py-2 dark:border-[#262629]">
                  <span className="text-[#737373]">Website</span>
                  <a
                    href={sub.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#171717] hover:underline dark:text-white"
                  >
                    Visit site
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}

              {sub.notes && (
                <div className="pt-1">
                  <p className="mb-1 text-[#737373]">Notes</p>
                  <p className="rounded-lg border border-[#EAEAEA] bg-[#FAFAFA] p-2.5 text-xs leading-relaxed text-[#171717] dark:border-[#262629] dark:bg-[#1B1B1E] dark:text-[#E5E5E5]">
                    {sub.notes}
                  </p>
                </div>
              )}
            </div>

            {sub.activities && sub.activities.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[#A3A3A3]">
                  Activity history
                </p>
                <div className="space-y-1.5">
                  {sub.activities.slice(0, 4).map((act) => (
                    <div
                      key={act.id}
                      className="flex items-center justify-between text-[11px] text-[#737373]"
                    >
                      <span className="truncate pr-3">{act.description}</span>
                      <span className="shrink-0 text-[#A3A3A3]">
                        {formatUtcDate(act.createdAt, datePattern)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#EAEAEA] pt-4 dark:border-[#262629]">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    onOpenChange(false);
                    onEdit(sub);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Button>

                {sub.status === 'ACTIVE' && (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        onRenew(sub);
                        onOpenChange(false);
                      }}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Renew
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        onStatusChange(sub, 'PAUSED');
                        onOpenChange(false);
                      }}
                    >
                      <Pause className="h-3.5 w-3.5" />
                      Pause
                    </Button>
                  </>
                )}

                {sub.status !== 'ACTIVE' && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      onStatusChange(sub, 'ACTIVE');
                      onOpenChange(false);
                    }}
                  >
                    <Play className="h-3.5 w-3.5" />
                    Resume
                  </Button>
                )}

                {sub.status !== 'CANCELLED' && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      onStatusChange(sub, 'CANCELLED');
                      onOpenChange(false);
                    }}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Cancel
                  </Button>
                )}
              </div>

              <Button
                type="button"
                size="sm"
                variant="destructive"
                onClick={() => {
                  onOpenChange(false);
                  onRequestDelete(sub);
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
