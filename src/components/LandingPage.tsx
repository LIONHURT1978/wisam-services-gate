import React, { useMemo, useState } from 'react';
import {
  Search,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  FileText,
  Sparkles,
  Calculator,
  Palette,
  Users,
  GraduationCap,
  Megaphone,
  Wrench,
  UserCheck,
  FolderArchive,
  Check,
  ShieldCheck,
  Globe,
  Moon,
  Sun,
  Send,
  Layers,
} from 'lucide-react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useApp } from '../contexts/AppContext';
import {
  FAQ_ITEMS,
  HERO_IMAGE,
  HUB_BIZ_IMAGE,
  HUB_DESIGN_IMAGE,
  HUB_DOCS_IMAGE,
  SERVICE_HUBS,
  SERVICES_CATALOG,
  TESTIMONIALS,
} from '../lib/catalog';
import { formatIqd } from '../lib/exportUtils';
import type { HubId } from '../lib/types';
import { BrandLogo } from './ui/BrandLogo';

const HUB_ICONS: Record<string, React.FC<{ className?: string }>> = {
  documents: FileText,
  ai: Sparkles,
  accounting: Calculator,
  design: Palette,
  hr: Users,
  education: GraduationCap,
  marketing: Megaphone,
  daily: Wrench,
  personal: UserCheck,
  storage: FolderArchive,
};

