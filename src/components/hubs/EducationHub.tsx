import React, { useEffect, useState } from 'react';
import { addDoc, collection, deleteDoc, doc, getDocs, limit, orderBy, query, serverTimestamp, where } from 'firebase/firestore';
import { Plus, Trash2, Printer, FileSpreadsheet, CheckCircle2 } from 'lucide-react';
import { db } from '../../lib/firebase';
import { useApp } from '../../contexts/AppContext';
import { exportToExcel, printDocumentHtml } from '../../lib/exportUtils';
import type { WorkspaceRecord } from '../../lib/types';

type EduTab = 'questions' | 'quiz' | 'students' | 'certificate' | 'schedule';

export const EducationHub: React.FC = () => {
  const { firebaseUser, isRtl, showToast } = useApp();
  const [tab, setTab] = useState<EduTab>('questions');
  const [records, setRecords] = useState<WorkspaceRecord[]>([]);

  // Question builder
  const [qText, setQText] = useState('');
  const [qType, setQType] = useState<'mcq' | 'tf' | 'essay'>('mcq');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [correct, setCorrect] = useState('A');

  // Auto-graded quiz state
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [quizScore, setQuizScore] = useState<{ score: number; total: number } | null>(null);

  // Student / Certificate
  const [studentName, setStudentName] = useState('');
  const [studentGrade, setStudentGrade] = useState('');
  const [certCourse, setCertCourse] = useState('دورة المهارات الرقمية الاحترافية');

  // Schedule
  const [schedDay, setSchedDay] = useState('الأحد');
  const [schedSubject, setSchedSubject] = useState('');
  const [schedTime, setSchedTime] = useState('09:00');

  const load = async () => {
    if (!firebaseUser) return;
    try {
      const q = query(
        collection(db, 'users', firebaseUser.uid, 'records'),
        where('module', '==', 'education'),
        orderBy('createdAt', 'desc'),
        limit(150)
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

  const questions = records.filter((r) => r.category === 'question');
  const students = records.filter((r) => r.category === 'student');
  const schedules = records.filter((r) => r.category === 'schedule');

  const addQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !qText.trim()) return;
    await addDoc(collection(db, 'users', firebaseUser.uid, 'records'), {
      ownerId: firebaseUser.uid,
      module: 'education',
      category: 'question',
      title: qText.trim(),
      payload: { qType, optA, optB, optC, correct },
      createdAt: serverTimestamp(),
    });
    setQText('');
    setOptA('');
    setOptB('');
    setOptC('');
    await load();
    showToast(isRtl ? 'تمت إضافة السؤال إلى بنك الأسئلة.' : 'Question added.', 'success');
  };

  const addStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !studentName.trim()) return;
    await addDoc(collection(db, 'users', firebaseUser.uid, 'records'), {
      ownerId: firebaseUser.uid,
      module: 'education',
      category: 'student',
      title: studentName.trim(),
      amount: Number(studentGrade || 0),
      createdAt: serverTimestamp(),
    });
    setStudentName('');
    setStudentGrade('');
    await load();
    showToast(isRtl ? 'تمت إضافة الطالب بنجاح.' : 'Student saved.', 'success');
  };

  const addSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !schedSubject.trim()) return;
    await addDoc(collection(db, 'users', firebaseUser.uid, 'records'), {
      ownerId: firebaseUser.uid,
      module: 'education',
      category: 'schedule',
      title: schedSubject.trim(),
      payload: { day: schedDay, time: schedTime },
      createdAt: serverTimestamp(),
    });
    setSchedSubject('');
    await load();
  };

  const gradeQuiz = () => {
    const gradable = questions.filter((q) => q.payload?.qType !== 'essay');
    let score = 0;
    for (const q of gradable) {
      if ((answers[q.id] || '').toUpperCase() === String(q.payload?.correct || '').toUpperCase()) {
        score += 1;
      }
    }
    setQuizScore({ score, total: gradable.length });
    showToast(
      isRtl ? `النتيجة الآلية: ${score} من ${gradable.length}` : `Auto-graded score: ${score}/${gradable.length}`,
      'success'
    );
  };

  const printCertificate = () => {
    const html = `
      <div class="cert-frame">
        <p style="color:#475569;font-size:14px;margin-bottom:20px;">منصة وسام للخدمات الإلكترونية — WISAM SERVICES</p>
        <h1 style="font-size:32px;color:#1e3a8a;margin:16px 0;">شهادة إتمام وتقدير</h1>
        <p style="font-size:16px;margin:24px 0 8px;">تشهد الإدارة بأن</p>
        <h2 style="font-size:28px;color:#0f172a;margin:8px 0 24px;">${studentName || 'اسم الطالب الكامل'}</h2>
        <p style="font-size:16px;line-height:1.9;">قد أتم بنجاح متطلبات: <strong>${certCourse}</strong><br/>وبتقدير / درجة: <strong>${studentGrade || 'امتياز'}</strong></p>
        <div style="margin-top:60px;display:flex;justify-content:space-around;">
          <span>التاريخ: ${new Date().toLocaleDateString('ar-IQ')}</span>
          <span>التوقيع والختم</span>
        </div>
      </div>`;
    printDocumentHtml('شهادة تقدير', html, true);
  };

  const tabs: { id: EduTab; ar: string; en: string }[] = [
    { id: 'questions', ar: 'بنك الأسئلة', en: 'Question Bank' },
    { id: 'quiz', ar: 'الاختبار والتصحيح الآلي', en: 'Auto-Graded Quiz' },
    { id: 'students', ar: 'الطلاب والنتائج', en: 'Students & Scores' },
    { id: 'certificate', ar: 'إنشاء الشهادات', en: 'Certificates' },
    { id: 'schedule', ar: 'الجداول الدراسية', en: 'Schedules' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950 dark:text-white">
          {isRtl ? '06. الخدمات التعليمية' : '06. Education Services'}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {isRtl ? 'بنك أسئلة، اختبارات بتصحيح آلي، إدارة طلاب، شهادات للطباعة، وجداول دراسية.' : 'Question bank, auto-graded exams, student scores, certificates & schedules.'}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
              tab === t.id ? 'bg-blue-700 text-white border-blue-700' : 'bg-white dark:bg-[#0F172A] border-slate-200 dark:border-slate-800'
            }`}
          >
            {isRtl ? t.ar : t.en}
          </button>
        ))}
      </div>

      {tab === 'questions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={(e) => void addQuestion(e)} className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="text-base font-bold">{isRtl ? 'إضافة سؤال جديد' : 'Add Question'}</h2>
            <select value={qType} onChange={(e) => setQType(e.target.value as typeof qType)} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
              <option value="mcq">{isRtl ? 'اختيار من متعدد' : 'Multiple Choice'}</option>
              <option value="tf">{isRtl ? 'صح / خطأ' : 'True / False'}</option>
              <option value="essay">{isRtl ? 'سؤال مقالي' : 'Essay'}</option>
            </select>
            <textarea required rows={3} value={qText} onChange={(e) => setQText(e.target.value)} placeholder={isRtl ? 'نص السؤال' : 'Question text'} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
            {qType === 'mcq' && (
              <div className="space-y-2">
                <input value={optA} onChange={(e) => setOptA(e.target.value)} placeholder="A" className="w-full px-3 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
                <input value={optB} onChange={(e) => setOptB(e.target.value)} placeholder="B" className="w-full px-3 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
                <input value={optC} onChange={(e) => setOptC(e.target.value)} placeholder="C" className="w-full px-3 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
                <select value={correct} onChange={(e) => setCorrect(e.target.value)} className="w-full px-3 py-2 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
                  <option value="A">{isRtl ? 'الإجابة الصحيحة: A' : 'Correct: A'}</option>
                  <option value="B">{isRtl ? 'الإجابة الصحيحة: B' : 'Correct: B'}</option>
                  <option value="C">{isRtl ? 'الإجابة الصحيحة: C' : 'Correct: C'}</option>
                </select>
              </div>
            )}
            {qType === 'tf' && (
              <select value={correct} onChange={(e) => setCorrect(e.target.value)} className="w-full px-3 py-2 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
                <option value="T">{isRtl ? 'صح' : 'True'}</option>
                <option value="F">{isRtl ? 'خطأ' : 'False'}</option>
              </select>
            )}
            <button type="submit" className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer">
              <Plus className="w-4 h-4" /> {isRtl ? 'حفظ السؤال' : 'Save Question'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {questions.length === 0 ? (
              <div className="p-10 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500">
                {isRtl ? 'أضف أسئلة إلى بنك الأسئلة لتشغيل الاختبار الآلي.' : 'Add questions to power your auto-graded quiz.'}
              </div>
            ) : (
              questions.map((q, idx) => (
                <div key={q.id} className="p-4 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{idx + 1}. {q.title}</p>
                    <p className="text-xs text-slate-500 mt-1">{String(q.payload?.qType).toUpperCase()} · {isRtl ? `الصحيح: ${String(q.payload?.correct || 'مقالي')}` : `Answer: ${String(q.payload?.correct || 'Essay')}`}</p>
                  </div>
                  <button
                    onClick={async () => {
                      if (!firebaseUser) return;
                      await deleteDoc(doc(db, 'users', firebaseUser.uid, 'records', q.id));
                      await load();
                    }}
                    className="text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'quiz' && (
        <div className="p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-5">
          {questions.length === 0 ? (
            <p className="text-sm text-slate-500">{isRtl ? 'أضف أسئلة أولاً من تبويب بنك الأسئلة.' : 'Add questions in the Question Bank first.'}</p>
          ) : (
            <>
              {questions.map((q, idx) => (
                <div key={q.id} className="pb-4 border-b border-slate-100 dark:border-slate-800 space-y-2">
                  <p className="text-sm font-semibold">{idx + 1}. {q.title}</p>
                  {q.payload?.qType === 'mcq' && (
                    <div className="flex flex-wrap gap-3 text-sm">
                      {[['A', q.payload?.optA], ['B', q.payload?.optB], ['C', q.payload?.optC]].map(([k, val]) => (
                        <label key={String(k)} className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input type="radio" name={q.id} checked={answers[q.id] === k} onChange={() => setAnswers((p) => ({ ...p, [q.id]: String(k) }))} />
                          <span>{String(k)}: {String(val || '')}</span>
                        </label>
                      ))}
                    </div>
                  )}
                  {q.payload?.qType === 'tf' && (
                    <div className="flex gap-4 text-sm">
                      <label className="inline-flex items-center gap-1.5"><input type="radio" name={q.id} checked={answers[q.id] === 'T'} onChange={() => setAnswers((p) => ({ ...p, [q.id]: 'T' }))} /> {isRtl ? 'صح' : 'True'}</label>
                      <label className="inline-flex items-center gap-1.5"><input type="radio" name={q.id} checked={answers[q.id] === 'F'} onChange={() => setAnswers((p) => ({ ...p, [q.id]: 'F' }))} /> {isRtl ? 'خطأ' : 'False'}</label>
                    </div>
                  )}
                  {q.payload?.qType === 'essay' && (
                    <textarea rows={2} value={answers[q.id] || ''} onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))} className="w-full p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm" />
                  )}
                </div>
              ))}
              <button onClick={gradeQuiz} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer">
                <CheckCircle2 className="w-4 h-4" /> {isRtl ? 'تصحيح الإجابات آلياً' : 'Grade Automatically'}
              </button>
              {quizScore && (
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-bold">
                  {isRtl ? `النتيجة النهائية: ${quizScore.score} من ${quizScore.total}` : `Final Score: ${quizScore.score} / ${quizScore.total}`}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {tab === 'students' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={(e) => void addStudent(e)} className="lg:col-span-4 p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="text-base font-bold">{isRtl ? 'إضافة طالب ونتيجة' : 'Add Student Score'}</h2>
            <input required value={studentName} onChange={(e) => setStudentName(e.target.value)} placeholder={isRtl ? 'اسم الطالب' : 'Student Name'} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
            <input type="number" value={studentGrade} onChange={(e) => setStudentGrade(e.target.value)} placeholder={isRtl ? 'الدرجة (من 100)' : 'Score (/100)'} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono" />
            <button type="submit" className="w-full py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer">{isRtl ? 'حفظ الطالب' : 'Save Student'}</button>
            <button
              type="button"
              onClick={() => {
                if (students.length) exportToExcel(students.map((s) => ({ الطالب: s.title, الدرجة: s.amount || 0 })), 'النتائج', 'wisam-students.xlsx');
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" /> {isRtl ? 'تصدير النتائج Excel' : 'Export Scores Excel'}
            </button>
          </form>
          <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            {students.length === 0 ? (
              <p className="p-10 text-center text-sm text-slate-500">{isRtl ? 'لا يوجد طلاب مضافون بعد.' : 'No students yet.'}</p>
            ) : (
              students.map((s) => (
                <div key={s.id} className="px-5 py-3 flex items-center justify-between text-sm">
                  <span className="font-medium">{s.title}</span>
                  <span className="font-mono tabular-nums font-bold text-blue-700 dark:text-indigo-400">{s.amount ?? 0} / 100</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'certificate' && (
        <div className="p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-4 max-w-xl">
          <h2 className="text-base font-bold">{isRtl ? 'توليد وطباعة شهادة تقدير' : 'Generate Printable Certificate'}</h2>
          <input value={studentName} onChange={(e) => setStudentName(e.target.value)} placeholder={isRtl ? 'اسم الطالب / المكرّم' : 'Recipient Name'} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          <input value={certCourse} onChange={(e) => setCertCourse(e.target.value)} placeholder={isRtl ? 'اسم الدورة أو المادة' : 'Course / Achievement'} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          <input value={studentGrade} onChange={(e) => setStudentGrade(e.target.value)} placeholder={isRtl ? 'التقدير (مثال: امتياز)' : 'Grade (e.g. Excellent)'} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          <button onClick={printCertificate} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer">
            <Printer className="w-4 h-4" /> {isRtl ? 'معاينة وطباعة / PDF' : 'Print / Save PDF'}
          </button>
        </div>
      )}

      {tab === 'schedule' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={(e) => void addSchedule(e)} className="lg:col-span-4 p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="text-base font-bold">{isRtl ? 'إضافة حصة / درس' : 'Add Schedule Slot'}</h2>
            <select value={schedDay} onChange={(e) => setSchedDay(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
              {['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'السبت'].map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <input required value={schedSubject} onChange={(e) => setSchedSubject(e.target.value)} placeholder={isRtl ? 'اسم المادة' : 'Subject'} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
            <input type="time" value={schedTime} onChange={(e) => setSchedTime(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono" />
            <button type="submit" className="w-full py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer">{isRtl ? 'إضافة' : 'Add'}</button>
          </form>
          <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            {schedules.length === 0 ? (
              <p className="p-10 text-center text-sm text-slate-500">{isRtl ? 'لا توجد حصص مجدولة بعد.' : 'No scheduled slots yet.'}</p>
            ) : (
              schedules.map((s) => (
                <div key={s.id} className="px-5 py-3 flex items-center justify-between text-sm">
                  <span><strong>{String(s.payload?.day)}</strong> · {s.title}</span>
                  <span className="font-mono text-xs text-slate-500">{String(s.payload?.time)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
