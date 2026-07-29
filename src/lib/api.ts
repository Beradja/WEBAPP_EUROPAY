const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('europay_token');
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const body = isJson ? await res.json() : null;

  if (!res.ok) {
    throw new ApiError(body?.error || 'Something went wrong. Please try again.', res.status);
  }
  return body as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, data?: unknown) =>
    request<T>(path, { method: 'POST', body: data ? JSON.stringify(data) : undefined }),
  patch: <T>(path: string, data?: unknown) =>
    request<T>(path, { method: 'PATCH', body: data ? JSON.stringify(data) : undefined }),
};

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar: string;
  balance: number;
  currency: string;
  level: string;
  points: number;
  score: number;
  verified: boolean;
  referralCode?: string;
  settings?: { theme: string; biometric: boolean; notifications: boolean; language: string; currency: string };
};

export type Transaction = {
  id: string;
  type: 'payment' | 'receive' | 'transfer_in' | 'transfer_out';
  amount: number;
  desc: string;
  icon: string;
  status: string;
  date: string;
};

export type Card = {
  id: string;
  type: 'virtual' | 'physical';
  color: 'graphite' | 'sunset' | 'forest';
  label: string;
  last4: string;
  frozen: boolean;
};

export type ChatThread = { id: string; name: string; avatar: string; lastMsg: string; time: string | null };
export type ChatMessage = { id: string; sender: 'me' | 'them'; body: string; time: string };

export type LinkedAccount = { id: string; bank: string; icon: string; last4: string; balance: number };
export type MerchantCharge = {
  id: string;
  amount: number;
  note: string | null;
  status: 'pending' | 'completed' | 'cancelled';
  createdAt: string;
};
export type ActivityItem = {
  id: string;
  a: string;
  b: string;
  emoji: string;
  note: string;
  time: string;
  myReaction: string | null;
};
export type Offer = { id: string; brand: string; icon: string; pct: number; desc: string; claimed: boolean };

export type UserSettings = { theme: 'light' | 'dark' | 'system'; biometric: boolean; notifications: boolean; language: string; currency: string };
export type PayLaterSummary = { limit: number; used: number; available: number; score: number };
export type PayLaterCharge = { id: string; amount: number; desc: string; status: 'open' | 'repaid'; createdAt: string };
export type P2PListing = { id: string; amount: number; price: number; currency: string; paymentMethod: string; status: string; isMine: boolean; sellerName?: string; createdAt: string };
export type InsurancePlan = { id: string; name: string; premium: number; coverage: string };
export type InsurancePolicy = { id: string; plan: string; premium: number; coverage: string; status: string; createdAt: string };
export type RedPacket = { id: string; code: string; total: number; slots: number; slotsClaimed: number; message: string | null; createdAt: string };
export type RewardsData = { points: number; level: string; catalog: { id: string; label: string; cost: number; icon: string }[]; nextLevel: { name: string; pointsNeeded: number } | null };
export type ReferralData = { code: string; referredCount: number; referred: { name: string; joinedAt: string }[]; rewardPerReferral: { referrer: number; referee: number } };
export type CreditScoreData = { score: number; band: string; max: number; factors: { label: string; impact: string; desc: string }[] };
export type NotificationItem = { id: string; title: string; body: string; icon: string; read: boolean; createdAt: string };
export type LifestyleCategory = 'recharge' | 'transport' | 'food' | 'hotels' | 'flights' | 'health' | 'ride' | 'shopping';
