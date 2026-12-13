import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { getErrorMessage } from '@/services/api';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginForm = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginForm) => {
    setServerError(null);
    try {
      await login(values.email, values.password);
      toast({ title: 'Signed in', description: 'Welcome back to SubTrack.', variant: 'success' });
      navigate('/');
    } catch (err) {
      setServerError(getErrorMessage(err, 'Unable to sign in'));
    }
  };

  const handleDemoLogin = async () => {
    setServerError(null);
    setDemoLoading(true);
    try {
      await login('demo@subtrack.app', 'Demo@1234');
      toast({
        title: 'Demo workspace loaded',
        description: 'Exploring SubTrack with sample demonstration subscriptions.',
        variant: 'success',
      });
      navigate('/');
    } catch (err) {
      setServerError(getErrorMessage(err, 'Demo account unavailable. Run database seed first.'));
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F8F8] px-4 py-12 dark:bg-[#0F0F10]">
      <div className="w-full max-w-[400px]">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>

        <div className="rounded-xl border border-[#EAEAEA] bg-white p-6 dark:border-[#262629] dark:bg-[#141416]">
          <div className="mb-5">
            <h1 className="text-lg font-semibold tracking-tight text-[#171717] dark:text-white">
              Sign in to SubTrack
            </h1>
            <p className="mt-1 text-xs text-[#737373] dark:text-[#A3A3A3]">
              Manage recurring expenses and subscription intelligence.
            </p>
          </div>

          {serverError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@company.com"
                autoComplete="email"
                {...register('email')}
              />
              {errors.email && <p className="text-[11px] text-red-600">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <Link
                  to="/forgot-password"
                  className="text-[11px] font-medium text-[#737373] hover:text-[#171717] dark:text-[#A3A3A3] dark:hover:text-white"
                >
                  Forgot password?
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                autoComplete="current-password"
                {...register('password')}
              />
              {errors.password && (
                <p className="text-[11px] text-red-600">{errors.password.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting || demoLoading}>
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#EAEAEA] dark:bg-[#262629]" />
            <span className="text-[11px] uppercase tracking-wider text-[#A3A3A3]">or</span>
            <div className="h-px flex-1 bg-[#EAEAEA] dark:bg-[#262629]" />
          </div>

          <Button
            type="button"
            variant="secondary"
            className="w-full"
            onClick={handleDemoLogin}
            disabled={isSubmitting || demoLoading}
          >
            {demoLoading ? 'Loading demo...' : 'Explore Demo Workspace'}
          </Button>
          <p className="mt-2 text-center text-[11px] text-[#A3A3A3]">
            Demo account: demo@subtrack.app / Demo@1234
          </p>
        </div>

        <p className="mt-5 text-center text-xs text-[#737373] dark:text-[#A3A3A3]">
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-medium text-[#171717] underline-offset-4 hover:underline dark:text-white"
          >
            Create account
          </Link>
        </p>
      </div>
    </div>
  );
}
