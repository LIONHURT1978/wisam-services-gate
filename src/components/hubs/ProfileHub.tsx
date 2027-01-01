import React, { useState } from 'react';
import { doc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { Save, Trash2 } from 'lucide-react';
import { db } from '../../lib/firebase';
import { useApp } from '../../contexts/AppContext';
import { DEFAULT_AVATAR } from '../../lib/catalog';
import type { AccountType } from '../../lib/types';

export const ProfileHub: React.FC = () => {
  const { firebaseUser, profile, isRtl, showToast, refreshProfile, handleSignOut } = useApp();
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [city, setCity] = useState(profile?.city || 'بغداد');
  const [accountType, setAccountType] = useState<AccountType>(profile?.accountType || 'individual');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        fullName: fullName.trim(),
        phone: phone.trim(),
        city: city.trim(),
        accountType,
        updatedAt: serverTimestamp(),
      });
      await refreshProfile();
      showToast(isRtl ? 'تم تحديث بيانات حسابك بنجاح.' : 'Profile updated.', 'success');
    } catch {
      showToast(isRtl ? 'تعذر حفظ التعديلات.' : 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!firebaseUser) return;
    const confirmed = window.confirm(
      isRtl
        ? 'هل أنت متأكد من حذف ملف حسابك الشخصي من المنصة؟ لا يمكن التراجع عن هذا الإجراء.'
        : 'Delete your profile from the platform? This cannot be undone.'
    );
    if (!confirmed) return;
    try {
      await deleteDoc(doc(db, 'users', firebaseUser.uid));
      await handleSignOut();
    } catch {
      showToast(isRtl ? 'تعذر حذف الحساب حالياً.' : 'Could not delete account.', 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-950 dark:text-white">
          {isRtl ? 'الملف الشخصي وإعدادات الحساب' : 'Profile & Account Settings'}
        </h1>
        <p className="text-sm text-slate-500 mt-1">{profile?.email} · {profile?.role}</p>
      </div>

      <form onSubmit={(e) => void handleSave(e)} className="p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <img
            src={profile?.photoUrl || DEFAULT_AVATAR}
            alt={profile?.fullName || ''}
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-full object-cover bg-slate-200"
          />
          <div>
            <p className="text-base font-bold">{profile?.fullName}</p>
            <p className="text-xs text-slate-500">{profile?.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">{isRtl ? 'الاسم الكامل' : 'Full Name'}</label>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">{isRtl ? 'رقم الهاتف' : 'Phone'}</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">{isRtl ? 'المدينة / المحافظة' : 'City / Governorate'}</label>
            <input value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">{isRtl ? 'نوع الحساب' : 'Account Type'}</label>
            <select value={accountType} onChange={(e) => setAccountType(e.target.value as AccountType)} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
              <option value="individual">{isRtl ? 'فرد' : 'Individual'}</option>
              <option value="student">{isRtl ? 'طالب' : 'Student'}</option>
              <option value="employee">{isRtl ? 'موظف' : 'Employee'}</option>
              <option value="business">{isRtl ? 'صاحب محل / مشروع' : 'Business Owner'}</option>
              <option value="enterprise">{isRtl ? 'شركة / مؤسسة' : 'Enterprise'}</option>
            </select>
          </div>
        </div>

        <button disabled={saving} type="submit" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer">
          <Save className="w-4 h-4" /> {isRtl ? 'حفظ التغييرات' : 'Save Changes'}
        </button>
      </form>

      <div className="p-6 rounded-2xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 space-y-3">
        <h2 className="text-sm font-bold text-rose-800 dark:text-rose-300">{isRtl ? 'حذف الحساب والخصوصية' : 'Account Deletion'}</h2>
        <p className="text-xs text-rose-700 dark:text-rose-400">
          {isRtl ? 'يمكنك طلب حذف ملفك الشخصي من المنصة نهائياً.' : 'You may delete your profile record permanently.'}
        </p>
        <button onClick={() => void handleDeleteAccount()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer">
          <Trash2 className="w-3.5 h-3.5" /> {isRtl ? 'حذف الحساب' : 'Delete Account'}
        </button>
      </div>
    </div>
  );
};
