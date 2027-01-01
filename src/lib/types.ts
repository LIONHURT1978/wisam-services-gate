import type { Timestamp } from 'firebase/firestore';

export type Language = 'ar' | 'en';
export type ThemeMode = 'light' | 'dark';
export type UserRole = 'user' | 'admin' | 'super_admin';
export type PlanId = 'free' | 'personal' | 'pro' | 'business';
export type PaymentMethod = 'zaincash' | 'mastercard' | 'fastpay' | 'fib' | 'qicard' | 'manual';
export type AccountType = 'individual' | 'student' | 'employee' | 'business' | 'enterprise';

export type HubId =
  | 'overview'
  | 'documents'
  | 'ai'
  | 'accounting'
  | 'design'
  | 'hr'
  | 'education'
  | 'marketing'
  | 'daily'
  | 'personal'
  | 'storage'
  | 'subscriptions'
  | 'support'
  | 'profile'
  | 'about'
  | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  phone?: string;
  city?: string;
  accountType?: AccountType;
  role: UserRole;
  planId: PlanId;
  subscriptionStatus: 'active' | 'expired' | 'pending' | 'suspended';
  subscriptionStart?: string;
  subscriptionEnd?: string;
  aiCreditsRemaining: number;
  storageUsedBytes: number;
  language?: Language;
  theme?: ThemeMode;
  photoUrl?: string;
  isActive: boolean;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface SubscriptionPlan {
  id: PlanId | string;
  nameAr: string;
  nameEn: string;
  audienceAr: string;
  audienceEn: string;
  priceIqd: number;
  durationDays: number;
  aiCreditsMonthly: number;
  storageLimitMb: number;
  monthlyOperationsLimit: number;
  featuresAr: string[];
  featuresEn: string[];
  isActive: boolean;
  highlighted?: boolean;
}

export interface PaymentRecord {
  id: string;
  userId: string;
  userEmail: string;
  userName?: string;
  planId: PlanId;
  amountIqd: number;
  method: PaymentMethod;
  referenceNumber?: string;
  receiptNote?: string;
  receiptPreviewName?: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export type WorkspaceModule =
  | 'accounting'
  | 'hr'
  | 'education'
  | 'marketing'
  | 'storage'
  | 'folder'
  | 'design'
  | 'ai_history'
  | 'usage'
  | 'invoice'
  | 'notification';

export interface WorkspaceRecord {
  id: string;
  ownerId: string;
  module: WorkspaceModule;
  category: string;
  title: string;
  amount?: number;
  status?: string;
  payload?: Record<string, unknown>;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userEmail: string;
  userName?: string;
  subject: string;
  category: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  adminReply?: string;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface ServiceDefinition {
  id: string;
  hubId: HubId;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  minPlan: PlanId;
  creditCost?: number;
  isActive: boolean;
}

export interface HubDefinition {
  id: HubId;
  index: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  image?: string;
  toolsCount: number;
}

export interface SystemSetting {
  id: string;
  platformName: string;
  taglineAr: string;
  taglineEn: string;
  supportEmail: string;
  supportPhone: string;
  city: string;
  currency: string;
  aiModel: string;
  zainCashNumber?: string;
  masterCardNumber?: string;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorEmail?: string;
  action: string;
  targetId?: string;
  details?: string;
  createdAt?: Timestamp | unknown;
}

export const BOOTSTRAPPED_ADMIN_EMAIL = 'iipswisam@gmail.com';
