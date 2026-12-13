import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { getErrorMessage } from '@/services/api';

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters'),
    email: z.string().trim().email('Enter a valid email address'),
    workspaceName: z.string().trim().max(60).optional(),
    defaultCurrency: z.enum(['INR', 'USD', 'EUR', 'GBP', 'AUD', 'CAD', 'SGD']),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterForm = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      defaultCurrency: 'INR',
    },
  });

  const onSubmit = async (values: RegisterForm) => {
    setServerError(null);
    try {
      await registerUser({
        name: values.name,
        email: values.email,
        password: values.password,
        workspaceName: values.workspaceName || undefined,
        defaultCurrency: values.defaultCurrency,
      });
      toast({
        title: 'Account created',
        description: 'Your SubTrack workspace is ready.',
        variant: 'success',
      });
      navigate('/');
    } catch (err) {
      setServerError(getErrorMessage(err, 'Unable to create account'));
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F8F8] px-4 py-12 dark:bg-[#0F0F10]">
      <div className="w-full max-w-[420px]">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>

        <div className="rounded-xl border border-[#EAEAEA] bg-white p-6 dark:border-[#262629] dark:bg-[#141416]">
          <div className="mb-5">
            <h1 className="text-lg font-semibold tracking-tight text-[#171717] dark:text-white">
              Create your account
            </h1>
            <p className="mt-1 text-xs text-[#737373] dark:text-[#A3A3A3]">
              Start tracking subscriptions with clear financial analytics.
            </p>
          </div>

          {serverError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="name">Full name</Label>
              <Input id="name" placeholder="Riya Sharma" {...register('name')} />
              {errors.name && <p className="text-[11px] text-red-600">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="riya@company.com"
                {...register('email')}
              />
              {errors.email && <p className="text-[11px] text-red-600">{errors.email.message}</p>}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="workspaceName">Workspace name</Label>
                <Input
                  id="workspaceName"
                  placeholder="Personal"
                  {...register('workspaceName')}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="defaultCurrency">Default currency</Label>
                <Select id="defaultCurrency" {...register('defaultCurrency')}>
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

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="At least 6 characters"
                {...register('password')}
              />
              {errors.password && (
                <p className="text-[11px] text-red-600">{errors.password.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword">Confirm password</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="Re-enter password"
                {...register('confirmPassword')}
              />
              {errors.confirmPassword && (
                <p className="text-[11px] text-red-600">{errors.confirmPassword.message}</p>
              )}
            </div>

            <Button type="submit" className="mt-1 w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Creating workspace...' : 'Create account'}
            </Button>
          </form>
        </div>

        <p className="mt-5 text-center text-xs text-[#737373] dark:text-[#A3A3A3]">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-[#171717] underline-offset-4 hover:underline dark:text-white"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
