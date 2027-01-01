import React, { useEffect, useState } from 'react';
import { addDoc, collection, getDocs, limit, orderBy, query, serverTimestamp, where } from 'firebase/firestore';
import { Sparkles, Loader2, Copy, Check, FileDown, Printer } from 'lucide-react';
import { db, authFetch } from '../../lib/firebase';
import { useApp } from '../../contexts/AppContext';
import { exportToDocx, exportToTxt, printPlainTextAsPdf } from '../../lib/exportUtils';
import type { WorkspaceRecord } from '../../lib/types';

const AI_TOOLS = [
  { id: 'official_letter', ar: 'كتابة الكتب الرسمية', en: 'Official Letters', cost: 1 },
  { id: 'government_request', ar: 'الطلبات الحكومية', en: 'Government Requests', cost: 1 },
  { id: 'complaint', ar: 'الشكاوى والتظلمات', en: 'Complaints & Appeals', cost: 1 },
  { id: 'admin_report', ar: 'التقارير الإدارية', en: 'Admin Reports', cost: 1 },
  { id: 'research', ar: 'كتابة البحوث', en: 'Research Drafts', cost: 2 },
  { id: 'summarize', ar: 'تلخيص المستندات', en: 'Summarize', cost: 1 },
  { id: 'paraphrase', ar: 'إعادة الصياغة', en: 'Paraphrase', cost: 1 },
  { id: 'proofread', ar: 'التدقيق اللغوي', en: 'Proofread', cost: 1 },
  { id: 'translate', ar: 'الترجمة', en: 'Translate', cost: 1 },
  { id: 'cv_generator', ar: 'إنشاء السيرة الذاتية', en: 'CV Content', cost: 1 },
  { id: 'email', ar: 'رسائل البريد الإلكتروني', en: 'Emails', cost: 1 },
  { id: 'marketing_content', ar: 'المحتوى التسويقي', en: 'Marketing Copy', cost: 1 },
  { id: 'facebook_post', ar: 'منشورات فيسبوك', en: 'Facebook Posts', cost: 1 },
  { id: 'project_ideas', ar: 'أفكار المشاريع', en: 'Project Ideas', cost: 1 },
  { id: 'data_analysis', ar: 'تحليل النصوص والبيانات', en: 'Data Analysis', cost: 2 },
  { id: 'text_to_table', ar: 'تحويل النص إلى جدول', en: 'Text to Table', cost: 1 },
];

