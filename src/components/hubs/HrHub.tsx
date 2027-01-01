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
  where,
} from 'firebase/firestore';
import { Plus, Trash2, Printer, FileSpreadsheet, IdCard } from 'lucide-react';
import { db } from '../../lib/firebase';
import { useApp } from '../../contexts/AppContext';
import { exportToExcel, formatIqd, printDocumentHtml, printTableAsPdf } from '../../lib/exportUtils';
import type { WorkspaceRecord } from '../../lib/types';

type HrTab = 'employee' | 'attendance' | 'leave' | 'payroll' | 'contract';

export const HrHub: React.FC = () => {
  const { firebaseUser, isRtl, language, showToast } = useApp();
  const [tab, setTab] = useState<HrTab>('employee');
  const [records, setRecords] = useState<WorkspaceRecord[]>([]);

  const [name, setName] = useState('');
  const [dept, setDept] = useState('');
  const [baseAmount, setBaseAmount] = useState('');
  const [bonus, setBonus] = useState('0');
  const [deduction, setDeduction] = useState('0');
  const [note, setNote] = useState('');

  const load = async () => {
    if (!firebaseUser) return;
    try {
      const q = query(
        collection(db, 'users', firebaseUser.uid, 'records'),
        where('module', '==', 'hr'),
        orderBy('createdAt', 'desc'),
        limit(150)
      );
      const snap = await getDocs(q);
      setRecords(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WorkspaceRecord, 'id'>) })));
    } catch {
      // keep empty
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseUser]);

  const tabRecords = useMemo(() => records.filter((r) => r.category === tab), [records, tab]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !name.trim()) return;
    const net = Number(baseAmount || 0) + Number(bonus || 0) - Number(deduction || 0);
    await addDoc(collection(db, 'users', firebaseUser.uid, 'records'), {
      ownerId: firebaseUser.uid,
      module: 'hr',
      category: tab,
      title: name.trim(),
      amount: tab === 'payroll' || tab === 'employee' ? net : Number(baseAmount || 0),
      status: 'active',
      payload: {
        dept: dept.trim(),
        baseSalary: Number(baseAmount || 0),
        bonus: Number(bonus || 0),
        deduction: Number(deduction || 0),
        note: note.trim(),
      },
      createdAt: serverTimestamp(),
    });
    setName('');
    setDept('');
    setBaseAmount('');
    setBonus('0');
    setDeduction('0');
    setNote('');
    await load();
    showToast(isRtl ? 'تم حفظ السجل بنجاح.' : 'HR record saved.', 'success');
  };

  const handleDelete = async (id: string) => {
    if (!firebaseUser) return;
    await deleteDoc(doc(db, 'users', firebaseUser.uid, 'records', id));
    setRecords((p) => p.filter((r) => r.id !== id));
  };

  const printIdCard = (rec: WorkspaceRecord) => {
    const html = `
      <div class="card-box" style="max-width:340px;margin:40px auto;text-align:center;border:2px solid #1e3a8a;">
        <div style="background:#0f172a;color:#fff;padding:12px;border-radius:6px 6px 0 0;font-weight:700;">بطاقة تعريف موظف</div>
        <div style="padding:20px;">
          <h2 style="margin:8px 0;">${rec.title}</h2>
          <p style="color:#475569;margin:4px 0;">${String(rec.payload?.dept || 'موظف')}</p>
          <p style="font-family:monospace;font-size:12px;color:#1d4ed8;margin-top:12px;">ID: ${rec.id.slice(0, 8).toUpperCase()}</p>
        </div>
      </div>`;
    printDocumentHtml(`بطاقة موظف - ${rec.title}`, html, isRtl);
  };

  const tabs: { id: HrTab; ar: string; en: string }[] = [
    { id: 'employee', ar: 'سجل الموظفين', en: 'Employees' },
    { id: 'attendance', ar: 'الحضور والتأخيرات', en: 'Attendance' },
    { id: 'leave', ar: 'الإجازات', en: 'Leaves' },
    { id: 'payroll', ar: 'الرواتب والمكافآت', en: 'Payroll' },
    { id: 'contract', ar: 'العقود والأرشفة', en: 'Contracts' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-950 dark:text-white">
            {isRtl ? '05. الموارد البشرية' : '05. Human Resources'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isRtl ? 'إدارة الموظفين والحضور والإجازات والرواتب والعقود وطباعة بطاقات الموظفين.' : 'Employees, attendance, leaves, payroll, contracts & ID cards.'}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => {
              const rows = tabRecords.map((r) => ({
                الاسم: r.title,
                القسم: String(r.payload?.dept || ''),
                الأساسي: Number(r.payload?.baseSalary || 0),
                المكافآت: Number(r.payload?.bonus || 0),
                الاستقطاعات: Number(r.payload?.deduction || 0),
                الصافي: Number(r.amount || 0),
                ملاحظات: String(r.payload?.note || ''),
              }));
              if (rows.length) exportToExcel(rows, tab, `wisam-hr-${tab}.xlsx`);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-medium cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" /> Excel
          </button>
          <button
            onClick={() => {
              printTableAsPdf(
                isRtl ? 'تقرير الموارد البشرية' : 'HR Report',
                [isRtl ? 'الاسم' : 'Name', isRtl ? 'القسم / المنصب' : 'Dept', isRtl ? 'الصافي' : 'Net', isRtl ? 'ملاحظات' : 'Notes'],
                tabRecords.map((r) => [r.title, String(r.payload?.dept || ''), formatIqd(Number(r.amount || 0), language), String(r.payload?.note || '')]),
                undefined,
                isRtl
              );
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> PDF
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
              tab === t.id
                ? 'bg-blue-700 text-white border-blue-700'
                : 'bg-white dark:bg-[#0F172A] border-slate-200 dark:border-slate-800'
            }`}
          >
            {isRtl ? t.ar : t.en}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={(e) => void handleSave(e)} className="lg:col-span-4 p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3">
          <h2 className="text-base font-bold">{isRtl ? 'إضافة سجل' : 'Add Record'}</h2>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder={isRtl ? 'اسم الموظف' : 'Employee Name'} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          <input value={dept} onChange={(e) => setDept(e.target.value)} placeholder={isRtl ? 'القسم / العنوان الوظيفي' : 'Department / Role'} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          {(tab === 'employee' || tab === 'payroll') && (
            <div className="grid grid-cols-3 gap-2">
              <input type="number" value={baseAmount} onChange={(e) => setBaseAmount(e.target.value)} placeholder={isRtl ? 'الراتب' : 'Base'} className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono" />
              <input type="number" value={bonus} onChange={(e) => setBonus(e.target.value)} placeholder={isRtl ? 'مكافأة' : 'Bonus'} className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono" />
              <input type="number" value={deduction} onChange={(e) => setDeduction(e.target.value)} placeholder={isRtl ? 'استقطاع' : 'Deduct'} className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono" />
            </div>
          )}
          <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder={isRtl ? 'ملاحظات / تاريخ / سبب' : 'Notes / Date / Reason'} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          <button type="submit" className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer">
            <Plus className="w-4 h-4" /> {isRtl ? 'حفظ' : 'Save'}
          </button>
        </form>

        <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 overflow-x-auto">
          {tabRecords.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">{isRtl ? 'لا توجد بيانات مسجلة بعد.' : 'No HR records yet.'}</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4 text-start font-semibold">{isRtl ? 'الموظف' : 'Employee'}</th>
                  <th className="py-3 px-4 text-start font-semibold">{isRtl ? 'القسم' : 'Dept'}</th>
                  <th className="py-3 px-4 text-start font-semibold">{isRtl ? 'الصافي' : 'Net'}</th>
                  <th className="py-3 px-4 text-start font-semibold">{isRtl ? 'ملاحظات' : 'Note'}</th>
                  <th className="py-3 px-4 text-end font-semibold">{isRtl ? 'إجراء' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {tabRecords.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 px-4 font-medium">{r.title}</td>
                    <td className="py-3 px-4 text-xs text-slate-500">{String(r.payload?.dept || '—')}</td>
                    <td className="py-3 px-4 font-mono tabular-nums">{r.amount ? formatIqd(r.amount, language) : '—'}</td>
                    <td className="py-3 px-4 text-xs text-slate-500">{String(r.payload?.note || '—')}</td>
                    <td className="py-3 px-4 text-end whitespace-nowrap space-x-2 rtl:space-x-reverse">
                      {tab === 'employee' && (
                        <button onClick={() => printIdCard(r)} title={isRtl ? 'طباعة بطاقة موظف' : 'Print ID Card'} className="text-blue-700 dark:text-indigo-400 cursor-pointer">
                          <IdCard className="w-4 h-4 inline" />
                        </button>
                      )}
                      <button onClick={() => void handleDelete(r.id)} className="text-rose-500 cursor-pointer">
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
    </div>
  );
};
