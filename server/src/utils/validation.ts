import { z } from 'zod';
import {
  BILLING_CYCLES,
  CATEGORIES,
  SUBSCRIPTION_STATUSES,
  SUPPORTED_CURRENCIES,
  USAGE_FREQUENCIES,
} from './finance.js';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  workspaceName: z.string().trim().min(1).max(60).optional(),
  defaultCurrency: z.enum(SUPPORTED_CURRENCIES).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
});

export const resetPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  token: z.string().trim().min(6, 'Reset token is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters').max(128),
});

export const subscriptionSchema = z.object({
  name: z.string().trim().min(1, 'Subscription name is required').max(100),
  provider: z.string().trim().min(1, 'Provider is required').max(100),
  category: z.enum(CATEGORIES),
  amount: z.coerce.number().positive('Amount must be greater than 0').max(10000000),
  currency: z.enum(SUPPORTED_CURRENCIES).default('INR'),
  billingCycle: z.enum(BILLING_CYCLES),
  startDate: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid start date'),
  nextBillingDate: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid next billing date'),
  paymentMethod: z.string().trim().max(80).optional().nullable(),
  website: z
    .string()
    .trim()
    .max(255)
    .optional()
    .nullable()
    .refine((v) => !v || /^https?:\/\/.+/.test(v), 'Website URL must start with http:// or https://'),
  notes: z.string().trim().max(1000).optional().nullable(),
  status: z.enum(SUBSCRIPTION_STATUSES).default('ACTIVE'),
  usageFrequency: z.enum(USAGE_FREQUENCIES).default('MONTHLY'),
});

export const subscriptionUpdateSchema = subscriptionSchema.partial();

export const updateSettingsSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  email: z.string().trim().email().toLowerCase().optional(),
  workspaceName: z.string().trim().min(1).max(60).optional(),
  defaultCurrency: z.enum(SUPPORTED_CURRENCIES).optional(),
  dateFormat: z.enum(['dd MMM yyyy', 'MMM dd, yyyy', 'yyyy-MM-dd', 'dd/MM/yyyy']).optional(),
  themePreference: z.enum(['light', 'system', 'dark']).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(6).max(128).optional(),
});