export const AiStudioHub: React.FC = () => {
  const { firebaseUser, profile, isRtl, showToast, consumeAiCredits } = useApp();
  const [selectedTool, setSelectedTool] = useState(AI_TOOLS[0]);
  const [prompt, setPrompt] = useState('');
  const [docType, setDocType] = useState('');
  const [length, setLength] = useState<'short' | 'medium' | 'long'>('medium');
  const [tone, setTone] = useState<'formal' | 'professional' | 'persuasive' | 'friendly' | 'academic'>('formal');
  const [outputLang, setOutputLang] = useState<'ar' | 'en'>(isRtl ? 'ar' : 'en');
  const [targetLanguage, setTargetLanguage] = useState('الإنجليزية');
  const [result, setResult] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<WorkspaceRecord[]>([]);

  const loadHistory = async () => {
    if (!firebaseUser) return;
    try {
      const q = query(
        collection(db, 'users', firebaseUser.uid, 'records'),
        where('module', '==', 'ai_history'),
        orderBy('createdAt', 'desc'),
        limit(12)
      );
      const snap = await getDocs(q);
      setHistory(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WorkspaceRecord, 'id'>) })));
    } catch {
      // ignore index fallback
    }
  };

  useEffect(() => {
    void loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseUser]);

  const handleGenerate = async () => {
    if (prompt.trim().length < 4) {
      showToast(isRtl ? 'يرجى كتابة تفاصيل الطلب قبل الإنشاء.' : 'Please describe your request first.', 'error');
      return;
    }
    const ok = await consumeAiCredits(selectedTool.cost, selectedTool.ar);
    if (!ok) return;

    setBusy(true);
    try {
      const res = await authFetch('/api/ai/generate', {
        method: 'POST',
        body: JSON.stringify({
          toolId: selectedTool.id,
          prompt,
          language: outputLang,
          length,
          tone,
          docType,
          targetLanguage,
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'AI request failed');
      const generated = data.text || '';
      setResult(generated);
      if (firebaseUser) {
        await addDoc(collection(db, 'users', firebaseUser.uid, 'records'), {
          ownerId: firebaseUser.uid,
          module: 'ai_history',
          category: selectedTool.id,
          title: `${isRtl ? selectedTool.ar : selectedTool.en}: ${prompt.slice(0, 60)}`,
          payload: { result: generated.slice(0, 12000), prompt: prompt.slice(0, 1000) },
          createdAt: serverTimestamp(),
        }).catch(() => undefined);
        void loadHistory();
      }
      showToast(isRtl ? 'تم إنشاء النتيجة بنجاح!' : 'Generated successfully!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error generating content', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = () => {
    void navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-950 dark:text-white">
            {isRtl ? '02. مركز الذكاء الاصطناعي' : '02. AI Studio'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isRtl
              ? '16 أداة متخصصة لصياغة الكتب الرسمية والبحوث والترجمة والمحتوى مع تصدير فوري إلى Word وPDF.'
              : '16 specialized tools for official drafting, research, translation, and content with Word & PDF export.'}
          </p>
        </div>
        <div className="text-sm text-slate-600 dark:text-slate-300 font-mono tabular-nums">
          {isRtl ? 'الرصيد المتاح:' : 'Credits:'}{' '}
          <span className="font-bold text-blue-700 dark:text-indigo-400">{profile?.aiCreditsRemaining ?? 0}</span>
        </div>
      </div>

      {/* Tool Grid */}
      <div className="flex flex-wrap gap-2">
        {AI_TOOLS.map((t) => {
          const active = selectedTool.id === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setSelectedTool(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-white dark:bg-[#0F172A] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-500/60'
              }`}
            >
              {isRtl ? t.ar : t.en} · {t.cost}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls */}
        <div className="lg:col-span-5 p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="text-base font-bold text-slate-950 dark:text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-600" />
            <span>{isRtl ? selectedTool.ar : selectedTool.en}</span>
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">{isRtl ? 'اللغة' : 'Language'}</label>
              <select
                value={outputLang}
                onChange={(e) => setOutputLang(e.target.value as 'ar' | 'en')}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
              >
                <option value="ar">العربية</option>
                <option value="en">English</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{isRtl ? 'الطول' : 'Length'}</label>
              <select
                value={length}
                onChange={(e) => setLength(e.target.value as 'short' | 'medium' | 'long')}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
              >
                <option value="short">{isRtl ? 'قصير وموجز' : 'Short'}</option>
                <option value="medium">{isRtl ? 'متوسط' : 'Medium'}</option>
                <option value="long">{isRtl ? 'مفصل وشامل' : 'Detailed'}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{isRtl ? 'النبرة' : 'Tone'}</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as typeof tone)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
              >
                <option value="formal">{isRtl ? 'رسمية' : 'Formal'}</option>
                <option value="professional">{isRtl ? 'مهنية' : 'Professional'}</option>
                <option value="persuasive">{isRtl ? 'إقناعية تسويقية' : 'Persuasive'}</option>
                <option value="friendly">{isRtl ? 'ودية' : 'Friendly'}</option>
                <option value="academic">{isRtl ? 'أكاديمية' : 'Academic'}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                {selectedTool.id === 'translate'
                  ? isRtl
                    ? 'اللغة الهدف'
                    : 'Target Language'
                  : isRtl
                    ? 'نوع المستند (اختياري)'
                    : 'Doc Type (optional)'}
              </label>
              <input
                value={selectedTool.id === 'translate' ? targetLanguage : docType}
                onChange={(e) =>
                  selectedTool.id === 'translate'
                    ? setTargetLanguage(e.target.value)
                    : setDocType(e.target.value)
                }
                placeholder={selectedTool.id === 'translate' ? 'English / French' : isRtl ? 'كتاب تأييد، عقد...' : 'Contract, memo...'}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5">
              {isRtl ? 'اكتب تفاصيل الطلب أو النص المراد معالجته' : 'Describe your request or paste text'}
            </label>
            <textarea
              rows={7}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                isRtl
                  ? 'مثال: اكتب كتاباً رسمياً موجهاً إلى مديرية تربية بغداد الرصافة لطلب تأييد استمرار بالخدمة للموظف أحمد علي...'
                  : 'Example: Write a formal official letter requesting employment verification for...'
              }
              className="w-full p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm leading-relaxed outline-none focus:border-blue-600"
            />
          </div>

          <button
            disabled={busy}
            onClick={() => void handleGenerate()}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>
              {busy
                ? isRtl
                  ? 'جارٍ الإنشاء...'
                  : 'Generating...'
                : isRtl
                  ? `إنشاء النتيجة (${selectedTool.cost} رصيد)`
                  : `Generate (${selectedTool.cost} credit)`}
            </span>
          </button>
        </div>

        {/* Result Area */}
        <div className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 flex flex-col min-h-[430px]">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800 mb-4">
            <h3 className="text-sm font-bold text-slate-950 dark:text-white">
              {isRtl ? 'المعاينة والتصدير' : 'Preview & Export'}
            </h3>
            {result && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? (isRtl ? 'تم النسخ' : 'Copied') : isRtl ? 'نسخ' : 'Copy'}</span>
                </button>
                <button
                  onClick={() => void exportToDocx(selectedTool.ar, result, `wisam-${selectedTool.id}.docx`, outputLang === 'ar')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>Word</span>
                </button>
                <button
                  onClick={() => printPlainTextAsPdf(selectedTool.ar, result, outputLang === 'ar')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </button>
                <button
                  onClick={() => exportToTxt(result, `wisam-${selectedTool.id}.txt`)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  TXT
                </button>
              </div>
            )}
          </div>

          {busy ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500 gap-3">
              <Loader2 className="w-6 h-6 animate-spin text-blue-700" />
              <p className="text-sm">{isRtl ? 'جارٍ صياغة النص عبر الذكاء الاصطناعي...' : 'Drafting with AI...'}</p>
            </div>
          ) : result ? (
            <textarea
              value={result}
              onChange={(e) => setResult(e.target.value)}
              dir={outputLang === 'ar' ? 'rtl' : 'ltr'}
              className="flex-1 w-full min-h-[340px] p-4 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-sm leading-loose resize-y"
            />
          ) : (
            <div className="flex-1 flex items-center justify-center text-center text-sm text-slate-400 px-6">
              {isRtl
                ? 'اختر الأداة وأدخل التفاصيل في الجانب، ثم اضغط "إنشاء النتيجة" لمعاينة المخرج وتعديله وتصديره.'
                : 'Select a tool, enter your prompt, and click Generate to review, edit, and export.'}
            </div>
          )}
        </div>
      </div>

      {/* History */}
      {history.length > 0 && (
        <div className="p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-950 dark:text-white mb-4">
            {isRtl ? 'سجل إنشاءاتك السابقة' : 'Saved AI History'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {history.map((h) => (
              <button
                key={h.id}
                onClick={() => setResult(String((h.payload?.result as string) || ''))}
                className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-500 text-start cursor-pointer"
              >
                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{h.title}</p>
                <p className="text-[11px] text-slate-500 mt-1 truncate">
                  {String((h.payload?.result as string) || '').slice(0, 75)}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
