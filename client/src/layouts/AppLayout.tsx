import { useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  X,
} from 'lucide-react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { NotificationPanel } from '@/components/NotificationPanel';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/utils/cn';
import { getInitials } from '@/utils/format';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/subscriptions', label: 'Subscriptions', icon: CreditCard, end: false },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, end: false },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays, end: false },
];

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Overview',
  '/subscriptions': 'My Subscriptions',
  '/analytics': 'Analytics',
  '/calendar': 'Renewal Calendar',
  '/settings': 'Settings',
};

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const pageTitle = ROUTE_TITLES[location.pathname] || 'SubTrack';

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#FAFAFA] dark:bg-[#111113]">
      <div>
        <div className="border-b border-[#EAEAEA] px-4 py-4 dark:border-[#262629]">
          <Logo />
          <div className="mt-3 rounded-lg border border-[#EAEAEA] bg-white px-2.5 py-1.5 dark:border-[#262629] dark:bg-[#161618]">
            <p className="text-[10px] font-medium uppercase tracking-wider text-[#A3A3A3]">
              Workspace
            </p>
            <p className="truncate text-xs font-medium text-[#171717] dark:text-white">
              {user?.workspaceName || 'Personal Workspace'}
            </p>
          </div>
        </div>

        <nav className="space-y-0.5 px-3 py-4" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors',
                    isActive
                      ? 'bg-[#171717] text-white dark:bg-white dark:text-[#171717]'
                      : 'text-[#737373] hover:bg-[#F3F3F3] hover:text-[#171717] dark:text-[#A3A3A3] dark:hover:bg-[#1E1E22] dark:hover:text-white'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#EAEAEA] px-3 py-3 dark:border-[#262629]">
        <NavLink
          to="/settings"
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            cn(
              'mb-2 flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors',
              isActive
                ? 'bg-[#171717] text-white dark:bg-white dark:text-[#171717]'
                : 'text-[#737373] hover:bg-[#F3F3F3] hover:text-[#171717] dark:text-[#A3A3A3] dark:hover:bg-[#1E1E22] dark:hover:text-white'
            )
          }
        >
          <Settings className="h-4 w-4 shrink-0" />
          <span>Settings</span>
        </NavLink>

        <div className="flex items-center justify-between gap-2 rounded-lg border border-[#EAEAEA] bg-white px-2.5 py-2 dark:border-[#262629] dark:bg-[#161618]">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#171717] text-[11px] font-semibold text-white dark:bg-white dark:text-[#171717]">
              {getInitials(user?.name || 'User')}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-[#171717] dark:text-white">
                {user?.name}
              </p>
              <p className="truncate text-[11px] text-[#737373] dark:text-[#A3A3A3]">
                {user?.email}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Log out"
            aria-label="Log out"
            className="rounded-md p-1.5 text-[#737373] transition-colors hover:bg-[#F3F3F3] hover:text-[#171717] dark:text-[#A3A3A3] dark:hover:bg-[#222225] dark:hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-white text-[#171717] dark:bg-[#0F0F10] dark:text-[#F5F5F5]">
      {/* Desktop Sidebar (240px) */}
      <aside className="hidden w-[240px] shrink-0 border-r border-[#EAEAEA] lg:block dark:border-[#262629]">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[260px] border-r border-[#EAEAEA] bg-[#FAFAFA] dark:border-[#262629] dark:bg-[#111113]">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-4 rounded-md p-1.5 text-[#737373] hover:bg-[#F3F3F3] hover:text-[#171717]"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#EAEAEA] bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8 dark:border-[#262629] dark:bg-[#0F0F10]/95">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#EAEAEA] bg-white text-[#171717] hover:bg-[#F3F3F3] lg:hidden dark:border-[#262629] dark:bg-[#141416] dark:text-white"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-medium text-[#737373] dark:text-[#A3A3A3]">
                SubTrack
              </span>
              <span className="text-[#A3A3A3]">/</span>
              <span className="text-[13px] font-medium text-[#171717] dark:text-white">
                {pageTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <NotificationPanel />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
