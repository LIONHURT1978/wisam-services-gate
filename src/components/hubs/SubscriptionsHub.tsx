import React, { useEffect, useState } from 'react';
import { addDoc, collection, getDocs, limit, orderBy, query, serverTimestamp, where } from 'firebase/firestore';
import { Check, CreditCard, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { db } from '../../lib/firebase';
import { useApp } from '../../contexts/AppContext';
import { formatIqd } from '../../lib/exportUtils';
import type { PaymentMethod, PaymentRecord, PlanId, SubscriptionPlan } from '../../lib/types';

export const SubscriptionsHub: React.FC = () => {
  const { firebaseUser, profile, plans, currentPlan, settings, isRtl, language, showToast } = useApp();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [method, setMethod] = useState<PaymentMethod>('zaincash');
  const availableMethods: { id: PaymentMethod; labelAr: string; labelEn: string; accountNumber: string }[] = [
    { id: 'zaincash', labelAr: 'زين كاش', labelEn: 'ZainCash', accountNumber: settings.zainCashNumber || '' },
    { id: 'mastercard', labelAr: 'ماستر كارد', labelEn: 'Mastercard', accountNumber: settings.masterCardNumber || '' },
  ].filter((m) => m.accountNumber && (m.id !== 'mastercard' || /^\\d{10}(?:\\d{2})?$/.test(m.accountNumber)));
  const [referenceNumber, setReferenceNumber] = useState('');
  const [receiptNote, setReceiptNote] = useState('');
  const [receiptName, setReceiptName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadPayments = async () => {
    if (!firebaseUser) return;
    try {
      const q = query(
        collection(db, 'payments'),
        where('userId', '==', firebaseUser.uid),
        orderBy('createdAt', 'desc'),
        limit(50)
      );
      const snap = await getDocs(q);
      setPayments(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) })));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadPayments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseUser]);

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile || !selectedPlan) return;
    if (availableMethods.length === 0) {
      showToast(isRtl ? 'لا توجد طريقة دفع مهيأة. يرجى التواصل مع الإدارة.' : 'No payment method is configured.', 'error');
      return;
    }
    const selectedMethod = availableMethods.some((m) => m.id === method) ? method : availableMethods[0].id;
    if (referenceNumber.trim().length < 3) {
      showToast(isRtl ? 'يرجى إدخال رقم العملية أو المرجع.' : 'Please enter transaction reference number.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await addDoc(collection(db, 'payments'), {
        userId: firebaseUser.uid,
        userEmail: profile.email,
        userName: profile.fullName,
        planId: selectedPlan.id as PlanId,
        amountIqd: selectedPlan.priceIqd,
        method: selectedMethod,
        referenceNumber: referenceNumber.trim(),
        receiptNote: receiptNote.trim(),
        receiptPreviewName: receiptName,
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      setSelectedPlan(null);
      setReferenceNumber('');
      setReceiptNote('');
      setReceiptName('');
      await loadPayments();
      showToast(
        isRtl
          ? 'تم إرسال طلب الدفع بنجاح. حالته الآن "قيد المراجعة" ولن يُفعّل إلا بعد تحقق الإدارة.'
          : 'Payment request submitted as pending admin verification.',
        'success'
      );
    } catch {
      showToast(isRtl ? 'تعذر إرسال طلب الدفع.' : 'Failed to submit payment request.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-2xl font-bold text-slate-950 dark:text-white">
          {isRtl ? 'الاشتراكات والمدفوعات' : 'Subscriptions & Payments'}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {isRtl
            ? 'باقتك الحالية وطرق الدفع المعتمدة في العراق. لا تُعد أي عملية مدفوعة قبل مراجعة الإدارة.'
            : 'Manage your plan and IQD payments. All requests remain pending until verified.'}
        </p>
      </div>

      {/* Active Subscription Banner */}
      <div className="p-6 rounded-2xl bg-slate-950 text-white border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-indigo-300 mb-1">{isRtl ? 'باقتك الحالية' : 'Active Subscription'}</p>
          <h2 className="text-xl font-bold">
            {isRtl ? currentPlan.nameAr : currentPlan.nameEn} —{' '}
            <span className="font-mono tabular-nums">
              {currentPlan.priceIqd === 0 ? (isRtl ? 'مجاني' : 'Free') : formatIqd(currentPlan.priceIqd, language)}
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {isRtl ? 'الحالة:' : 'Status:'} {profile?.subscriptionStatus || 'active'} ·{' '}
            {isRtl ? 'رصيد الذكاء:' : 'AI Credits:'} {profile?.aiCreditsRemaining ?? 0}
            {profile?.subscriptionEnd ? ` · ${isRtl ? 'ينتهي:' : 'Ends:'} ${profile.subscriptionEnd.slice(0, 10)}` : ''}
          </p>
        </div>
        <CreditCard className="w-8 h-8 text-indigo-400 shrink-0" />
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {plans.filter((p) => p.isActive).map((plan) => {
          const isCurrent = plan.id === profile?.planId;
          return (
            <div
              key={plan.id}
              className={`p-5 rounded-2xl border flex flex-col justify-between ${
                plan.highlighted
                  ? 'bg-white dark:bg-[#0F172A] border-blue-600'
                  : 'bg-white dark:bg-[#0F172A] border-slate-200 dark:border-slate-800'
              }`}
            >
              <div>
                <h3 className="text-base font-bold">{isRtl ? plan.nameAr : plan.nameEn}</h3>
                <p className="text-2xl font-bold font-mono tabular-nums mt-2 text-blue-700 dark:text-indigo-400">
                  {plan.priceIqd === 0 ? (isRtl ? 'مجاني' : 'Free') : formatIqd(plan.priceIqd, language)}
                </p>
                <p className="text-xs text-slate-500 mt-1 mb-4">{isRtl ? plan.audienceAr : plan.audienceEn}</p>
                <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 mb-6">
                  {(isRtl ? plan.featuresAr : plan.featuresEn).map((f, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-blue-700 dark:text-indigo-400 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              {plan.priceIqd === 0 ? (
                <div className="text-center text-xs text-slate-400 py-2">
                  {isCurrent ? (isRtl ? 'باقتك الحالية' : 'Current Plan') : isRtl ? 'الباقة الأساسية' : 'Base Tier'}
                </div>
              ) : (
                <button
                  onClick={() => setSelectedPlan(plan)}
                  className="w-full py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                >
                  {isCurrent ? (isRtl ? 'تجديد الباقة' : 'Renew Plan') : isRtl ? 'طلب الترقية' : 'Upgrade Plan'}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Checkout Modal */}
      {selectedPlan && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleSubmitPayment(e)}
            className="max-w-md w-full p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-bold">
              {isRtl ? `طلب اشتراك: ${selectedPlan.nameAr}` : `Subscribe: ${selectedPlan.nameEn}`}
            </h3>
            <p className="text-sm font-mono font-bold text-blue-700 dark:text-indigo-400">
              {formatIqd(selectedPlan.priceIqd, language)} / {selectedPlan.durationDays} {isRtl ? 'يوماً' : 'days'}
            </p>
            <div>
              <label className="block text-xs font-medium mb-1">{isRtl ? 'طريقة الدفع' : 'Payment Method'}</label>
              {availableMethods.length === 0 ? (
                <p className="text-xs text-rose-600">{isRtl ? 'لا توجد طريقة دفع مهيأة حالياً. يرجى التواصل مع الإدارة.' : 'No payment method is configured. Please contact support.'}</p>
              ) : (
                <>
                  <select
                    value={availableMethods.some((m) => m.id === method) ? method : availableMethods[0].id}
                    onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    {availableMethods.map((m) => (
                      <option key={m.id} value={m.id}>{isRtl ? m.labelAr : m.labelEn}</option>
                    ))}
                  </select>
                  <div className="mt-2 rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/30 p-3">
                    <p className="text-xs text-slate-600 dark:text-slate-300">{isRtl ? 'حوّل مبلغ الاشتراك إلى الرقم التالي:' : 'Transfer the subscription amount to:'}</p>
                    <p dir="ltr" className="mt-1 text-base font-bold font-mono tracking-wide text-blue-800 dark:text-blue-300">{availableMethods.find((m) => m.id === method)?.accountNumber || availableMethods[0].accountNumber}</p>
                  </div>
                </>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{isRtl ? 'رقم العملية / المرجع' : 'Transaction Reference'}</label>
              <input
                required
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="TXN-987654321"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{isRtl ? 'ملاحظات أو رقم المحول' : 'Transfer Note'}</label>
              <input
                value={receiptNote}
                onChange={(e) => setReceiptNote(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{isRtl ? 'إرفاق صورة إثبات الدفع (اسم الملف)' : 'Receipt Proof (optional)'}</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setReceiptName(e.target.files?.[0]?.name || '')}
                className="w-full text-xs"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
              >
                {submitting ? (isRtl ? 'جارٍ الإرسال...' : 'Submitting...') : isRtl ? 'إرسال للمراجعة' : 'Submit for Review'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm cursor-pointer"
              >
                {isRtl ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Payment History */}
      <div className="p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
        <h2 className="text-base font-bold mb-4">{isRtl ? 'سجل المدفوعات والفواتير' : 'Payment History'}</h2>
        {payments.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">{isRtl ? 'لا توجد عمليات دفع بعد.' : 'No payment records yet.'}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 text-xs">
                <tr>
                  <th className="py-2.5 px-3 text-start">{isRtl ? 'الباقة' : 'Plan'}</th>
                  <th className="py-2.5 px-3 text-start">{isRtl ? 'المبلغ' : 'Amount'}</th>
                  <th className="py-2.5 px-3 text-start">{isRtl ? 'الطريقة' : 'Method'}</th>
                  <th className="py-2.5 px-3 text-start">{isRtl ? 'المرجع' : 'Reference'}</th>
                  <th className="py-2.5 px-3 text-start">{isRtl ? 'الحالة' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {payments.map((pay) => (
                  <tr key={pay.id}>
                    <td className="py-3 px-3 font-medium">{pay.planId}</td>
                    <td className="py-3 px-3 font-mono tabular-nums">{formatIqd(pay.amountIqd, language)}</td>
                    <td className="py-3 px-3 text-xs">{pay.method}</td>
                    <td className="py-3 px-3 font-mono text-xs">{pay.referenceNumber || '—'}</td>
                    <td className="py-3 px-3 text-xs">
                      <span className="inline-flex items-center gap-1">
                        {pay.status === 'approved' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                        {pay.status === 'pending' && <Clock className="w-3.5 h-3.5 text-amber-500" />}
                        {pay.status === 'rejected' && <XCircle className="w-3.5 h-3.5 text-rose-500" />}
                        <span>
                          {pay.status === 'approved'
                            ? isRtl ? 'مقبول ومدفوع' : 'Approved'
                            : pay.status === 'rejected'
                              ? `${isRtl ? 'مرفوض' : 'Rejected'}${pay.rejectionReason ? `: ${pay.rejectionReason}` : ''}`
                              : isRtl ? 'قيد المراجعة' : 'Pending'}
                        </span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
