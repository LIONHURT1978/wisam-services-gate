import React, { useEffect, useState } from 'react';
import { addDoc, collection, deleteDoc, doc, getDocs, limit, orderBy, query, serverTimestamp, where } from 'firebase/firestore';
import QRCode from 'qrcode';
import { Plus, Trash2, Sparkles, QrCode, Loader2 } from 'lucide-react';
import { db, authFetch } from '../../lib/firebase';
import { useApp } from '../../contexts/AppContext';
import { formatIqd } from '../../lib/exportUtils';
import type { WorkspaceRecord } from '../../lib/types';

export const MarketingHub: React.FC = () => {
  const { firebaseUser, isRtl, language, showToast, consumeAiCredits } = useApp();
  const [records, setRecords] = useState<WorkspaceRecord[]>([]);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [cat, setCat] = useState('product');
  const [desc, setDesc] = useState('');
  const [qrUrl, setQrUrl] = useState('');
  const [aiBusy, setAiBusy] = useState(false);

  const load = async () => {
    if (!firebaseUser) return;
    try {
      const q = query(
        collection(db, 'users', firebaseUser.uid, 'records'),
        where('module', '==', 'marketing'),
        orderBy('createdAt', 'desc'),
        limit(100)
      );
      const snap = await getDocs(q);
      setRecords(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WorkspaceRecord, 'id'>) })));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseUser]);

  const generateAiDesc = async () => {
    if (!name.trim()) {
      showToast(isRtl ? 'اكتب اسم المنتج أولاً.' : 'Enter product name first.', 'error');
      return;
    }
    const ok = await consumeAiCredits(1, 'وصف منتج تسويقي');
    if (!ok) return;
    setAiBusy(true);
    try {
      const res = await authFetch('/api/ai/generate', {
        method: 'POST',
        body: JSON.stringify({
          toolId: 'product_description',
          prompt: `اسم المنتج: ${name}. السعر: ${price || 'غير محدد'} دينار عراقي.`,
          language: isRtl ? 'ar' : 'en',
          length: 'short',
          tone: 'persuasive',
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok) throw new Error(data.error);
      setDesc(data.text || '');
      showToast(isRtl ? 'تم إنشاء وصف المنتج!' : 'Description generated!', 'success');
    } catch {
      showToast(isRtl ? 'تعذر توليد الوصف.' : 'Generation failed.', 'error');
    } finally {
      setAiBusy(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !name.trim()) return;
    await addDoc(collection(db, 'users', firebaseUser.uid, 'records'), {
      ownerId: firebaseUser.uid,
      module: 'marketing',
      category: cat,
      title: name.trim(),
      amount: Number(price || 0),
      payload: { desc: desc.trim() },
      createdAt: serverTimestamp(),
    });
    setName('');
    setPrice('');
    setDesc('');
    await load();
    showToast(isRtl ? 'تم حفظ العنصر بنجاح.' : 'Saved!', 'success');
  };

  const showQr = async (rec: WorkspaceRecord) => {
    const payload = `${rec.title} | ${formatIqd(Number(rec.amount || 0), language)}`;
    const url = await QRCode.toDataURL(payload, { width: 260, margin: 2 });
    setQrUrl(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950 dark:text-white">
          {isRtl ? '07. التسويق والتجارة' : '07. Marketing & Commerce'}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {isRtl ? 'كتالوج منتجات، عروض أسعار، طلبات عملاء، تخطيط محتوى، QR للمنتجات، ووصف ذكي.' : 'Product catalogs, quotes, orders, content plans, QR codes & AI copy.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={(e) => void handleAdd(e)} className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3">
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
            <option value="product">{isRtl ? 'منتج في الكتالوج' : 'Catalog Product'}</option>
            <option value="quote">{isRtl ? 'عرض سعر' : 'Price Quote'}</option>
            <option value="order">{isRtl ? 'طلب عميل' : 'Customer Order'}</option>
            <option value="content_plan">{isRtl ? 'خطة محتوى تسويقي' : 'Content Plan'}</option>
          </select>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder={isRtl ? 'اسم المنتج / العرض / الطلب' : 'Title'} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder={isRtl ? 'السعر بالدينار العراقي' : 'Price (IQD)'} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono" />
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium">{isRtl ? 'الوصف والتفاصيل' : 'Description'}</label>
              <button
                type="button"
                disabled={aiBusy}
                onClick={() => void generateAiDesc()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 dark:text-violet-400 hover:underline cursor-pointer"
              >
                {aiBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                <span>{isRtl ? 'كتابة بالذكاء الاصطناعي' : 'AI Write'}</span>
              </button>
            </div>
            <textarea rows={4} value={desc} onChange={(e) => setDesc(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          </div>
          <button type="submit" className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer">
            <Plus className="w-4 h-4" /> {isRtl ? 'حفظ' : 'Save'}
          </button>
          {qrUrl && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-center">
              <img src={qrUrl} alt="Product QR" className="mx-auto w-40 h-40 rounded-lg border border-slate-200" />
              <a href={qrUrl} download="product-qr.png" className="text-xs font-semibold text-blue-700 dark:text-indigo-400 hover:underline mt-2 inline-block">
                {isRtl ? 'تنزيل رمز QR' : 'Download QR'}
              </a>
            </div>
          )}
        </form>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {records.length === 0 ? (
            <div className="sm:col-span-2 p-12 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500">
              {isRtl ? 'أضف منتجاتك أو عروض الأسعار لتوليد بطاقات ورموز QR لها.' : 'Add products or quotes to generate cards and QR codes.'}
            </div>
          ) : (
            records.map((r) => (
              <div key={r.id} className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-[11px] text-slate-400 mb-1">{r.category}</p>
                  <h3 className="text-base font-bold text-slate-950 dark:text-white">{r.title}</h3>
                  <p className="text-sm font-mono tabular-nums text-blue-700 dark:text-indigo-400 mt-1">
                    {formatIqd(Number(r.amount || 0), language)}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">{String(r.payload?.desc || '')}</p>
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <button onClick={() => void showQr(r)} className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-indigo-400 cursor-pointer">
                    <QrCode className="w-3.5 h-3.5" /> QR
                  </button>
                  <button
                    onClick={async () => {
                      if (!firebaseUser) return;
                      await deleteDoc(doc(db, 'users', firebaseUser.uid, 'records', r.id));
                      setRecords((p) => p.filter((x) => x.id !== r.id));
                    }}
                    className="text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
