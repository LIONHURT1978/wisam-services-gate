import React, { useEffect, useState } from 'react';
import { addDoc, collection, getDocs, limit, orderBy, query, serverTimestamp, where } from 'firebase/firestore';
import { Send } from 'lucide-react';
import { db } from '../../lib/firebase';
import { useApp } from '../../contexts/AppContext';
import { FAQ_ITEMS } from '../../lib/catalog';
import type { SupportTicket } from '../../lib/types';

export const SupportHub: React.FC = () => {
  const { firebaseUser, profile, isRtl, showToast } = useApp();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('technical');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    if (!firebaseUser) return;
    try {
      const q = query(
        collection(db, 'support_tickets'),
        where('userId', '==', firebaseUser.uid),
        orderBy('createdAt', 'desc'),
        limit(30)
      );
      const snap = await getDocs(q);
      setTickets(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupportTicket, 'id'>) })));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile || !subject.trim() || message.trim().length < 5) return;
    setSubmitting(true);
    try {
      await addDoc(collection(db, 'support_tickets'), {
        userId: firebaseUser.uid,
        userEmail: profile.email,
        userName: profile.fullName,
        subject: subject.trim(),
        category,
        message: message.trim(),
        status: 'open',
        createdAt: serverTimestamp(),
      });
      setSubject('');
      setMessage('');
      await load();
      showToast(isRtl ? 'تم إرسال تذكرة الدعم بنجاح.' : 'Support ticket submitted.', 'success');
    } catch {
      showToast(isRtl ? 'تعذر إرسال التذكرة.' : 'Failed to submit ticket.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950 dark:text-white">
          {isRtl ? 'مركز الدعم الفني' : 'Support Center'}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {isRtl ? 'أرسل تذكرة دعم وتابع حالة الطلب وردود الإدارة.' : 'Submit tickets and track status and replies.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={(e) => void handleSubmit(e)} className="lg:col-span-5 p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="text-base font-bold">{isRtl ? 'فتح تذكرة جديدة' : 'New Ticket'}</h2>
          <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={isRtl ? 'عنوان المشكلة' : 'Subject'} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
            <option value="technical">{isRtl ? 'مشكلة تقنية' : 'Technical'}</option>
            <option value="billing">{isRtl ? 'الاشتراكات والمدفوعات' : 'Billing & Payments'}</option>
            <option value="ai">{isRtl ? 'الذكاء الاصطناعي' : 'AI Studio'}</option>
            <option value="feature">{isRtl ? 'اقتراح خدمة جديدة' : 'Feature Request'}</option>
          </select>
          <textarea required rows={5} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={isRtl ? 'اشرح التفاصيل...' : 'Describe the issue...'} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          <button disabled={submitting} type="submit" className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer">
            <Send className="w-4 h-4" /> {isRtl ? 'إرسال التذكرة' : 'Submit Ticket'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          <div className="p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="text-base font-bold">{isRtl ? 'تذاكرك السابقة' : 'Your Tickets'}</h2>
            {tickets.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">{isRtl ? 'لا توجد تذاكر بعد.' : 'No tickets yet.'}</p>
            ) : (
              tickets.map((t) => (
                <div key={t.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold">{t.subject}</h3>
                    <span className="text-xs text-slate-500">{t.status}</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{t.message}</p>
                  {t.adminReply && (
                    <div className="mt-2 p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-xs text-blue-900 dark:text-indigo-200">
                      <strong>{isRtl ? 'رد الإدارة:' : 'Admin Reply:'}</strong> {t.adminReply}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="text-base font-bold">{isRtl ? 'الأسئلة الشائعة' : 'Quick FAQ'}</h2>
            {FAQ_ITEMS.map((item, i) => (
              <div key={i} className="pt-2 border-t border-slate-100 dark:border-slate-800 first:border-0 first:pt-0">
                <p className="text-sm font-semibold">{isRtl ? item.qAr : item.qEn}</p>
                <p className="text-xs text-slate-500 mt-1">{isRtl ? item.aAr : item.aEn}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
