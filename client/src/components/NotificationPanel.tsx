import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, Check, CheckCheck, Clock, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { notificationsApi } from '@/services/api';
import type { NotificationItem } from '@/types';
import { cn } from '@/utils/cn';

export function NotificationPanel() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const data = await notificationsApi.list();
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch {
      // ignore silent poll errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleOutsideClick);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleMarkRead = async (item: NotificationItem) => {
    if (!item.isRead) {
      try {
        await notificationsApi.markRead(item.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // ignore
      }
    }
    if (item.subscriptionId) {
      setOpen(false);
      navigate('/subscriptions');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) fetchNotifications();
        }}
        aria-label="Notifications"
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[#EAEAEA] bg-white text-[#737373] transition-colors hover:bg-[#F3F3F3] hover:text-[#171717] dark:border-[#262629] dark:bg-[#141416] dark:text-[#A3A3A3] dark:hover:bg-[#222225] dark:hover:text-white"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#171717] px-1 text-[10px] font-medium text-white dark:bg-white dark:text-[#171717]">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 sm:w-96 rounded-xl border border-[#EAEAEA] bg-white shadow-sm dark:border-[#262629] dark:bg-[#141416]">
          <div className="flex items-center justify-between border-b border-[#EAEAEA] px-4 py-3 dark:border-[#262629]">
            <div>
              <h3 className="text-[13px] font-semibold text-[#171717] dark:text-white">
                Renewal Alerts
              </h3>
              <p className="text-[11px] text-[#737373] dark:text-[#A3A3A3]">
                {unreadCount > 0
                  ? `${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}`
                  : 'All caught up'}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[#737373] transition-colors hover:bg-[#F3F3F3] hover:text-[#171717] dark:text-[#A3A3A3] dark:hover:bg-[#222225] dark:hover:text-white"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#EAEAEA] dark:divide-[#262629]">
            {loading && notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#737373]">
                Checking upcoming renewals...
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#737373]">
                No upcoming or overdue renewal alerts right now.
              </div>
            ) : (
              notifications.map((item) => {
                const isOverdue = item.type === 'OVERDUE';
                const isUrgent = item.type === 'DUE_TOMORROW';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleMarkRead(item)}
                    className={cn(
                      'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F8F8F8] dark:hover:bg-[#1B1B1E]',
                      !item.isRead && 'bg-[#FAFAFA] dark:bg-[#18181B]'
                    )}
                  >
                    <div className="mt-0.5 shrink-0">
                      {isOverdue ? (
                        <AlertTriangle className="h-4 w-4 text-red-600" />
                      ) : isUrgent ? (
                        <Clock className="h-4 w-4 text-amber-600" />
                      ) : (
                        <Bell className="h-4 w-4 text-[#737373]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-medium text-[#171717] dark:text-white">
                          {item.title}
                        </p>
                        {!item.isRead && (
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#171717] dark:bg-white" />
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-[#737373] dark:text-[#A3A3A3]">
                        {item.message}
                      </p>
                    </div>
                    {item.isRead && (
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A3A3A3]" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
