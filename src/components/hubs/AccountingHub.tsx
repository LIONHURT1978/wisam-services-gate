import React, { useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { Plus, Trash2, FileSpreadsheet, Printer, CheckCircle2 } from 'lucide-react';
import { db } from '../../lib/firebase';
import { useApp } from '../../contexts/AppContext';
import { exportToCsv, exportToExcel, formatIqd, printTableAsPdf } from '../../lib/exportUtils';
import type { WorkspaceRecord } from '../../lib/types';

type AccTab = 'invoice' | 'receipt' | 'client' | 'supplier' | 'product' | 'sale' | 'purchase' | 'debt' | 'report';

const TABS: { id: AccTab; ar: string; en: string }[] = [
  { id: 'invoice', ar: 'الفواتير', en: 'Invoices' },
  { id: 'receipt', ar: 'إيصالات قبض/صرف', en: 'Receipts' },
  { id: 'client', ar: 'العملاء', en: 'Clients' },
  { id: 'supplier', ar: 'الموردون', en: 'Suppliers' },
  { id: 'product', ar: 'المنتجات والمخزون', en: 'Inventory' },
  { id: 'sale', ar: 'المبيعات', en: 'Sales' },
  { id: 'purchase', ar: 'المشتريات', en: 'Purchases' },
  { id: 'debt', ar: 'الديون والأقساط', en: 'Debts & Loans' },
  { id: 'report', ar: 'الأرباح والخسائر', en: 'P&L Reports' },
];

export const AccountingHub: React.FC = () => {
  const { firebaseUser, isRtl, language, showToast } = useApp();
  const [tab, setTab] = useState<AccTab>('invoice');
  const [records, setRecords] = useState<WorkspaceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [party, setParty] = useState('');
  const [qty, setQty] = useState('1');
  const [subType, setSubType] = useState('قبض');
  const [notes, setNotes] = useState('');

  const loadRecords = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const q = query(
        collection(db, 'users', firebaseUser.uid, 'records'),
        where('module', '==', 'accounting'),
        orderBy('createdAt', 'desc'),
        limit(200)
      );
      const snap = await getDocs(q);
      setRecords(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WorkspaceRecord, 'id'>) })));
    } catch {
      // keep empty
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRecords();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseUser]);

  const tabRecords = useMemo(() => records.filter((r) => r.category === tab), [records, tab]);

  const totals = useMemo(() => {
    let sales = 0;
    let purchases = 0;
    let receiptsIn = 0;
    let receiptsOut = 0;
    let debts = 0;
    for (const r of records) {
      const amt = Number(r.amount || 0);
      if (r.category === 'sale' || (r.category === 'invoice' && r.status === 'paid')) sales += amt;
      if (r.category === 'purchase') purchases += amt;
      if (r.category === 'receipt') {
        if (r.payload?.subType === 'صرف') receiptsOut += amt;
        else receiptsIn += amt;
      }
      if (r.category === 'debt' && r.status !== 'paid') debts += amt;
    }
    return { sales, purchases, receiptsIn, receiptsOut, debts, netProfit: sales - purchases - receiptsOut };
  }, [records]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !title.trim()) return;
    try {
      await addDoc(collection(db, 'users', firebaseUser.uid, 'records'), {
        ownerId: firebaseUser.uid,
        module: 'accounting',
        category: tab,
        title: title.trim(),
        amount: Number(amount || 0),
        status: 'pending',
        payload: {
          party: party.trim(),
          qty: Number(qty || 1),
          subType,
          notes: notes.trim(),
        },
        createdAt: serverTimestamp(),
      });
      setTitle('');
      setAmount('');
      setParty('');
      setQty('1');
      setNotes('');
      await loadRecords();
      showToast(isRtl ? 'تم حفظ السجل بنجاح.' : 'Record saved.', 'success');
    } catch {
      showToast(isRtl ? 'تعذر حفظ السجل.' : 'Failed to save record.', 'error');
    }
  };

  const handleMarkPaid = async (rec: WorkspaceRecord) => {
    if (!firebaseUser) return;
    await updateDoc(doc(db, 'users', firebaseUser.uid, 'records', rec.id), {
      status: rec.status === 'paid' ? 'pending' : 'paid',
      updatedAt: serverTimestamp(),
    });
    await loadRecords();
  };

  const handleDelete = async (id: string) => {
    if (!firebaseUser) return;
    await deleteDoc(doc(db, 'users', firebaseUser.uid, 'records', id));
    setRecords((prev) => prev.filter((r) => r.id !== id));
    showToast(isRtl ? 'تم حذف السجل.' : 'Record deleted.', 'info');
  };

  const handleExport = (type: 'xlsx' | 'csv' | 'pdf') => {
    const source = tab === 'report' ? records : tabRecords;
    const rows = source.map((r) => ({
      القسم: r.category,
      العنوان: r.title,
      الطرف: String(r.payload?.party || ''),
      الكمية: Number(r.payload?.qty || 1),
      المبلغ_د_ع: Number(r.amount || 0),
      الحالة: r.status || 'active',
      ملاحظات: String(r.payload?.notes || ''),
    }));
    if (!rows.length) {
      showToast(isRtl ? 'لا توجد بيانات للتصدير.' : 'No data to export.', 'info');
      return;
    }
    if (type === 'xlsx') exportToExcel(rows, tab, `wisam-accounting-${tab}.xlsx`);
    else if (type === 'csv') exportToCsv(rows, `wisam-accounting-${tab}.csv`);
    else {
      printTableAsPdf(
        isRtl ? 'تقرير المحاسبة والأعمال — WISAM SERVICES' : 'Accounting Report — WISAM SERVICES',
        [isRtl ? 'القسم' : 'Type', isRtl ? 'العنوان' : 'Title', isRtl ? 'الطرف' : 'Party', isRtl ? 'المبلغ' : 'Amount', isRtl ? 'الحالة' : 'Status'],
        rows.map((r) => [r.القسم, r.العنوان, r.الطرف, formatIqd(r.المبلغ_د_ع, language), r.الحالة]),
        `<div class="card-box"><strong>${isRtl ? 'صافي الأرباح التقديري:' : 'Estimated Net Profit:'}</strong> ${formatIqd(totals.netProfit, language)}</div>`,
        isRtl
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-950 dark:text-white">
            {isRtl ? '03. المحاسبة والأعمال' : '03. Accounting & Business'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isRtl
              ? 'ملف أعمال معزول تماماً لكل مستخدم: فواتير، إيصالات، عملاء، موردون، مخزون، وأرباح وخسائر.'
              : 'Strictly isolated business ledger: invoices, receipts, clients, suppliers, stock & P&L.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => handleExport('xlsx')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-medium cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Excel</span>
          </button>
          <button
            onClick={() => handleExport('csv')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-medium cursor-pointer"
          >
            CSV
          </button>
          <button
            onClick={() => handleExport('pdf')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>PDF</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              tab === t.id
                ? 'bg-blue-700 text-white border-blue-700'
                : 'bg-white dark:bg-[#0F172A] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
            }`}
          >
            {isRtl ? t.ar : t.en}
          </button>
        ))}
      </div>

      {tab === 'report' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: isRtl ? 'المبيعات والفواتير المدفوعة' : 'Paid Sales & Invoices', val: totals.sales, cls: 'text-emerald-700 dark:text-emerald-400' },
            { label: isRtl ? 'المشتريات' : 'Purchases', val: totals.purchases, cls: 'text-slate-900 dark:text-white' },
            { label: isRtl ? 'المصروفات (إيصالات الصرف)' : 'Expenses (Out Receipts)', val: totals.receiptsOut, cls: 'text-rose-600 dark:text-rose-400' },
            { label: isRtl ? 'صافي الأرباح / الخسائر' : 'Net Profit / Loss', val: totals.netProfit, cls: 'text-blue-700 dark:text-indigo-400' },
          ].map((c, idx) => (
            <div key={idx} className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500">{c.label}</p>
              <p className={`text-2xl font-bold font-mono tabular-nums mt-2 ${c.cls}`}>
                {formatIqd(c.val, language)}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => void handleAdd(e)}
            className="lg:col-span-4 p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3.5"
          >
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              {isRtl ? 'إضافة سجل جديد' : 'Add New Entry'}
            </h2>
            <div>
              <label className="block text-xs font-medium mb-1">
                {isRtl ? 'العنوان / اسم البند / الاسم' : 'Title / Name'}
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            {tab === 'receipt' && (
              <div>
                <label className="block text-xs font-medium mb-1">{isRtl ? 'نوع الإيصال' : 'Receipt Type'}</label>
                <select
                  value={subType}
                  onChange={(e) => setSubType(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                >
                  <option value="قبض">{isRtl ? 'إيصال قبض (داخل)' : 'Receipt In'}</option>
                  <option value="صرف">{isRtl ? 'إيصال صرف (خارج)' : 'Payment Out'}</option>
                </select>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">{isRtl ? 'المبلغ (د.ع)' : 'Amount (IQD)'}</label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">{isRtl ? 'الكمية' : 'Qty'}</label>
                <input
                  type="number"
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{isRtl ? 'العميل / المورد / الهاتف' : 'Client / Supplier / Phone'}</label>
              <input
                value={party}
                onChange={(e) => setParty(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{isRtl ? 'ملاحظات' : 'Notes'}</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isRtl ? 'حفظ السجل' : 'Save Entry'}</span>
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 overflow-x-auto">
            {loading ? (
              <div className="p-10 text-center text-sm text-slate-400">{isRtl ? 'جارٍ التحميل...' : 'Loading...'}</div>
            ) : tabRecords.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-500">
                {isRtl ? 'لا توجد سجلات في هذا القسم بعد. أضف أول سجل من النموذج.' : 'No entries in this section yet.'}
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4 text-start font-semibold">{isRtl ? 'العنوان' : 'Title'}</th>
                    <th className="py-3 px-4 text-start font-semibold">{isRtl ? 'الطرف' : 'Party'}</th>
                    <th className="py-3 px-4 text-start font-semibold">{isRtl ? 'المبلغ' : 'Amount'}</th>
                    <th className="py-3 px-4 text-start font-semibold">{isRtl ? 'الحالة' : 'Status'}</th>
                    <th className="py-3 px-4 text-end font-semibold">{isRtl ? 'إجراءات' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {tabRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-medium">{rec.title}</td>
                      <td className="py-3 px-4 text-slate-500 text-xs">{String(rec.payload?.party || '—')}</td>
                      <td className="py-3 px-4 font-mono tabular-nums">{formatIqd(Number(rec.amount || 0), language)}</td>
                      <td className="py-3 px-4 text-xs">
                        {rec.status === 'paid'
                          ? isRtl
                            ? 'مدفوع'
                            : 'Paid'
                          : isRtl
                            ? 'قيد المتابعة'
                            : 'Pending'}
                      </td>
                      <td className="py-3 px-4 text-end whitespace-nowrap space-x-2 rtl:space-x-reverse">
                        <button
                          onClick={() => void handleMarkPaid(rec)}
                          title={isRtl ? 'تبديل حالة الدفع' : 'Toggle paid'}
                          className="text-emerald-600 hover:text-emerald-700 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4 inline" />
                        </button>
                        <button
                          onClick={() => void handleDelete(rec.id)}
                          title={isRtl ? 'حذف' : 'Delete'}
                          className="text-rose-500 hover:text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
