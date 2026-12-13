import axios from 'axios';
import type {
  AnalyticsInsightsResponse,
  AnalyticsOverview,
  CalendarEvent,
  CategoryBreakdownItem,
  DashboardSummary,
  NotificationItem,
  SpendingSeriesPoint,
  Subscription,
  UpcomingRenewal,
  User,
} from '@/types';

const baseURL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('subtrack_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { error?: string; details?: Array<{ message: string }> }
      | undefined;
    if (data?.details && data.details.length > 0) {
      return data.details[0].message;
    }
    if (data?.error) {
      return data.error;
    }
    if (error.message) {
      return error.message;
    }
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}

export const authApi = {
  register: async (payload: {
    name: string;
    email: string;
    password: string;
    workspaceName?: string;
    defaultCurrency?: string;
  }) => {
    const { data } = await api.post<{ token: string; user: User }>('/auth/register', payload);
    return data;
  },
  login: async (payload: { email: string; password: string }) => {
    const { data } = await api.post<{ token: string; user: User }>('/auth/login', payload);
    return data;
  },
  me: async () => {
    const { data } = await api.get<{ user: User }>('/auth/me');
    return data.user;
  },
  forgotPassword: async (email: string) => {
    const { data } = await api.post<{
      message: string;
      devResetToken?: string;
      expiresAt?: string;
    }>('/auth/forgot-password', { email });
    return data;
  },
  resetPassword: async (payload: { email: string; token: string; newPassword: string }) => {
    const { data } = await api.post<{ message: string }>('/auth/reset-password', payload);
    return data;
  },
};

export interface SubscriptionPayload {
  name: string;
  provider: string;
  category: string;
  amount: number;
  currency: string;
  billingCycle: string;
  startDate: string;
  nextBillingDate: string;
  paymentMethod?: string | null;
  website?: string | null;
  notes?: string | null;
  status: string;
  usageFrequency: string;
}

export const subscriptionsApi = {
  list: async (params?: {
    search?: string;
    category?: string;
    status?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    page?: number;
    limit?: number;
  }) => {
    const { data } = await api.get<{
      items: Subscription[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>('/subscriptions', { params });
    return data;
  },
  get: async (id: string) => {
    const { data } = await api.get<{ subscription: Subscription }>(`/subscriptions/${id}`);
    return data.subscription;
  },
  create: async (payload: SubscriptionPayload) => {
    const { data } = await api.post<{ subscription: Subscription }>('/subscriptions', payload);
    return data.subscription;
  },
  update: async (id: string, payload: Partial<SubscriptionPayload>) => {
    const { data } = await api.put<{ subscription: Subscription }>(`/subscriptions/${id}`, payload);
    return data.subscription;
  },
  renew: async (id: string) => {
    const { data } = await api.post<{ subscription: Subscription }>(`/subscriptions/${id}/renew`);
    return data.subscription;
  },
  remove: async (id: string) => {
    const { data } = await api.delete<{ message: string }>(`/subscriptions/${id}`);
    return data;
  },
};

export const dashboardApi = {
  summary: async () => {
    const { data } = await api.get<DashboardSummary>('/dashboard/summary');
    return data;
  },
  spending: async () => {
    const { data } = await api.get<{
      currency: string;
      series: SpendingSeriesPoint[];
      categories: CategoryBreakdownItem[];
    }>('/dashboard/spending');
    return data;
  },
  upcoming: async () => {
    const { data } = await api.get<{ upcoming: UpcomingRenewal[] }>('/dashboard/upcoming');
    return data.upcoming;
  },
};

export const analyticsApi = {
  overview: async () => {
    const { data } = await api.get<AnalyticsOverview>('/analytics/overview');
    return data;
  },
  categories: async () => {
    const { data } = await api.get<{
      currency: string;
      categories: CategoryBreakdownItem[];
    }>('/analytics/categories');
    return data;
  },
  trends: async (months: 3 | 6 | 12) => {
    const { data } = await api.get<{
      currency: string;
      months: number;
      trends: SpendingSeriesPoint[];
    }>('/analytics/trends', { params: { months } });
    return data;
  },
  insights: async () => {
    const { data } = await api.get<AnalyticsInsightsResponse>('/analytics/insights');
    return data;
  },
};

export const calendarApi = {
  renewals: async (month: string) => {
    const { data } = await api.get<{
      month: string;
      currency: string;
      estimatedMonthTotal: number;
      events: CalendarEvent[];
    }>('/calendar/renewals', { params: { month } });
    return data;
  },
};

export const notificationsApi = {
  list: async () => {
    const { data } = await api.get<{
      unreadCount: number;
      notifications: NotificationItem[];
    }>('/notifications');
    return data;
  },
  markRead: async (id: string) => {
    const { data } = await api.patch<{ notification: NotificationItem }>(
      `/notifications/${id}/read`
    );
    return data.notification;
  },
  markAllRead: async () => {
    const { data } = await api.patch<{ message: string }>('/notifications/read-all');
    return data;
  },
};

export const settingsApi = {
  get: async () => {
    const { data } = await api.get<{
      settings: User;
      exchangeRateSource: string;
      exchangeRates: Record<string, number>;
    }>('/settings');
    return data;
  },
  update: async (payload: {
    name?: string;
    email?: string;
    workspaceName?: string;
    defaultCurrency?: string;
    dateFormat?: string;
    themePreference?: string;
    currentPassword?: string;
    newPassword?: string;
  }) => {
    const { data } = await api.put<{ settings: User }>('/settings', payload);
    return data.settings;
  },
  exportCsv: async () => {
    const response = await api.get('/settings/export/csv', { responseType: 'blob' });
    return response.data as Blob;
  },
  exportReport: async () => {
    const response = await api.get('/settings/export/report', { responseType: 'blob' });
    return response.data as Blob;
  },
  deleteAccount: async () => {
    const { data } = await api.delete<{ message: string }>('/settings/account');
    return data;
  },
};
