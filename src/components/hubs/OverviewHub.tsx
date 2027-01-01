import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
} from 'firebase/firestore';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
  FileText,
  Sparkles,
  Calculator,
  Palette,
  Users,
  GraduationCap,
  Megaphone,
  Wrench,
  UserCheck,
  FolderArchive,
} from 'lucide-react';
import { db } from '../../lib/firebase';
import { useApp } from '../../contexts/AppContext';
import { SERVICE_HUBS } from '../../lib/catalog';
import { formatBytes, formatIqd } from '../../lib/exportUtils';
import type { HubId, WorkspaceRecord } from '../../lib/types';

const ICONS: Record<string, React.FC<{ className?: string }>> = {
  documents: FileText,
  ai: Sparkles,
  accounting: Calculator,
  design: Palette,
  hr: Users,
  education: GraduationCap,
  marketing: Megaphone,
  daily: Wrench,
  personal: UserCheck,
  storage: FolderArchive,
};

export const OverviewHub: React.FC = () => {
  const { firebaseUser, profile, currentPlan, isRtl, language, setActiveHub } = useApp();
  const [records, setRecords] = useState<WorkspaceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  useEffect(() => {
    if (!firebaseUser) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const q = query(
          collection(db, 'users', firebaseUser.uid, 'records'),
          orderBy('createdAt', 'desc'),
          limit(100)
        );
        const snap = await getDocs(q);
        if (active) {
          setRecords(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WorkspaceRecord, 'id'>) })));
        }
      } catch {
        // empty state
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [firebaseUser]);

  const storageLimitBytes = currentPlan.storageLimitMb * 1024 * 1024;
  const storagePct = Math.min(100, Math.round(((profile?.storageUsedBytes || 0) / Math.max(1, storageLimitBytes)) * 100));
  const aiPct = Math.min(
    100,
    Math.round(((profile?.aiCreditsRemaining || 0) / Math.max(1, currentPlan.aiCreditsMonthly)) * 100)
  );

  const moduleBreakdown = useMemo(() => {
    const counts: Record<string, number> = {
      documents: 0,
      ai: 0,
      accounting: 0,
      design: 0,
      hr: 0,
      education: 0,
      marketing: 0,
      storage: 0,
    };
    for (const r of records) {
      if (r.module === 'ai_history' || (r.module === 'usage' && r.category === 'ai')) counts.ai += 1;
      else if (r.module === 'usage' && r.category === 'documents') counts.documents += 1;
      else if (r.module === 'accounting') counts.accounting += 1;
      else if (r.module === 'design') counts.design += 1;
      else if (r.module === 'hr') counts.hr += 1;
      else if (r.module === 'education') counts.education += 1;
      else if (r.module === 'marketing') counts.marketing += 1;
      else if (r.module === 'storage' || r.module === 'folder') counts.storage += 1;
    }
    return [
      { name: isRtl ? 'ملفات' : 'Docs', count: counts.documents },
      { name: isRtl ? 'ذكاء' : 'AI', count: counts.ai },
      { name: isRtl ? 'محاسبة' : 'Acc', count: counts.accounting },
      { name: isRtl ? 'تصميم' : 'Design', count: counts.design },
      { name: isRtl ? 'موظفين' : 'HR', count: counts.hr },
      { name: isRtl ? 'تعليم' : 'Edu', count: counts.education },
      { name: isRtl ? 'تسويق' : 'Mkt', count: counts.marketing },
      { name: isRtl ? 'تخزين' : 'Files', count: counts.storage },
    ];
  }, [records, isRtl]);

  const showWarning =
    (profile?.aiCreditsRemaining ?? 0) <= 5 || profile?.subscriptionStatus === 'expired';

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-950 dark:text-white">
            {isRtl ? `مرحباً، ${profile?.fullName || 'بك'}` : `Welcome, ${profile?.fullName || 'User'}`}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isRtl
              ? 'ملخص استهلاك حسابك، باقتك الحالية، والوصول السريع إلى مراكز الخدمات العشرة.'
              : 'Your account usage summary, active plan, and quick access to all 10 service hubs.'}
          </p>
        </div>
        <button
          onClick={() => setActiveHub('subscriptions')}
          className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium transition-colors self-start sm:self-auto cursor-pointer whitespace-nowrap"
        >
          {isRtl ? 'إدارة الاشتراك والترقية' : 'Manage Subscription'}
        </button>
      </div>

      {showWarning && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                {profile?.subscriptionStatus === 'expired'
                  ? isRtl
                    ? 'انتهى اشتراكك الحالي'
                    : 'Your subscription has expired'
                  : isRtl
                    ? 'رصيد الذكاء الاصطناعي منخفض'
                    : 'Your AI credit balance is low'}
              </p>
              <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                {isRtl
                  ? 'يمكنك تجديد أو ترقية باقتك لمواصلة استخدام جميع الأدوات دون انقطاع.'
                  : 'Renew or upgrade your plan to continue using all tools without interruption.'}
              </p>
            </div>
          </div>
          <button
            onClick={() => setActiveHub('subscriptions')}
            className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
          >
            {isRtl ? 'ترقية الآن' : 'Upgrade'}
          </button>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">{isRtl ? 'الباقة الحالية' : 'Current Plan'}</p>
          <p className="text-xl font-bold text-slate-950 dark:text-white mt-1">
            {isRtl ? currentPlan.nameAr : currentPlan.nameEn}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
            {currentPlan.priceIqd === 0 ? (isRtl ? 'مجاني' : 'Free') : `${formatIqd(currentPlan.priceIqd, language)} / ${isRtl ? 'شهر' : 'mo'}`}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">{isRtl ? 'رصيد الذكاء الاصطناعي' : 'AI Credits Remaining'}</p>
          <p className="text-xl font-bold font-mono tabular-nums text-blue-700 dark:text-indigo-400 mt-1">
            {profile?.aiCreditsRemaining ?? 0} <span className="text-xs font-normal text-slate-400">/ {currentPlan.aiCreditsMonthly}</span>
          </p>
          <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 mt-2.5 overflow-hidden">
            <div className="h-full bg-blue-700 dark:bg-indigo-500 rounded-full" style={{ width: `${aiPct}%` }} />
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">{isRtl ? 'المساحة المستخدمة' : 'Storage Used'}</p>
          <p className="text-xl font-bold font-mono tabular-nums text-slate-950 dark:text-white mt-1">
            {formatBytes(profile?.storageUsedBytes || 0)}
          </p>
          <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 mt-2.5 overflow-hidden">
            <div className="h-full bg-violet-600 rounded-full" style={{ width: `${storagePct}%` }} />
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">{isRtl ? 'السجلات والعمليات المحفوظة' : 'Saved Records & Ops'}</p>
          <p className="text-xl font-bold font-mono tabular-nums text-slate-950 dark:text-white mt-1">
            {loading ? '—' : records.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {isRtl ? `الحد الشهري: ${currentPlan.monthlyOperationsLimit.toLocaleString()}` : `Limit: ${currentPlan.monthlyOperationsLimit.toLocaleString()}`}
          </p>
        </div>
      </div>

      {/* Analytics + Recent Records */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-950 dark:text-white mb-1">
            {isRtl ? 'نشاط حسابك حسب المركز' : 'Activity by Service Hub'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            {isRtl ? 'بيانات حية من سجلات حسابك المعزولة' : 'Live counts from your isolated workspace records'}
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={moduleBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                    borderRadius: 8,
                    color: '#F8FAFC',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" fill="#1D4ED8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 p-6 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 flex flex-col">
          <h2 className="text-base font-bold text-slate-950 dark:text-white mb-4">
            {isRtl ? 'أحدث العمليات والسجلات' : 'Recent Activity'}
          </h2>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-11 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : records.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                {isRtl
                  ? 'لا توجد عمليات بعد. ابدأ باستخدام أحد مراكز الخدمات لعرض سجلاتك هنا.'
                  : 'No records yet. Open any hub to start creating real documents or entries.'}
              </p>
              <button
                onClick={() => setActiveHub('ai')}
                className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
              >
                {isRtl ? 'جرّب المساعد الذكي الآن' : 'Try AI Studio'}
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 overflow-y-auto max-h-64">
              {records.slice(0, 8).map((rec) => (
                <li key={rec.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{rec.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {rec.module} · {rec.category}
                    </p>
                  </div>
                  {typeof rec.amount === 'number' && (
                    <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                      {rec.amount.toLocaleString()}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Quick Launch All 10 Hubs */}
      <div>
        <h2 className="text-base font-bold text-slate-950 dark:text-white mb-4">
          {isRtl ? 'الوصول السريع إلى مراكز الخدمات' : 'Quick Access to All Hubs'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {SERVICE_HUBS.map((hub) => {
            const Icon = ICONS[hub.id] || FileText;
            return (
              <button
                key={hub.id}
                onClick={() => setActiveHub(hub.id as HubId)}
                className="p-4 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 hover:border-blue-600/60 text-start transition-colors flex flex-col justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <Icon className="w-4 h-4 text-blue-700 dark:text-indigo-400" />
                  <ArrowIcon className="w-3.5 h-3.5 text-slate-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {isRtl ? hub.nameAr : hub.nameEn}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {hub.toolsCount} {isRtl ? 'أداة' : 'tools'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