export const LandingPage: React.FC = () => {
  const {
    language,
    isRtl,
    theme,
    setLanguage,
    toggleTheme,
    firebaseUser,
    handleGoogleSignIn,
    navigateToHub,
    setViewMode,
    plans,
    settings,
    showToast,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactForm, setContactForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactSent, setContactSent] = useState(false);

  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return SERVICES_CATALOG.filter(
      (s) =>
        s.nameAr.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        s.descAr.toLowerCase().includes(q) ||
        s.descEn.toLowerCase().includes(q)
    ).slice(0, 8);
  }, [searchQuery]);

  const handleOpenHub = (hubId: HubId) => {
    if (firebaseUser) {
      navigateToHub(hubId);
    } else {
      void handleGoogleSignIn().then(() => navigateToHub(hubId));
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      contactForm.name.trim().length < 2 ||
      !contactForm.email.includes('@') ||
      contactForm.message.trim().length < 5
    ) {
      showToast(
        isRtl ? 'يرجى تعبئة الاسم والبريد الإلكتروني والرسالة بشكل صحيح.' : 'Please enter valid name, email, and message.',
        'error'
      );
      return;
    }
    setContactSubmitting(true);
    try {
      await addDoc(collection(db, 'contact_messages'), {
        name: contactForm.name.trim(),
        email: contactForm.email.trim(),
        phone: contactForm.phone.trim(),
        message: contactForm.message.trim(),
        createdAt: serverTimestamp(),
      });
      setContactSent(true);
      setContactForm({ name: '', email: '', phone: '', message: '' });
      showToast(
        isRtl ? 'تم استلام رسالتك بنجاح وسيتواصل معك فريق وسام قريباً.' : 'Your message has been sent successfully.',
        'success'
      );
    } catch {
      showToast(
        isRtl ? 'تعذر إرسال الرسالة حالياً. يرجى المحاولة لاحقاً.' : 'Failed to send message. Please try again.',
        'error'
      );
    } finally {
      setContactSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070B14] text-slate-900 dark:text-slate-100">
      {/* Strictly 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-slate-50/90 dark:bg-[#070B14]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand wordmark */}
          <a href="#top" className="whitespace-nowrap shrink-0">
            <BrandLogo />
          </a>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#hubs" className="hover:text-blue-700 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0">
              {isRtl ? 'مراكز الخدمات' : 'Service Hubs'}
            </a>
            <a href="#pricing" className="hover:text-blue-700 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0">
              {isRtl ? 'الباقات والأسعار' : 'Pricing'}
            </a>
            <button
              onClick={() => setViewMode('about')}
              className="hover:text-blue-700 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isRtl ? 'عن الموقع' : 'About'}
            </button>
            <a href="#faq" className="hover:text-blue-700 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0">
              {isRtl ? 'الأسئلة الشائعة' : 'FAQ'}
            </a>
            <a href="#contact" className="hover:text-blue-700 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0">
              {isRtl ? 'اتصل بنا' : 'Contact'}
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            {firebaseUser ? (
              <button
                onClick={() => setViewMode('app')}
                className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isRtl ? 'فتح المنصة' : 'Open Workspace'}
              </button>
            ) : (
              <button
                onClick={() => void handleGoogleSignIn()}
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-blue-700 hover:bg-slate-800 dark:hover:bg-blue-600 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isRtl ? 'دخول / اشتراك' : 'Sign In / Start'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="max-w-7xl mx-auto px-5 md:px-8 pt-10 pb-16 md:pt-14 md:pb-24">
        <div className="flex items-center justify-between gap-4 mb-8 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span>{isRtl ? settings.city : 'Baghdad, Iraq'}</span>
            <span aria-hidden="true">·</span>
            <span>{isRtl ? settings.taglineAr : settings.taglineEn}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setLanguage(isRtl ? 'en' : 'ar')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-900 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{isRtl ? 'English' : 'العربية'}</span>
            </button>
            <button
              onClick={toggleTheme}
              aria-label={isRtl ? 'تبديل المظهر' : 'Toggle theme'}
              className="inline-flex items-center justify-center p-1.5 rounded-md border border-slate-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-900 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <h1 className="text-[clamp(2.15rem,3.8vw,3.4rem)] font-bold leading-[1.18] tracking-tight text-slate-950 dark:text-white [text-wrap:balance] mb-5">
              {isRtl
                ? 'منصة وسام للخدمات الإلكترونية في العراق'
                : 'WISAM SERVICES for Digital Work in Iraq'}
            </h1>
            <p className="text-base md:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl mb-8">
              {isRtl
                ? 'عشرة مراكز خدمات رقمية في حساب واحد: معالجة ملفات PDF، مساعد ذكي للكتب الرسمية، محاسبة ومخزون، محرر تصميم، موارد بشرية، اختبارات تعليمية، تسويق، أدوات يومية، وتخزين سحابي معزول.'
                : 'Ten digital service hubs in one subscription: real PDF processing, AI document drafting, accounting & inventory, design editor, HR & payroll, online exams, marketing, daily utilities, and isolated storage.'}
            </p>

            {/* Primary CTA */}
            <div className="flex flex-wrap items-center gap-4 mb-8">
              <button
                onClick={() => (firebaseUser ? setViewMode('app') : void handleGoogleSignIn())}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{firebaseUser ? (isRtl ? 'الانتقال إلى لوحة الخدمات' : 'Go to Workspace') : isRtl ? 'ابدأ الاشتراك المجاني الآن' : 'Start Free Account'}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>
              <a
                href="#pricing"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-900 text-slate-800 dark:text-slate-100 text-sm font-medium transition-colors whitespace-nowrap"
              >
                {isRtl ? 'مقارنة الباقات بالدينار' : 'Compare IQD Plans'}
              </a>
            </div>

            {/* Real Platform Service Search */}
            <div className="relative max-w-xl">
              <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isRtl
                    ? 'ابحث عن خدمة: دمج PDF، كتاب رسمي، فاتورة، CV، باركود...'
                    : 'Search any service: Merge PDF, Official letter, Invoice, CV, QR...'
                }
                className="w-full ps-10 pe-4 py-3 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none"
              />
              {filteredServices.length > 0 && (
                <div className="absolute top-full mt-2 start-0 end-0 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl z-30 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredServices.map((svc) => (
                    <button
                      key={svc.id}
                      onClick={() => {
                        setSearchQuery('');
                        handleOpenHub(svc.hubId);
                      }}
                      className="w-full px-4 py-3 text-start hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                          {isRtl ? svc.nameAr : svc.nameEn}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {isRtl ? svc.descAr : svc.descEn}
                        </p>
                      </div>
                      <ArrowIcon className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-72 sm:h-96 lg:h-full min-h-[360px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-slate-900 via-blue-950 to-violet-950">
              <img
                src={HERO_IMAGE}
                alt={isRtl ? 'مكتب رقمي حديث في بغداد يوضح منصة وسام' : 'Modern executive digital studio in Baghdad'}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-transparent" />
              <div className="absolute bottom-5 start-5 end-5 text-white">
                <p className="text-sm font-medium text-indigo-200 mb-1">
                  {isRtl ? 'جاهز للعمل من الهاتف والتابلت والحاسوب' : 'Built for mobile, tablet & desktop workflows'}
                </p>
                <p className="text-base font-semibold">
                  {isRtl
                    ? 'معالجة حقيقية للملفات · ذكاء اصطناعي عربي · عزل كامل لبيانات كل حساب'
                    : 'Real file processing · Arabic AI drafting · Strict per-account data isolation'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Clean 4-column summary strip below hero */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mt-12 pt-10 border-t border-slate-200 dark:border-slate-800">
          {[
            { num: '10', labelAr: 'مراكز خدمات متكاملة', labelEn: 'Integrated service hubs' },
            { num: '120+', labelAr: 'أداة ووظيفة فعلية قابلة للتصدير', labelEn: 'Real exportable tools' },
            { num: 'IQD', labelAr: 'تسعير شهري بالدينار العراقي', labelEn: 'Monthly IQD pricing' },
            { num: 'RTL / LTR', labelAr: 'عربي افتراضي وإنجليزي كامل', labelEn: 'Full Arabic & English' },
          ].map((item, idx) => (
            <div key={idx}>
              <p className="text-2xl md:text-3xl font-bold text-slate-950 dark:text-white font-mono tabular-nums">
                {item.num}
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                {isRtl ? item.labelAr : item.labelEn}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Asymmetric Bento Showcase */}
      <section className="max-w-7xl mx-auto px-5 md:px-8 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
          <div className="md:col-span-7 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] flex flex-col">
            <div className="h-56 overflow-hidden bg-slate-900">
              <img
                src={HUB_DOCS_IMAGE}
                alt={isRtl ? 'المستندات والذكاء الاصطناعي' : 'Documents and AI Studio'}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-7 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                  {isRtl ? 'المركزان 01 و02 · مستندات وذكاء اصطناعي' : 'Hubs 01 & 02 · Documents & AI'}
                </p>
                <h2 className="text-xl font-bold text-slate-950 dark:text-white mb-2">
                  {isRtl
                    ? 'معالجة ملفات PDF حقيقية وصياغة الكتب الرسمية بالذكاء الاصطناعي'
                    : 'Real PDF processing and AI-assisted official Arabic drafting'}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isRtl
                    ? 'ادمج، قسّم، دوّر، احذف، وضع علامة مائية، واستخرج النصوص العربية OCR. ثم صدّر النتائج مباشرة إلى Word (.docx) أو Excel (.xlsx) أو PDF جاهز للطباعة.'
                    : 'Merge, split, rotate, delete, watermark PDFs, and run Arabic OCR. Export outputs directly to Word (.docx), Excel (.xlsx), CSV, or printable PDF.'}
                </p>
              </div>
              <button
                onClick={() => handleOpenHub('documents')}
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-indigo-400 hover:underline self-start cursor-pointer"
              >
                <span>{isRtl ? 'افتح مركز المستندات والملفات' : 'Open Documents Hub'}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="md:col-span-5 flex flex-col gap-6">
            <div className="flex-1 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] flex flex-col">
              <div className="h-36 overflow-hidden bg-slate-900">
                <img
                  src={HUB_BIZ_IMAGE}
                  alt={isRtl ? 'المحاسبة والموارد البشرية' : 'Accounting and HR'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  {isRtl ? 'المحاسبة والموارد البشرية' : 'Accounting & HR'}
                </p>
                <h3 className="text-base font-bold text-slate-950 dark:text-white mb-1.5">
                  {isRtl ? 'فواتير ومخزون ورواتب معزولة تماماً' : 'Isolated invoices, inventory & payroll'}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isRtl ? 'ملف أعمال مستقل لكل مستخدم مع حساب الأرباح والخسائر والديون وبطاقات الموظفين.' : 'Dedicated private workspace per business with P&L, debts, and employee ID cards.'}
                </p>
              </div>
            </div>

            <div className="flex-1 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] flex flex-col">
              <div className="h-36 overflow-hidden bg-slate-200 dark:bg-slate-800">
                <img
                  src={HUB_DESIGN_IMAGE}
                  alt={isRtl ? 'محرر التصميم والإبداع' : 'Design Studio'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  {isRtl ? 'التصميم والإبداع' : 'Design Studio'}
                </p>
                <h3 className="text-base font-bold text-slate-950 dark:text-white mb-1.5">
                  {isRtl ? 'محرر تصميم تفاعلي يعمل داخل المتصفح' : 'Interactive browser design studio'}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isRtl ? 'حرّك العناصر وغيّر أحجامها وألوانها ودورانها وصدّر المنشورات والشهادات بدقة عالية.' : 'Move, resize, rotate text and shapes with ready templates and PNG/SVG export.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* All 10 Service Hubs */}
      <section id="hubs" className="bg-white dark:bg-[#0B1221] border-y border-slate-200 dark:border-slate-800/80 py-20">
        <div className="max-w-7xl mx-auto px-5 md:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                {isRtl ? 'جميع المراكز في منصة واحدة' : 'Complete Digital Suite'}
              </p>
              <h2 className="text-2xl md:text-3xl font-bold text-slate-950 dark:text-white [text-wrap:balance]">
                {isRtl ? 'مراكز الخدمات العشرة في WISAM SERVICES' : 'Ten Core Service Hubs'}
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md">
              {isRtl
                ? 'كل مركز مصمم ليكون عملياً ومباشراً للأفراد والطلاب والموظفين وأصحاب المحلات والشركات في العراق.'
                : 'Each hub delivers practical tools for individuals, students, employees, shops, and enterprises.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
            {SERVICE_HUBS.map((hub) => {
              const Icon = HUB_ICONS[hub.id] || Layers;
              return (
                <button
                  key={hub.id}
                  onClick={() => handleOpenHub(hub.id)}
                  className="text-start p-5 rounded-xl bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 hover:border-blue-600/60 dark:hover:border-indigo-500/60 transition-all group flex flex-col justify-between cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-mono tabular-nums text-slate-400">{hub.index}</span>
                      <Icon className="w-5 h-5 text-blue-700 dark:text-indigo-400" />
                    </div>
                    <h3 className="text-base font-bold text-slate-950 dark:text-white mb-2 group-hover:text-blue-700 dark:group-hover:text-indigo-300 transition-colors">
                      {isRtl ? hub.nameAr : hub.nameEn}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {isRtl ? hub.descAr : hub.descEn}
                    </p>
                  </div>
                  <div className="mt-5 pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="tabular-nums">
                      {hub.toolsCount} {isRtl ? 'أداة' : 'tools'}
                    </span>
                    <ArrowIcon className="w-3.5 h-3.5 group-hover:text-blue-700 dark:group-hover:text-indigo-400 transition-colors" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Testimonials (Claim-to-Proof Adjacency) */}
      <section className="max-w-7xl mx-auto px-5 md:px-8 py-20">
        <div className="mb-10">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
            {isRtl ? 'تجارب من السوق العراقي' : 'Iraqi User Feedback'}
          </p>
          <h2 className="text-2xl md:text-3xl font-bold text-slate-950 dark:text-white">
            {isRtl ? 'آراء المستخدمين وأصحاب الأعمال' : 'Trusted Across Iraq'}
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((item, idx) => (
            <figure
              key={idx}
              className="p-6 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 flex flex-col justify-between"
            >
              <blockquote className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed mb-6">
                "{item.quote}"
              </blockquote>
              <figcaption className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <p className="text-sm font-bold text-slate-900 dark:text-white">{item.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.role}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Pricing Section in IQD */}
      <section id="pricing" className="bg-white dark:bg-[#0B1221] border-y border-slate-200 dark:border-slate-800/80 py-20">
        <div className="max-w-7xl mx-auto px-5 md:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
              {isRtl ? 'اشتراكات شهرية شفافة بالدينار العراقي' : 'Transparent Monthly IQD Pricing'}
            </p>
            <h2 className="text-2xl md:text-3xl font-bold text-slate-950 dark:text-white mb-3">
              {isRtl ? 'اختر الباقة المناسبة لعملك' : 'Choose the Right Plan'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {isRtl
                ? 'طرق الدفع المعتمدة: ZainCash · FastPay · FIB · Qi Card · تحويل يدوي مع مراجعة الإدارة قبل التفعيل.'
                : 'Accepted payments: ZainCash · FastPay · FIB · Qi Card · Manual transfer verified by admin.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
            {plans.filter((p) => p.isActive).map((plan) => (
              <div
                key={plan.id}
                className={`p-6 rounded-2xl border flex flex-col justify-between ${
                  plan.highlighted
                    ? 'bg-slate-950 text-white border-blue-600'
                    : 'bg-slate-50 dark:bg-[#0F172A] text-slate-900 dark:text-white border-slate-200 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-lg font-bold">{isRtl ? plan.nameAr : plan.nameEn}</h3>
                    {plan.highlighted && (
                      <span className="text-xs font-medium text-indigo-300">
                        {isRtl ? 'الأكثر طلباً' : 'Popular'}
                      </span>
                    )}
                  </div>
                  <p className={`text-xs mb-6 ${plan.highlighted ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'}`}>
                    {isRtl ? plan.audienceAr : plan.audienceEn}
                  </p>

                  <div className="mb-6 pb-6 border-b border-current/10">
                    <span className="text-3xl font-bold font-mono tabular-nums">
                      {plan.priceIqd === 0 ? (isRtl ? 'مجاني' : 'Free') : formatIqd(plan.priceIqd, language)}
                    </span>
                    {plan.priceIqd > 0 && (
                      <span className={`text-xs ms-1.5 ${plan.highlighted ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'}`}>
                        {isRtl ? '/ شهرياً' : '/ month'}
                      </span>
                    )}
                  </div>

                  <ul className="space-y-3 text-xs leading-relaxed mb-8">
                    {(isRtl ? plan.featuresAr : plan.featuresEn).map((feat, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            plan.highlighted ? 'text-indigo-400' : 'text-blue-700 dark:text-indigo-400'
                          }`}
                        />
                        <span className={plan.highlighted ? 'text-slate-200' : 'text-slate-700 dark:text-slate-300'}>
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  onClick={() => handleOpenHub('subscriptions')}
                  className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    plan.highlighted
                      ? 'bg-blue-600 hover:bg-blue-500 text-white'
                      : 'bg-slate-900 dark:bg-blue-700 hover:bg-slate-800 dark:hover:bg-blue-600 text-white'
                  }`}
                >
                  {isRtl ? 'اشترك الآن' : 'Subscribe Now'}
                </button>
              </div>
            ))}
          </div>

          {/* Comparison matrix */}
          <div className="mt-12 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-sm">
              <thead className="bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200">
                <tr>
                  <th className="py-3 px-4 text-start font-semibold">{isRtl ? 'المعيار' : 'Limit'}</th>
                  {plans.map((p) => (
                    <th key={p.id} className="py-3 px-4 text-start font-semibold">
                      {isRtl ? p.nameAr : p.nameEn}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                <tr>
                  <td className="py-3 px-4 font-medium">{isRtl ? 'رصيد الذكاء الاصطناعي / شهر' : 'AI Credits / month'}</td>
                  {plans.map((p) => (
                    <td key={p.id} className="py-3 px-4 font-mono tabular-nums">{p.aiCreditsMonthly.toLocaleString()}</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium">{isRtl ? 'مساحة التخزين المعزولة' : 'Isolated Storage'}</td>
                  {plans.map((p) => (
                    <td key={p.id} className="py-3 px-4 font-mono tabular-nums">
                      {p.storageLimitMb >= 1024 ? `${(p.storageLimitMb / 1024).toFixed(0)} GB` : `${p.storageLimitMb} MB`}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium">{isRtl ? 'العمليات الشهرية المسموحة' : 'Monthly Operations'}</td>
                  {plans.map((p) => (
                    <td key={p.id} className="py-3 px-4 font-mono tabular-nums">{p.monthlyOperationsLimit.toLocaleString()}</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium">{isRtl ? 'مدة الاشتراك' : 'Billing Cycle'}</td>
                  {plans.map((p) => (
                    <td key={p.id} className="py-3 px-4 tabular-nums">
                      {p.durationDays} {isRtl ? 'يوماً' : 'days'}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FAQ + Contact */}
      <section id="faq" className="max-w-7xl mx-auto px-5 md:px-8 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6">
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
              {isRtl ? 'أسئلة متكررة' : 'Common Questions'}
            </p>
            <h2 className="text-2xl font-bold text-slate-950 dark:text-white mb-6">
              {isRtl ? 'الأسئلة الشائعة' : 'Frequently Asked Questions'}
            </h2>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
              {FAQ_ITEMS.map((item, idx) => (
                <div key={idx}>
                  <button
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="w-full py-4 flex items-center justify-between gap-4 text-start cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {isRtl ? item.qAr : item.qEn}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                        openFaq === idx ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {openFaq === idx && (
                    <p className="pb-4 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {isRtl ? item.aAr : item.aEn}
                    </p>
                  )}
                </div>
              ))}
            </div>
            <div className="mt-8 p-5 rounded-xl bg-slate-100/80 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-blue-700 dark:text-indigo-400 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {isRtl
                  ? 'حماية كاملة للبيانات: يتم عزل ملفات وفواتير وسجلات كل حساب وتُدار عمليات الدفع عبر التحقق الإداري الصريح قبل تفعيل الاشتراك.'
                  : 'Data protection built in: all files, invoices, and records are strictly isolated per account, and payments require verification prior to activation.'}
              </p>
            </div>
          </div>

          <div id="contact" className="lg:col-span-6 p-7 md:p-8 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
              {isRtl ? 'تواصل مباشر' : 'Get in Touch'}
            </p>
            <h2 className="text-2xl font-bold text-slate-950 dark:text-white mb-2">
              {isRtl ? 'اتصل بفريق وسام' : 'Contact WISAM SERVICES'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
              {settings.supportEmail} · {settings.supportPhone}
            </p>

            {contactSent ? (
              <div className="py-10 text-center">
                <p className="text-base font-bold text-emerald-700 dark:text-emerald-400 mb-2">
                  {isRtl ? 'شكراً لتواصلك معنا' : 'Thank you for reaching out'}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-5">
                  {isRtl ? 'تم حفظ رسالتك وسنرد عليك في أقرب وقت.' : 'Your inquiry has been saved and our team will reply soon.'}
                </p>
                <button
                  onClick={() => setContactSent(false)}
                  className="text-sm font-medium text-blue-700 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  {isRtl ? 'إرسال رسالة أخرى' : 'Send another message'}
                </button>
              </div>
            ) : (
              <form onSubmit={(e) => void handleContactSubmit(e)} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      {isRtl ? 'الاسم الكامل' : 'Full Name'}
                    </label>
                    <input
                      type="text"
                      required
                      value={contactForm.name}
                      onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      {isRtl ? 'رقم الهاتف (اختياري)' : 'Phone (optional)'}
                    </label>
                    <input
                      type="tel"
                      value={contactForm.phone}
                      onChange={(e) => setContactForm((p) => ({ ...p, phone: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-blue-600"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {isRtl ? 'البريد الإلكتروني' : 'Email Address'}
                  </label>
                  <input
                    type="email"
                    required
                    value={contactForm.email}
                    onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {isRtl ? 'رسالتك' : 'Message'}
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={contactForm.message}
                    onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-blue-600 resize-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={contactSubmitting}
                  className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{contactSubmitting ? (isRtl ? 'جارٍ الإرسال...' : 'Sending...') : isRtl ? 'إرسال الرسالة' : 'Send Message'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] py-10">
        <div className="max-w-7xl mx-auto px-5 md:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <BrandLogo />
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              {isRtl ? settings.taglineAr : settings.taglineEn} · © {new Date().getFullYear()} WISAM SERVICES
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600 dark:text-slate-400">
            <a href="#hubs" className="hover:text-blue-700 dark:hover:text-indigo-400">{isRtl ? 'الخدمات' : 'Services'}</a>
            <a href="#pricing" className="hover:text-blue-700 dark:hover:text-indigo-400">{isRtl ? 'الأسعار' : 'Pricing'}</a>
            <button onClick={() => setViewMode('about')} className="hover:text-blue-700 dark:hover:text-indigo-400 cursor-pointer">{isRtl ? 'عن الموقع' : 'About'}</button>
            <a href="#faq" className="hover:text-blue-700 dark:hover:text-indigo-400">{isRtl ? 'الأسئلة' : 'FAQ'}</a>
            <a href="#contact" className="hover:text-blue-700 dark:hover:text-indigo-400">{isRtl ? 'الدعم' : 'Support'}</a>
          </div>
        </div>
      </footer>
    </div>
  );
};
