import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, Textarea } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { getErrorMessage, subscriptionsApi } from '@/services/api';
import type { Subscription } from '@/types';
import { CATEGORIES } from '@/utils/format';

const subscriptionFormSchema = z.object({
  name: z.string().trim().min(1, 'Subscription name is required').max(100),
  provider: z.string().trim().min(1, 'Provider is required').max(100),
  category: z.enum(CATEGORIES),
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  currency: z.enum(['INR', 'USD', 'EUR', 'GBP', 'AUD', 'CAD', 'SGD']),
  billingCycle: z.enum(['WEEKLY', 'MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'YEARLY']),
  startDate: z.string().min(1, 'Start date is required'),
  nextBillingDate: z.string().min(1, 'Next billing date is required'),
  paymentMethod: z.string().trim().max(80).optional(),
  website: z
    .string()
    .trim()
    .optional()
    .refine(
      (v) => !v || /^https?:\/\/.+/.test(v),
      'URL must start with https:// or http://'
    ),
  notes: z.string().trim().max(1000).optional(),
  status: z.enum(['ACTIVE', 'PAUSED', 'CANCELLED']),
  usageFrequency: z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'RARELY', 'NEVER']),
});

type SubscriptionFormValues = z.infer<typeof subscriptionFormSchema>;

interface SubscriptionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subscription?: Subscription | null;
  onSaved: (sub: Subscription) => void;
}

function todayIso(): string {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
    .toISOString()
    .slice(0, 10);
}

function nextMonthIso(): string {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, now.getUTCDate()))
    .toISOString()
    .slice(0, 10);
}

export function SubscriptionModal({
  open,
  onOpenChange,
  subscription,
  onSaved,
}: SubscriptionModalProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const isEdit = Boolean(subscription);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SubscriptionFormValues>({
    resolver: zodResolver(subscriptionFormSchema),
    defaultValues: {
      name: '',
      provider: '',
      category: 'Software',
      amount: 0,
      currency: (user?.defaultCurrency as SubscriptionFormValues['currency']) || 'INR',
      billingCycle: 'MONTHLY',
      startDate: todayIso(),
      nextBillingDate: nextMonthIso(),
      paymentMethod: '',
      website: '',
      notes: '',
      status: 'ACTIVE',
      usageFrequency: 'MONTHLY',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (subscription) {
      reset({
        name: subscription.name,
        provider: subscription.provider,
        category: subscription.category,
        amount: subscription.amount,
        currency: subscription.currency as SubscriptionFormValues['currency'],
        billingCycle: subscription.billingCycle,
        startDate: subscription.startDate.slice(0, 10),
        nextBillingDate: subscription.nextBillingDate.slice(0, 10),
        paymentMethod: subscription.paymentMethod || '',
        website: subscription.website || '',
        notes: subscription.notes || '',
        status: subscription.status,
        usageFrequency: subscription.usageFrequency,
      });
    } else {
      reset({
        name: '',
        provider: '',
        category: 'Software',
        amount: undefined as unknown as number,
        currency: (user?.defaultCurrency as SubscriptionFormValues['currency']) || 'INR',
        billingCycle: 'MONTHLY',
        startDate: todayIso(),
        nextBillingDate: nextMonthIso(),
        paymentMethod: '',
        website: '',
        notes: '',
        status: 'ACTIVE',
        usageFrequency: 'MONTHLY',
      });
    }
  }, [open, subscription, reset, user?.defaultCurrency]);

  const onSubmit = async (values: SubscriptionFormValues) => {
    try {
      const payload = {
        ...values,
        paymentMethod: values.paymentMethod || null,
        website: values.website || null,
        notes: values.notes || null,
      };
      const saved = isEdit
        ? await subscriptionsApi.update(subscription!.id, payload)
        : await subscriptionsApi.create(payload);

      toast({
        title: isEdit ? 'Subscription updated' : 'Subscription added',
        description: `${saved.name} saved to your workspace.`,
        variant: 'success',
      });
      onSaved(saved);
      onOpenChange(false);
    } catch (err) {
      toast({
        title: 'Unable to save subscription',
        description: getErrorMessage(err),
        variant: 'error',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit subscription' : 'Add subscription'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Update billing terms, status, or usage frequency.'
              : 'Track a new recurring expense in your workspace.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="sub-name">Subscription name</Label>
              <Input id="sub-name" placeholder="e.g. Netflix Standard" {...register('name')} />
              {errors.name && <p className="text-[11px] text-red-600">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sub-provider">Provider / company</Label>
              <Input id="sub-provider" placeholder="e.g. Netflix" {...register('provider')} />
              {errors.provider && (
                <p className="text-[11px] text-red-600">{errors.provider.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="sub-category">Category</Label>
              <Select id="sub-category" {...register('category')}>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sub-amount">Amount</Label>
              <Input
                id="sub-amount"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="649.00"
                {...register('amount')}
              />
              {errors.amount && (
                <p className="text-[11px] text-red-600">{errors.amount.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sub-currency">Currency</Label>
              <Select id="sub-currency" {...register('currency')}>
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="AUD">AUD (A$)</option>
                <option value="CAD">CAD (C$)</option>
                <option value="SGD">SGD (S$)</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="sub-cycle">Billing cycle</Label>
              <Select id="sub-cycle" {...register('billingCycle')}>
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
                <option value="QUARTERLY">Quarterly</option>
                <option value="HALF_YEARLY">Half-yearly</option>
                <option value="YEARLY">Yearly</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sub-start">Start date</Label>
              <Input id="sub-start" type="date" {...register('startDate')} />
              {errors.startDate && (
                <p className="text-[11px] text-red-600">{errors.startDate.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sub-next">Next billing date</Label>
              <Input id="sub-next" type="date" {...register('nextBillingDate')} />
              {errors.nextBillingDate && (
                <p className="text-[11px] text-red-600">{errors.nextBillingDate.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="sub-status">Status</Label>
              <Select id="sub-status" {...register('status')}>
                <option value="ACTIVE">Active</option>
                <option value="PAUSED">Paused</option>
                <option value="CANCELLED">Cancelled</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sub-usage">Usage frequency</Label>
              <Select id="sub-usage" {...register('usageFrequency')}>
                <option value="DAILY">Daily</option>
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
                <option value="RARELY">Rarely</option>
                <option value="NEVER">Never</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="sub-payment">Payment method (optional)</Label>
              <Input
                id="sub-payment"
                placeholder="e.g. HDFC Visa •••• 4821"
                {...register('paymentMethod')}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sub-website">Website URL (optional)</Label>
              <Input
                id="sub-website"
                type="url"
                placeholder="https://example.com"
                {...register('website')}
              />
              {errors.website && (
                <p className="text-[11px] text-red-600">{errors.website.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sub-notes">Notes (optional)</Label>
            <Textarea
              id="sub-notes"
              placeholder="Plan details, seat count, or cancellation reminders..."
              {...register('notes')}
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#EAEAEA] pt-4 dark:border-[#262629]">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? 'Saving...'
                : isEdit
                  ? 'Save changes'
                  : 'Add subscription'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
