import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { getErrorMessage, settingsApi } from '@/services/api';

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function SettingsPage() {
  const { user, setUser, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [workspaceName, setWorkspaceName] = useState(user?.workspaceName || '');
  const [defaultCurrency, setDefaultCurrency] = useState(user?.defaultCurrency || 'INR');
  const [dateFormat, setDateFormat] = useState(user?.dateFormat || 'dd MMM yyyy');
  const [themePreference, setThemePreference] = useState(user?.themePreference || 'light');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [exchangeRateSource, setExchangeRateSource] = useState('');

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [exportingReport, setExportingReport] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    settingsApi
      .get()
      .then((res) => {
        setName(res.settings.name);
        setEmail(res.settings.email);
        setWorkspaceName(res.settings.workspaceName);
        setDefaultCurrency(res.settings.defaultCurrency);
        setDateFormat(res.settings.dateFormat);
        setThemePreference(res.settings.themePreference);
        setExchangeRateSource(res.exchangeRateSource);
      })
      .catch(() => {
        // fallback to context user
      });
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await settingsApi.update({
        name: name.trim(),
        email: email.trim(),
        workspaceName: workspaceName.trim(),
      });
      setUser(updated);
      toast({
        title: 'Profile updated',
        description: 'Your account profile has been saved.',
        variant: 'success',
      });
    } catch (err) {
      toast({ title: 'Update failed', description: getErrorMessage(err), variant: 'error' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await settingsApi.update({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      toast({
        title: 'Password changed',
        description: 'Your password has been updated securely.',
        variant: 'success',
      });
    } catch (err) {
      toast({ title: 'Password update failed', description: getErrorMessage(err), variant: 'error' });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const updated = await settingsApi.update({
        defaultCurrency,
        dateFormat,
        themePreference,
      });
      setUser(updated);
      toast({
        title: 'Preferences saved',
        description: `Display currency set to ${updated.defaultCurrency}.`,
        variant: 'success',
      });
    } catch (err) {
      toast({ title: 'Update failed', description: getErrorMessage(err), variant: 'error' });
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleExportCsv = async () => {
    setExportingCsv(true);
    try {
      const blob = await settingsApi.exportCsv();
      downloadBlob(blob, 'subtrack-subscriptions.csv');
      toast({
        title: 'CSV exported',
        description: 'Downloaded subtrack-subscriptions.csv.',
        variant: 'success',
      });
    } catch (err) {
      toast({ title: 'Export failed', description: getErrorMessage(err), variant: 'error' });
    } finally {
      setExportingCsv(false);
    }
  };

  const handleExportReport = async () => {
    setExportingReport(true);
    try {
      const blob = await settingsApi.exportReport();
      downloadBlob(blob, 'subtrack-spending-report.csv');
      toast({
        title: 'Spending report exported',
        description: 'Downloaded subtrack-spending-report.csv.',
        variant: 'success',
      });
    } catch (err) {
      toast({ title: 'Export failed', description: getErrorMessage(err), variant: 'error' });
    } finally {
      setExportingReport(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      await settingsApi.deleteAccount();
      toast({ title: 'Account deleted', description: 'All workspace data has been removed.' });
      logout();
      navigate('/login');
    } catch (err) {
      toast({ title: 'Delete failed', description: getErrorMessage(err), variant: 'error' });
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#171717] dark:text-white">
          Settings
        </h1>
        <p className="mt-0.5 text-xs text-[#737373] dark:text-[#A3A3A3]">
          Manage your profile, display preferences, and data exports.
        </p>
      </div>

      {/* Profile Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Profile Settings</CardTitle>
          <CardDescription>Update your personal details and workspace label</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="settings-name">Full name</Label>
                <Input
                  id="settings-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="settings-email">Email address</Label>
                <Input
                  id="settings-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="settings-workspace">Workspace name</Label>
              <Input
                id="settings-workspace"
                required
                value={workspaceName}
                onChange={(e) => setWorkspaceName(e.target.value)}
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save profile'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card>
        <CardHeader>
          <CardTitle>Change Password</CardTitle>
          <CardDescription>Keep your account secure with a strong password</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="current-pw">Current password</Label>
                <Input
                  id="current-pw"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-pw">New password</Label>
                <Input
                  id="new-pw"
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" variant="outline" disabled={savingPassword}>
                {savingPassword ? 'Updating...' : 'Update password'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>Preferences</CardTitle>
          <CardDescription>
            Choose your normalized reporting currency, date format, and appearance
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSavePreferences} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="pref-currency">Default currency</Label>
                <Select
                  id="pref-currency"
                  value={defaultCurrency}
                  onChange={(e) => setDefaultCurrency(e.target.value)}
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="AUD">AUD (A$)</option>
                  <option value="CAD">CAD (C$)</option>
                  <option value="SGD">SGD (S$)</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pref-date">Date format</Label>
                <Select
                  id="pref-date"
                  value={dateFormat}
                  onChange={(e) => setDateFormat(e.target.value)}
                >
                  <option value="dd MMM yyyy">13 Dec 2026</option>
                  <option value="MMM dd, yyyy">Dec 13, 2026</option>
                  <option value="yyyy-MM-dd">2026-12-13</option>
                  <option value="dd/MM/yyyy">13/12/2026</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pref-theme">Theme preference</Label>
                <Select
                  id="pref-theme"
                  value={themePreference}
                  onChange={(e) => setThemePreference(e.target.value)}
                >
                  <option value="light">Light (Monochrome)</option>
                  <option value="system">System</option>
                  <option value="dark">Dark</option>
                </Select>
              </div>
            </div>

            {exchangeRateSource && (
              <p className="rounded-lg border border-[#EAEAEA] bg-[#F8F8F8] px-3 py-2 text-[11px] text-[#737373] dark:border-[#262629] dark:bg-[#1B1B1E] dark:text-[#A3A3A3]">
                Currency conversion basis: {exchangeRateSource}
              </p>
            )}

            <div className="flex justify-end">
              <Button type="submit" disabled={savingPrefs}>
                {savingPrefs ? 'Saving...' : 'Save preferences'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Data Management */}
      <Card>
        <CardHeader>
          <CardTitle>Data Management</CardTitle>
          <CardDescription>Export your records or permanently delete your account</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={handleExportCsv}
              disabled={exportingCsv}
              className="flex-1 justify-start"
            >
              <Download className="h-4 w-4" />
              {exportingCsv ? 'Exporting CSV...' : 'Export subscriptions as CSV'}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={handleExportReport}
              disabled={exportingReport}
              className="flex-1 justify-start"
            >
              <FileSpreadsheet className="h-4 w-4" />
              {exportingReport ? 'Generating report...' : 'Export spending report (CSV)'}
            </Button>
          </div>

          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50/60 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-red-900/60 dark:bg-red-950/30">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <div>
                <p className="text-xs font-semibold text-[#171717] dark:text-white">
                  Delete Account
                </p>
                <p className="text-[11px] text-[#737373] dark:text-[#D4D4D8]">
                  Permanently remove your profile, subscriptions, notifications, and activity logs.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => setDeleteDialogOpen(true)}
            >
              Delete account
            </Button>
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete your SubTrack account?"
        description="This permanently deletes your user record and all associated subscription, notification, and activity records from PostgreSQL. This cannot be undone."
        confirmLabel="Delete my account"
        destructive
        loading={deletingAccount}
        onConfirm={handleDeleteAccount}
      />
    </div>
  );
}
