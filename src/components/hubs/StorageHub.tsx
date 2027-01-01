import React, { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { FolderPlus, Upload, Search, Trash2, Download, Folder, FileText } from 'lucide-react';
import { db } from '../../lib/firebase';
import { useApp } from '../../contexts/AppContext';
import { downloadBlob, formatBytes } from '../../lib/exportUtils';
import type { WorkspaceRecord } from '../../lib/types';

export const StorageHub: React.FC = () => {
  const { firebaseUser, profile, currentPlan, isRtl, showToast, refreshProfile } = useApp();
  const [folders, setFolders] = useState<WorkspaceRecord[]>([]);
  const [files, setFiles] = useState<WorkspaceRecord[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string>('all');
  const [newFolder, setNewFolder] = useState('');
  const [searchQ, setSearchQ] = useState('');

  const load = async () => {
    if (!firebaseUser) return;
    try {
      const fQ = query(collection(db, 'users', firebaseUser.uid, 'records'), where('module', '==', 'folder'), limit(50));
      const dQ = query(collection(db, 'users', firebaseUser.uid, 'records'), where('module', '==', 'storage'), orderBy('createdAt', 'desc'), limit(100));
      const [fSnap, dSnap] = await Promise.all([getDocs(fQ), getDocs(dQ)]);
      setFolders(fSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WorkspaceRecord, 'id'>) })));
      setFiles(dSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WorkspaceRecord, 'id'>) })));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseUser]);

  const limitBytes = currentPlan.storageLimitMb * 1024 * 1024;
  const usedBytes = profile?.storageUsedBytes || 0;

  const createFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !newFolder.trim()) return;
    await addDoc(collection(db, 'users', firebaseUser.uid, 'records'), {
      ownerId: firebaseUser.uid,
      module: 'folder',
      category: 'folder',
      title: newFolder.trim(),
      createdAt: serverTimestamp(),
    });
    setNewFolder('');
    await load();
    showToast(isRtl ? 'تم إنشاء المجلد الخاص.' : 'Folder created.', 'success');
  };

  const handleUpload = async (file: File | null) => {
    if (!file || !firebaseUser) return;
    if (file.size > 450 * 1024) {
      showToast(
        isRtl ? 'للحفظ الفوري داخل السجل السحابي يرجى اختيار ملف أقل من 450 KB.' : 'For direct archive storage, choose files under 450 KB.',
        'error'
      );
      return;
    }
    if (usedBytes + file.size > limitBytes) {
      showToast(isRtl ? 'تجاوزت المساحة المتاحة في باقتك الحالية.' : 'Storage quota exceeded for your current plan.', 'error');
      return;
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = reject;
      r.readAsDataURL(file);
    });
    await addDoc(collection(db, 'users', firebaseUser.uid, 'records'), {
      ownerId: firebaseUser.uid,
      module: 'storage',
      category: selectedFolder === 'all' ? 'عام' : selectedFolder,
      title: file.name,
      amount: file.size,
      payload: { mimeType: file.type, size: file.size, dataUrl },
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'users', firebaseUser.uid), {
      storageUsedBytes: increment(file.size),
      updatedAt: serverTimestamp(),
    });
    await Promise.all([load(), refreshProfile()]);
    showToast(isRtl ? 'تم رفع وحفظ الملف في أرشيفك الخاص!' : 'File saved to your private archive!', 'success');
  };

  const handleDownload = async (rec: WorkspaceRecord) => {
    const dataUrl = String(rec.payload?.dataUrl || '');
    if (!dataUrl) return;
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    downloadBlob(blob, rec.title);
  };

  const handleDeleteFile = async (rec: WorkspaceRecord) => {
    if (!firebaseUser) return;
    const sz = Number(rec.amount || 0);
    await deleteDoc(doc(db, 'users', firebaseUser.uid, 'records', rec.id));
    if (sz > 0) {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        storageUsedBytes: Math.max(0, usedBytes - sz),
        updatedAt: serverTimestamp(),
      });
    }
    await Promise.all([load(), refreshProfile()]);
    showToast(isRtl ? 'تم حذف الملف وتحرير المساحة.' : 'File deleted.', 'info');
  };

  const visibleFiles = files.filter(
    (f) =>
      (selectedFolder === 'all' || f.category === selectedFolder) &&
      f.title.toLowerCase().includes(searchQ.trim().toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-950 dark:text-white">
            {isRtl ? '10. التخزين والأرشفة' : '10. Storage & Archive'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isRtl ? 'مجلدات وملفات معزولة تماماً لحسابك مع حساب المساحة حسب الباقة.' : 'Strictly isolated user folders & files with plan quota enforcement.'}
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
          {formatBytes(usedBytes)} / {currentPlan.storageLimitMb} MB
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-4">
          <form onSubmit={(e) => void createFolder(e)} className="flex gap-2">
            <input value={newFolder} onChange={(e) => setNewFolder(e.target.value)} placeholder={isRtl ? 'اسم مجلد جديد' : 'New folder name'} className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
            <button type="submit" className="px-3 py-2 rounded-lg bg-blue-700 text-white cursor-pointer" aria-label="إنشاء مجلد">
              <FolderPlus className="w-4 h-4" />
            </button>
          </form>

          <div className="space-y-1">
            <button onClick={() => setSelectedFolder('all')} className={`w-full px-3 py-2 rounded-lg text-start text-sm flex items-center gap-2 cursor-pointer ${selectedFolder === 'all' ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-indigo-300 font-semibold' : 'hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
              <Folder className="w-4 h-4" /> {isRtl ? 'جميع الملفات' : 'All Files'}
            </button>
            {folders.map((f) => (
              <button key={f.id} onClick={() => setSelectedFolder(f.title)} className={`w-full px-3 py-2 rounded-lg text-start text-sm flex items-center gap-2 cursor-pointer ${selectedFolder === f.title ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-indigo-300 font-semibold' : 'hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
                <Folder className="w-4 h-4" /> {f.title}
              </button>
            ))}
          </div>

          <label className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-slate-900 dark:bg-blue-700 text-white text-sm font-semibold cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{isRtl ? 'رفع ملف للأرشيف' : 'Upload File'}</span>
            <input type="file" className="hidden" onChange={(e) => void handleUpload(e.target.files?.[0] || null)} />
          </label>
        </div>

        <div className="lg:col-span-8 p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
            <input value={searchQ} onChange={(e) => setSearchQ(e.target.value)} placeholder={isRtl ? 'ابحث داخل ملفاتك...' : 'Search files...'} className="w-full ps-9 pe-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          </div>
          {visibleFiles.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">{isRtl ? 'لا توجد ملفات محفوظة في هذا المجلد بعد.' : 'No files in this folder yet.'}</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {visibleFiles.map((f) => (
                <li key={f.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="w-4 h-4 text-blue-700 dark:text-indigo-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{f.title}</p>
                      <p className="text-xs text-slate-500 font-mono">{f.category} · {formatBytes(Number(f.amount || 0))}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button onClick={() => void handleDownload(f)} className="p-1.5 text-blue-700 dark:text-indigo-400 cursor-pointer"><Download className="w-4 h-4" /></button>
                    <button onClick={() => void handleDeleteFile(f)} className="p-1.5 text-rose-500 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
