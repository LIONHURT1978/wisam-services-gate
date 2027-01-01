import React, { useState } from 'react';
import { Printer, FileDown } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { exportToDocx, printDocumentHtml } from '../../lib/exportUtils';

type PersTab = 'cv' | 'cover' | 'request' | 'greeting';

export const PersonalHub: React.FC = () => {
  const { isRtl, profile, showToast } = useApp();
  const [tab, setTab] = useState<PersTab>('cv');

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [jobTitle, setJobTitle] = useState('مطور برمجيات / مدير مشاريع');
  const [phone, setPhone] = useState(profile?.phone || '+964 770 000 0000');
  const [email, setEmail] = useState(profile?.email || '');
  const [city, setCity] = useState(profile?.city || 'بغداد، العراق');
  const [summary, setSummary] = useState('محترف ذو خبرة في إدارة الأعمال والخدمات الرقمية مع التزام عالٍ بالجودة والعمل الجماعي.');
  const [experience, setExperience] = useState('• مدير عمليات — شركة النهرين للتجارة (2023 - الآن)\n• منسق إداري — مكتب بغداد للخدمات (2021 - 2023)');
  const [education, setEducation] = useState('بكالوريوس علوم الحاسوب — جامعة بغداد');
  const [skills, setSkills] = useState('الإدارة، Microsoft Office، تحليل البيانات، التواصل المهني، الإنجليزية');

  const [recipient, setRecipient] = useState('السيد المدير العام المحترم');
  const [bodyText, setBodyText] = useState('أتقدم إليكم بطلبي هذا راجياً التفضل بالموافقة...');

  const buildCvText = () =>
    `${fullName}\n${jobTitle}\n${city} | ${phone} | ${email}\n\n# الملخص المهني\n${summary}\n\n# الخبرات العملية\n${experience}\n\n# التعليم\n${education}\n\n# المهارات\n${skills}`;

  const handlePrint = () => {
    if (tab === 'cv') {
      const html = `
        <div style="border-bottom:3px solid #1e3a8a;padding-bottom:14px;margin-bottom:20px;">
          <h1 style="font-size:26px;margin:0;">${fullName}</h1>
          <p style="font-size:15px;color:#1d4ed8;margin:4px 0;">${jobTitle}</p>
          <p style="font-size:12px;color:#475569;margin:0;">${city} · ${phone} · ${email}</p>
        </div>
        <h2>الملخص المهني</h2><p>${summary}</p>
        <h2>الخبرات العملية</h2><div class="pre-content">${experience}</div>
        <h2>التعليم والمؤهلات</h2><p>${education}</p>
        <h2>المهارات</h2><p>${skills}</p>`;
      printDocumentHtml(`CV - ${fullName}`, html, isRtl);
    } else if (tab === 'greeting') {
      const html = `
        <div class="cert-frame" style="border-color:#6d28d9;">
          <h1 style="color:#6d28d9;font-size:30px;margin-bottom:20px;">بطاقة تهنئة</h1>
          <h2 style="font-size:22px;color:#0f172a;">${recipient}</h2>
          <p style="font-size:17px;line-height:2;margin:28px 0;">${bodyText}</p>
          <p style="font-size:14px;color:#475569;margin-top:48px;">مع خالص التحيات والتقدير<br/><strong>${fullName}</strong></p>
        </div>`;
      printDocumentHtml('بطاقة تهنئة', html, isRtl);
    } else {
      const html = `<h1>${tab === 'cover' ? 'خطاب تقديم وظيفي' : 'طلب رسمي'}</h1><p><strong>إلى:</strong> ${recipient}</p><div class="pre-content" style="margin-top:20px;">${bodyText}</div><p style="margin-top:40px;">مقدم الطلب: <strong>${fullName}</strong><br/>${phone}</p>`;
      printDocumentHtml(tab === 'cover' ? 'خطاب تقديم' : 'طلب رسمي', html, isRtl);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950 dark:text-white">
          {isRtl ? '09. الخدمات الشخصية' : '09. Personal Services'}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {isRtl ? 'إنشاء CV احترافي، خطاب تقديم وظيفي، طلبات رسمية، وبطاقات تهنئة جاهزة للطباعة أو Word.' : 'Printable CV builder, cover letters, formal requests & greeting cards.'}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'cv', ar: 'سيرة ذاتية CV', en: 'CV Builder' },
          { id: 'cover', ar: 'خطاب تقديم', en: 'Cover Letter' },
          { id: 'request', ar: 'طلب رسمي / تعريف', en: 'Formal Request' },
          { id: 'greeting', ar: 'بطاقة تهنئة', en: 'Greeting Card' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as PersTab)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
              tab === t.id ? 'bg-blue-700 text-white border-blue-700' : 'bg-white dark:bg-[#0F172A] border-slate-200 dark:border-slate-800'
            }`}
          >
            {isRtl ? t.ar : t.en}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3">
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder={isRtl ? 'الاسم الكامل' : 'Full Name'} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          {tab === 'cv' ? (
            <>
              <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder={isRtl ? 'المسمى الوظيفي' : 'Job Title'} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
              <div className="grid grid-cols-3 gap-2">
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={isRtl ? 'الهاتف' : 'Phone'} className="px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs" />
                <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder={isRtl ? 'البريد' : 'Email'} className="px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs" />
                <input value={city} onChange={(e) => setCity(e.target.value)} placeholder={isRtl ? 'المدينة' : 'City'} className="px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs" />
              </div>
              <textarea rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder={isRtl ? 'الملخص المهني' : 'Summary'} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
              <textarea rows={3} value={experience} onChange={(e) => setExperience(e.target.value)} placeholder={isRtl ? 'الخبرات' : 'Experience'} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
              <input value={education} onChange={(e) => setEducation(e.target.value)} placeholder={isRtl ? 'التعليم' : 'Education'} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
              <input value={skills} onChange={(e) => setSkills(e.target.value)} placeholder={isRtl ? 'المهارات' : 'Skills'} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
            </>
          ) : (
            <>
              <input value={recipient} onChange={(e) => setRecipient(e.target.value)} placeholder={isRtl ? 'الجهة أو الشخص المرسل إليه' : 'Recipient'} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
              <textarea rows={6} value={bodyText} onChange={(e) => setBodyText(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
            </>
          )}
          <div className="flex flex-wrap gap-2 pt-2">
            <button onClick={handlePrint} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer">
              <Printer className="w-4 h-4" /> {isRtl ? 'طباعة / PDF' : 'Print / PDF'}
            </button>
            {tab === 'cv' && (
              <button
                onClick={async () => {
                  await exportToDocx(fullName || 'CV', buildCvText(), `wisam-cv-${Date.now()}.docx`, isRtl);
                  showToast(isRtl ? 'تم تصدير السيرة الذاتية بصيغة Word!' : 'CV exported as Word!', 'success');
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium cursor-pointer"
              >
                <FileDown className="w-4 h-4" /> Word (.docx)
              </button>
            )}
          </div>
        </div>

        {/* Live Preview */}
        <div className="lg:col-span-6 p-7 rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-sm min-h-[420px]">
          {tab === 'cv' ? (
            <div className="space-y-4">
              <div className="border-b-2 border-blue-800 pb-3">
                <h2 className="text-2xl font-bold">{fullName || '—'}</h2>
                <p className="text-sm text-blue-700 font-medium">{jobTitle}</p>
                <p className="text-xs text-slate-500 mt-1">{city} · {phone} · {email}</p>
              </div>
              <div><h3 className="text-xs font-bold text-blue-800 mb-1">{isRtl ? 'الملخص المهني' : 'Summary'}</h3><p className="text-sm leading-relaxed">{summary}</p></div>
              <div><h3 className="text-xs font-bold text-blue-800 mb-1">{isRtl ? 'الخبرات العملية' : 'Experience'}</h3><p className="text-sm whitespace-pre-wrap leading-relaxed">{experience}</p></div>
              <div><h3 className="text-xs font-bold text-blue-800 mb-1">{isRtl ? 'التعليم' : 'Education'}</h3><p className="text-sm">{education}</p></div>
              <div><h3 className="text-xs font-bold text-blue-800 mb-1">{isRtl ? 'المهارات' : 'Skills'}</h3><p className="text-sm">{skills}</p></div>
            </div>
          ) : (
            <div className={`space-y-5 ${tab === 'greeting' ? 'text-center py-10 border-4 border-double border-violet-700 p-6 rounded-xl' : ''}`}>
              <h2 className="text-xl font-bold text-slate-900">{tab === 'greeting' ? 'بطاقة تهنئة' : tab === 'cover' ? 'خطاب تقديم وظيفي' : 'طلب رسمي'}</h2>
              <p className="text-sm font-semibold">{recipient}</p>
              <p className="text-sm whitespace-pre-wrap leading-loose">{bodyText}</p>
              <p className="text-sm font-semibold pt-6">{fullName}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
