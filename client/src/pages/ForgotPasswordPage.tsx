import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/contexts/ToastContext';
import { authApi, getErrorMessage } from '@/services/api';

export function ForgotPasswordPage() {
  const { toast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [devTokenHint, setDevTokenHint] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await authApi.forgotPassword(email.trim());
      if (res.devResetToken) {
        setDevTokenHint(res.devResetToken);
        setToken(res.devResetToken);
      }
      toast({
        title: 'Reset request processed',
        description: res.message,
      });
      setStep('reset');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await authApi.resetPassword({
        email: email.trim(),
        token: token.trim(),
        newPassword,
      });
      toast({
        title: 'Password updated',
        description: res.message,
        variant: 'success',
      });
      navigate('/login');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F8F8] px-4 py-12 dark:bg-[#0F0F10]">
      <div className="w-full max-w-[400px]">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>

        <div className="rounded-xl border border-[#EAEAEA] bg-white p-6 dark:border-[#262629] dark:bg-[#141416]">
          <div className="mb-4">
            <h1 className="text-lg font-semibold tracking-tight text-[#171717] dark:text-white">
              Reset password
            </h1>
            <p className="mt-1 text-xs text-[#737373] dark:text-[#A3A3A3]">
              Local development reset flow. Production deployments connect an email provider.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400">
              {error}
            </div>
          )}

          {step === 'request' ? (
            <form onSubmit={handleRequest} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="reset-email">Account email</Label>
                <Input
                  id="reset-email"
                  type="email"
                  required
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Generating code...' : 'Generate reset code'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              {devTokenHint && (
                <div className="rounded-lg border border-[#EAEAEA] bg-[#F8F8F8] px-3 py-2 text-xs text-[#171717] dark:border-[#262629] dark:bg-[#1E1E22] dark:text-white">
                  Development reset code: <span className="font-mono font-semibold">{devTokenHint}</span>
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="reset-code">6-digit reset code</Label>
                <Input
                  id="reset-code"
                  required
                  placeholder="123456"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-password">New password</Label>
                <Input
                  id="new-password"
                  type="password"
                  required
                  minLength={6}
                  placeholder="At least 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setStep('request')}
                >
                  Back
                </Button>
                <Button type="submit" className="flex-1" disabled={loading}>
                  {loading ? 'Updating...' : 'Update password'}
                </Button>
              </div>
            </form>
          )}
        </div>

        <p className="mt-5 text-center text-xs text-[#737373] dark:text-[#A3A3A3]">
          Remembered your password?{' '}
          <Link
            to="/login"
            className="font-medium text-[#171717] underline-offset-4 hover:underline dark:text-white"
          >
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
