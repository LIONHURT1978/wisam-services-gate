import React, { useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Check, X, ShieldAlert, Save, RefreshCw } from 'lucide-react';
import { db } from '../../lib/firebase';
import { useApp } from '../../contexts/AppContext';
import { formatBytes, formatIqd } from '../../lib/exportUtils';
import type {
  AuditLog,
  PaymentRecord,
  SubscriptionPlan,
  SupportTicket,
  UserProfile,
} from '../../lib/types';

type AdminTab = 'overview' | 'users' | 'payments' | 'plans' | 'tickets' | 'settings' | 'logs';

export const AdminDashboardHub: React.FC = () => {
  const { isAdmin, firebaseUser, profile, plans, settings, isRtl, language, showToast, refreshPlans, refreshSettings } = useApp();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});
  const [editingPlans, setEditingPlans] = useState<SubscriptionPlan[]>(plans);
  const [formSettings, setFormSettings] = useState(settings);

  useEffect(() => {
    setEditingPlans(plans);
  }, [plans]);

  useEffect(() => {
    setFormSettings(settings);
  }, [settings]);

  const loadAll = async () => {
    if (!isAdmin) return;
    try {
      const [uSnap, pSnap, tSnap, lSnap] = await Promise.all([
        getDocs(query(collection(db, 'users'), limit(100))),
        getDocs(query(collection(db, 'payments'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'support_tickets'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'audit_logs'), orderBy('createdAt', 'desc'), limit(50))),
      ]);
      setUsers(uSnap.docs.map((d) => d.data() as UserProfile));
      setPayments(pSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) })));
      setTickets(tSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupportTicket, 'id'>) })));
      setLogs(lSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLog, 'id'>) })));
    } catch (err) {
      console.error('Admin load error:', err);
    }
  };

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  const recordAudit = async (action: string, targetId: string, details: string) => {
    if (!firebaseUser) return;
    await addDoc(collection(db, 'audit_logs'), {
      actorUid: firebaseUser.uid,
      actorEmail: profile?.email || '',
      action,
      targetId,
      details,
      createdAt: serverTimestamp(),
    }).catch(() => undefined);
  };

  if (!isAdmin) {
    return (
      <div className="p-10 rounded-2xl bg-white dark:bg-[#0F172A] border border-rose-200 dark:border-rose-900 text-center space-y-2">
        <ShieldAlert className="w-8 h-8 text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold">{isRtl ? 'وصول محظور' : 'Access Denied'}</h2>
        <p className="text-sm text-slate-500">
          {isRtl ? 'لوحة الإدارة مخصصة للمدراء المخولين فقط.' : 'Admin console is restricted to authorized administrators.'}
        </p>
      </div>
    );
  }

  const approvePayment = async (pay: PaymentRecord) => {
    const plan = plans.find((p) => p.id === pay.planId);
    const start = new Date();
    const end = new Date(Date.now() + (plan?.durationDays || 30) * 24 * 60 * 60 * 1000);
    await updateDoc(doc(db, 'payments', pay.id), {
      status: 'approved',
      rejectionReason: '',
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'users', pay.userId), {
      planId: pay.planId,
      subscriptionStatus: 'active',
      subscriptionStart: start.toISOString(),
      subscriptionEnd: end.toISOString(),
      aiCreditsRemaining: plan?.aiCreditsMonthly ?? 80,
      updatedAt: serverTimestamp(),
    });
    await recordAudit('approve_payment', pay.id, `Approved ${pay.planId} for ${pay.userEmail}`);
    await loadAll();
    showToast(isRtl ? 'تم قبول الدفع وتفعيل اشتراك المستخدم!' : 'Payment approved and subscription activated!', 'success');
  };

  const rejectPayment = async (pay: PaymentRecord) => {
    const reason = (rejectReasons[pay.id] || '').trim() || (isRtl ? 'لم يتم التحقق من الحوالة' : 'Payment unverified');
    await updateDoc(doc(db, 'payments', pay.id), {
      status: 'rejected',
      rejectionReason: reason,
      updatedAt: serverTimestamp(),
    });
    await recordAudit('reject_payment', pay.id, reason);
    await loadAll();
    showToast(isRtl ? 'تم رفض عملية الدفع مع حفظ السبب.' : 'Payment rejected with reason.', 'info');
  };

  const toggleUserActive = async (u: UserProfile) => {
    await updateDoc(doc(db, 'users', u.uid), {
      isActive: !u.isActive,
      subscriptionStatus: !u.isActive ? 'active' : 'suspended',
      updatedAt: serverTimestamp(),
    });
    await recordAudit('toggle_user_status', u.uid, `isActive=${!u.isActive}`);
    await loadAll();
  };

  const resetUserCredits = async (u: UserProfile) => {
    const plan = plans.find((p) => p.id === u.planId);
    await updateDoc(doc(db, 'users', u.uid), {
      aiCreditsRemaining: plan?.aiCreditsMonthly ?? 15,
      updatedAt: serverTimestamp(),
    });
    await recordAudit('reset_credits', u.uid, `Reset to ${plan?.aiCreditsMonthly ?? 15}`);
    await loadAll();
    showToast(isRtl ? 'تمت إعادة تعيين رصيد الذكاء للمستخدم.' : 'Credits reset.', 'success');
  };

  const savePlan = async (plan: SubscriptionPlan) => {
    await setDoc(doc(db, 'subscription_plans', plan.id), {
      id: plan.id,
      nameAr: plan.nameAr,
      nameEn: plan.nameEn,
      audienceAr: plan.audienceAr,
      audienceEn: plan.audienceEn,
      priceIqd: Number(plan.priceIqd),
      durationDays: Number(plan.durationDays),
      aiCreditsMonthly: Number(plan.aiCreditsMonthly),
      storageLimitMb: Number(plan.storageLimitMb),
      monthlyOperationsLimit: Number(plan.monthlyOperationsLimit),
      featuresAr: plan.featuresAr,
      featuresEn: plan.featuresEn,
      isActive: Boolean(plan.isActive),
      highlighted: Boolean(plan.highlighted),
    });
    await recordAudit('update_plan', plan.id, `Price: ${plan.priceIqd} IQD`);
    await refreshPlans();
    showToast(isRtl ? `تم حفظ الباقة ${plan.nameAr}` : `Saved ${plan.nameEn}`, 'success');
  };

  const replyTicket = async (t: SupportTicket, status: SupportTicket['status']) => {
    await updateDoc(doc(db, 'support_tickets', t.id), {
      adminReply: ticketReplies[t.id] ?? t.adminReply ?? '',
      status,
      updatedAt: serverTimestamp(),
    });
    await recordAudit('reply_ticket', t.id, `status=${status}`);
    await loadAll();
    showToast(isRtl ? 'تم تحديث التذكرة والرد.' : 'Ticket updated.', 'success');
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await setDoc(doc(db, 'system_settings', 'global'), formSettings);
    await recordAudit('update_settings', 'global', formSettings.platformName);
    await refreshSettings();
    showToast(isRtl ? 'تم حفظ الإعدادات العامة.' : 'Settings saved.', 'success');
  };

  const metrics = useMemo(() => {
    const paidSubs = users.filter((u) => u.planId !== 'free').length;
    const revenue = payments.filter((p) => p.status === 'approved').reduce((s, p) => s + Number(p.amountIqd || 0), 0);
    const pendingPay = payments.filter((p) => p.status === 'pending').length;
    const totalStorage = users.reduce((s, u) => s + Number(u.storageUsedBytes || 0), 0);
    return { paidSubs, revenue, pendingPay, totalStorage };
  }, [users, payments]);

  const filteredUsers = users.filter(
    (u) =>
      u.fullName.toLowerCase().includes(userSearch.trim().toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.trim().toLowerCase())
  );

  const tabs: { id: AdminTab; ar: string; en: string }[] = [
    { id: 'overview', ar: 'التقارير', en: 'Reports' },
    { id: 'users', ar: 'المستخدمون', en: 'Users' },
    { id: 'payments', ar: `المدفوعات (${metrics.pendingPay})`, en: `Payments (${metrics.pendingPay})` },
    { id: 'plans', ar: 'الباقات والأسعار', en: 'Plans & IQD' },
    { id: 'tickets', ar: 'الدعم الفني', en: 'Tickets' },
    { id: 'settings', ar: 'الإعدادات', en: 'Settings' },
    { id: 'logs', ar: 'سجل الإدارة', en: 'Audit Logs' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-950 dark:text-white">
            {isRtl ? 'لوحة الإدارة — Admin Dashboard' : 'Admin Console'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {isRtl ? 'إدارة المستخدمين، الاشتراكات، قبول/رفض المدفوعات، الباقات، والإعدادات العامة.' : 'Manage users, plans, payments, support tickets, and system settings.'}
          </p>
        </div>
        <button onClick={() => void loadAll()} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-medium cursor-pointer self-start">
          <RefreshCw className="w-3.5 h-3.5" /> {isRtl ? 'تحديث البيانات' : 'Refresh'}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap ${
              tab === t.id ? 'bg-blue-700 text-white border-blue-700' : 'bg-white dark:bg-[#0F172A] border-slate-200 dark:border-slate-800'
            }`}
          >
            {isRtl ? t.ar : t.en}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: isRtl ? 'إجمالي المستخدمين' : 'Total Users', val: String(users.length) },
            { label: isRtl ? 'المشتركون المدفوعون' : 'Paid Subscribers', val: String(metrics.paidSubs) },
            { label: isRtl ? 'الإيرادات المعتمدة' : 'Approved Revenue', val: formatIqd(metrics.revenue, language) },
            { label: isRtl ? 'إجمالي التخزين المستخدم' : 'Total Storage Used', val: formatBytes(metrics.totalStorage) },
          ].map((k, i) => (
            <div key={i} className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500">{k.label}</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-2">{k.val}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'users' && (
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-4">
          <input value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder={isRtl ? 'بحث بالاسم أو البريد...' : 'Search name or email...'} className="w-full max-w-sm px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <tr>
                  <th className="py-2 px-3 text-start">{isRtl ? 'المستخدم' : 'User'}</th>
                  <th className="py-2 px-3 text-start">{isRtl ? 'الباقة' : 'Plan'}</th>
                  <th className="py-2 px-3 text-start">{isRtl ? 'رصيد الذكاء' : 'AI Credits'}</th>
                  <th className="py-2 px-3 text-start">{isRtl ? 'الحالة' : 'Status'}</th>
                  <th className="py-2 px-3 text-end">{isRtl ? 'إجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.map((u) => (
                  <tr key={u.uid}>
                    <td className="py-3 px-3"><p className="font-medium">{u.fullName}</p><p className="text-xs text-slate-500">{u.email}</p></td>
                    <td className="py-3 px-3 text-xs font-mono">{u.planId}</td>
                    <td className="py-3 px-3 text-xs font-mono tabular-nums">{u.aiCreditsRemaining}</td>
                    <td className="py-3 px-3 text-xs">{u.isActive ? (isRtl ? 'نشط' : 'Active') : (isRtl ? 'معطل' : 'Suspended')}</td>
                    <td className="py-3 px-3 text-end whitespace-nowrap space-x-2 rtl:space-x-reverse">
                      <button onClick={() => void resetUserCredits(u)} className="text-xs text-blue-700 dark:text-indigo-400 hover:underline cursor-pointer">{isRtl ? 'إعادة الرصيد' : 'Reset'}</button>
                      <button onClick={() => void toggleUserActive(u)} className="text-xs text-rose-600 hover:underline cursor-pointer">{u.isActive ? (isRtl ? 'تعطيل' : 'Suspend') : (isRtl ? 'تفعيل' : 'Activate')}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'payments' && (
        <div className="space-y-3">
          {payments.length === 0 ? (
            <div className="p-10 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500">
              {isRtl ? 'لا توجد طلبات دفع حالياً.' : 'No payment requests yet.'}
            </div>
          ) : (
            payments.map((pay) => (
              <div key={pay.id} className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold">{pay.userEmail} · {pay.planId.toUpperCase()} · {formatIqd(pay.amountIqd, language)}</p>
                  <p className="text-xs text-slate-500 mt-1">{pay.method} · {isRtl ? 'المرجع:' : 'Ref:'} {pay.referenceNumber || '—'} · {pay.status}</p>
                  {pay.receiptNote && <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{pay.receiptNote}</p>}
                </div>
                {pay.status === 'pending' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      value={rejectReasons[pay.id] || ''}
                      onChange={(e) => setRejectReasons((p) => ({ ...p, [pay.id]: e.target.value }))}
                      placeholder={isRtl ? 'سبب الرفض (إن وجد)' : 'Rejection reason'}
                      className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
                    />
                    <button onClick={() => void approvePayment(pay)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer">
                      <Check className="w-3.5 h-3.5" /> {isRtl ? 'قبول وتفعيل' : 'Approve'}
                    </button>
                    <button onClick={() => void rejectPayment(pay)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer">
                      <X className="w-3.5 h-3.5" /> {isRtl ? 'رفض' : 'Reject'}
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'plans' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {editingPlans.map((pl, idx) => (
            <div key={pl.id} className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold">{pl.nameAr} ({pl.id})</h3>
                <label className="text-xs inline-flex items-center gap-1.5">
                  <input type="checkbox" checked={pl.isActive} onChange={(e) => setEditingPlans((prev) => prev.map((x, i) => (i === idx ? { ...x, isActive: e.target.checked } : x)))} />
                  <span>{isRtl ? 'مفعّلة' : 'Active'}</span>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div><label className="block mb-1">{isRtl ? 'السعر (د.ع)' : 'Price (IQD)'}</label><input type="number" value={pl.priceIqd} onChange={(e) => setEditingPlans((prev) => prev.map((x, i) => (i === idx ? { ...x, priceIqd: Number(e.target.value) } : x)))} className="w-full px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono" /></div>
                <div><label className="block mb-1">{isRtl ? 'رصيد الذكاء' : 'AI Credits'}</label><input type="number" value={pl.aiCreditsMonthly} onChange={(e) => setEditingPlans((prev) => prev.map((x, i) => (i === idx ? { ...x, aiCreditsMonthly: Number(e.target.value) } : x)))} className="w-full px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono" /></div>
                <div><label className="block mb-1">{isRtl ? 'التخزين (MB)' : 'Storage (MB)'}</label><input type="number" value={pl.storageLimitMb} onChange={(e) => setEditingPlans((prev) => prev.map((x, i) => (i === idx ? { ...x, storageLimitMb: Number(e.target.value) } : x)))} className="w-full px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono" /></div>
                <div><label className="block mb-1">{isRtl ? 'المدة (أيام)' : 'Days'}</label><input type="number" value={pl.durationDays} onChange={(e) => setEditingPlans((prev) => prev.map((x, i) => (i === idx ? { ...x, durationDays: Number(e.target.value) } : x)))} className="w-full px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono" /></div>
              </div>
              <button onClick={() => void savePlan(pl)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer">
                <Save className="w-3.5 h-3.5" /> {isRtl ? 'حفظ الباقة' : 'Save Plan'}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'tickets' && (
        <div className="space-y-3">
          {tickets.map((t) => (
            <div key={t.id} className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold">{t.subject} — {t.userEmail}</h3>
                <span className="text-xs text-slate-500">{t.status}</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{t.message}</p>
              <div className="flex flex-col sm:flex-row gap-2 pt-2">
                <input value={ticketReplies[t.id] ?? t.adminReply ?? ''} onChange={(e) => setTicketReplies((p) => ({ ...p, [t.id]: e.target.value }))} placeholder={isRtl ? 'اكتب رد الإدارة...' : 'Admin reply...'} className="flex-1 px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs" />
                <button onClick={() => void replyTicket(t, 'resolved')} className="px-3 py-1.5 rounded bg-blue-700 text-white text-xs font-semibold cursor-pointer">{isRtl ? 'إرسال وحل التذكرة' : 'Reply & Resolve'}</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'settings' && (
        <form onSubmit={(e) => void saveSettings(e)} className="p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 max-w-xl space-y-3">
          <h2 className="text-base font-bold">{isRtl ? 'الإعدادات العامة للمنصة' : 'Global Platform Settings'}</h2>
          <input value={formSettings.platformName} onChange={(e) => setFormSettings((p) => ({ ...p, platformName: e.target.value }))} placeholder="Platform Name" className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          <input value={formSettings.taglineAr} onChange={(e) => setFormSettings((p) => ({ ...p, taglineAr: e.target.value }))} placeholder="الشعار بالعربية" className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          <input value={formSettings.supportEmail} onChange={(e) => setFormSettings((p) => ({ ...p, supportEmail: e.target.value }))} placeholder="Support Email" className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          <input value={formSettings.supportPhone} onChange={(e) => setFormSettings((p) => ({ ...p, supportPhone: e.target.value }))} placeholder="Support Phone" className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          <div className="pt-4 mt-2 border-t border-slate-200 dark:border-slate-700 space-y-3">
            <h3 className="text-sm font-bold">{isRtl ? 'طرق الدفع المعتمدة' : 'Accepted Payment Methods'}</h3>
            <div>
              <label className="block text-xs mb-1">{isRtl ? 'رقم حساب زين كاش' : 'ZainCash account number'}</label>
              <input dir="ltr" inputMode="numeric" value={formSettings.zainCashNumber || ''} onChange={(e) => setFormSettings((p) => ({ ...p, zainCashNumber: e.target.value.replace(/[^0-9]/g, '').slice(0, 15) }))} placeholder="07812636447" className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs mb-1">{isRtl ? 'رقم حساب ماستر كارد (10 أو 12 رقماً)' : 'Mastercard account number (10 or 12 digits)'}</label>
              <input dir="ltr" inputMode="numeric" value={formSettings.masterCardNumber || ''} onChange={(e) => setFormSettings((p) => ({ ...p, masterCardNumber: e.target.value.replace(/[^0-9]/g, '').slice(0, 12) }))} placeholder="10 or 12 digits" maxLength={12} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono" />
              <p className="text-[11px] text-slate-500 mt-1">{isRtl ? 'تظهر الطريقة للمستخدم فقط عند إدخال 10 أو 12 رقماً.' : 'Shown to users only when 10 or 12 digits are entered.'}</p>
            </div>
          </div>
          <button type="submit" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer">
            <Save className="w-4 h-4" /> {isRtl ? 'حفظ الإعدادات' : 'Save Settings'}
          </button>
        </form>
      )}

      {tab === 'logs' && (
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {logs.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">{isRtl ? 'لا توجد عمليات مسجلة بعد.' : 'No audit logs yet.'}</p>
          ) : (
            logs.map((l) => (
              <div key={l.id} className="py-2.5 text-xs flex justify-between gap-4">
                <span><strong>{l.action}</strong> — {l.details}</span>
                <span className="text-slate-400 font-mono">{l.actorEmail}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
