import React, { useState } from 'react';
import {
  Phone,
  Mail,
  MapPin,
  Copy,
  Check,
  ShieldCheck,
  Layers,
  Globe,
  Moon,
  Sun,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Users,
  FileText,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { SERVICE_HUBS } from '../lib/catalog';
import { BrandLogo } from './ui/BrandLogo';

export const FOUNDER_PHOTO =
  '/assets/aistudio/WhatsApp_Image_2026-10-04_at_10.20.28.jpeg_c75d504c_2K_41df7288.jpg';

const FOUNDER_PHONE = '07812636447';
const FOUNDER_EMAIL = 'iipswisam@gmail.com';

interface AboutPageProps {
  embedded?: boolean;
}

export const AboutPage: React.FC<AboutPageProps> = ({ embedded = false }) => {
  const {
    isRtl,
    theme,
    setLanguage,
    toggleTheme,
    firebaseUser,
    handleGoogleSignIn,
    setViewMode,
    setActiveHub,
    settings,
    showToast,
  } = useApp();

  const [copiedField, setCopiedField] = useState<'phone' | 'email' | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const copyValue = (value: string, field: 'phone' | 'email') => {
    void navigator.clipboard.writeText(value);
    setCopiedField(field);
    showToast(
      field === 'phone'
        ? isRtl
          ? 'تم نسخ رقم الهاتف'
          : 'Phone number copied'
        : isRtl
          ? 'تم نسخ البريد الإلكتروني'
          : 'Email address copied',
      'success'
    );
    setTimeout(() => setCopiedField(null), 1800);
  };

  const phoneToDisplay = settings.supportPhone && settings.supportPhone !== '+964 770 000 0000'
    ? settings.supportPhone
    : FOUNDER_PHONE;
  const emailToDisplay = settings.supportEmail || FOUNDER_EMAIL;

  const content = (
    <div className={embedded ? 'space-y-10' : 'max-w-7xl mx-auto px-5 md:px-8 py-10 md:py-16 space-y-16'}>
      {/* Hero / Founder Profile Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-5">
          <div className="h-full min-h-[380px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] flex flex-col">
            <div className="relative flex-1 min-h-[320px] bg-slate-200 dark:bg-slate-800 overflow-hidden">
              {!imgFailed ? (
                <img
                  src={FOUNDER_PHOTO}
                  alt={isRtl ? 'صورة وسام — مؤسس منصة وسام للخدمات الإلكترونية' : 'Wisam — Founder of WISAM SERVICES'}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-violet-950 text-white p-8">
                  <span className="text-4xl font-bold mb-2">W</span>
                  <span className="text-sm text-indigo-200">WISAM SERVICES</span>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent" />
              <div className="absolute bottom-4 start-5 end-5 text-white">
                <h2 className="text-2xl font-bold tracking-tight">
                  {isRtl ? 'وسام' : 'Wisam'}
                </h2>
                <p className="text-xs text-indigo-200 mt-0.5">
                  {isRtl ? 'مؤسس ومدير منصة WISAM SERVICES' : 'Founder & Director · WISAM SERVICES'}
                </p>
              </div>
            </div>

            <div className="p-5 space-y-3 border-t border-slate-200 dark:border-slate-800">
              {/* Phone */}
              <div className="flex items-center justify-between gap-3">
                <a
                  href={`tel:${phoneToDisplay}`}
                  className="flex items-center gap-3 text-sm text-slate-800 dark:text-slate-100 hover:text-blue-700 dark:hover:text-indigo-400 transition-colors min-w-0"
                >
                  <Phone className="w-4 h-4 text-blue-700 dark:text-indigo-400 shrink-0" />
                  <span dir="ltr" className="font-mono tabular-nums font-semibold truncate">
                    {phoneToDisplay}
                  </span>
                </a>
                <button
                  onClick={() => copyValue(phoneToDisplay, 'phone')}
                  aria-label={isRtl ? 'نسخ رقم الهاتف' : 'Copy phone'}
                  className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                >
                  {copiedField === 'phone' ? (
                    <Check className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Email */}
              <div className="flex items-center justify-between gap-3">
                <a
                  href={`mailto:${emailToDisplay}`}
                  className="flex items-center gap-3 text-sm text-slate-800 dark:text-slate-100 hover:text-blue-700 dark:hover:text-indigo-400 transition-colors min-w-0"
                >
                  <Mail className="w-4 h-4 text-blue-700 dark:text-indigo-400 shrink-0" />
                  <span dir="ltr" className="font-mono text-xs sm:text-sm truncate">
                    {emailToDisplay}
                  </span>
                </a>
                <button
                  onClick={() => copyValue(emailToDisplay, 'email')}
                  aria-label={isRtl ? 'نسخ البريد الإلكتروني' : 'Copy email'}
                  className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                >
                  {copiedField === 'email' ? (
                    <Check className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Location */}
              <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{isRtl ? settings.city : 'Baghdad, Iraq'}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            {isRtl ? 'عن الموقع والمؤسس · WISAM SERVICES' : 'About the Platform & Founder'}
          </p>
          <h1 className="text-[clamp(1.9rem,3.4vw,2.9rem)] font-bold leading-[1.2] tracking-tight text-slate-950 dark:text-white [text-wrap:balance] mb-5">
            {isRtl
              ? 'عن منصة وسام للخدمات الإلكترونية'
              : 'About WISAM SERVICES'}
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
            {isRtl
              ? 'أُنشئت منصة WISAM SERVICES (كل خدماتك الرقمية في مكان واحد) لتقديم بيئة عمل رقمية متكاملة وموثوقة لجميع المستخدمين في العراق من أفراد وطلاب وموظفين وأصحاب محلات وشركات ومؤسسات.'
              : 'WISAM SERVICES was created to provide a single, reliable digital workspace for individuals, students, employees, shop owners, and organizations across Iraq.'}
          </p>
          <p className="text-sm md:text-base text-slate-600 dark:text-slate-300 leading-relaxed mb-8">
            {isRtl
              ? 'بدلاً من التنقل بين عشرات البرامج والمواقع المتفرقة لمعالجة ملفات PDF، صياغة الكتب الرسمية، إدارة الحسابات والمخزون، تصميم الشهادات والإعلانات، أو تنظيم شؤون الموظفين والطلاب — تجمع المنصة عشرة مراكز خدمات فعلية تعمل من الهاتف والتابلت والحاسوب بدعم كامل للغة العربية RTL وبتسعير شفاف بالدينار العراقي.'
              : 'Instead of juggling dozens of separate apps for PDF tools, official Arabic letters, accounting, design, HR, and exams, the platform unifies ten working service hubs across mobile, tablet, and desktop with full Arabic RTL support and transparent IQD plans.'}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-6 border-y border-slate-200 dark:border-slate-800 mb-8">
            <div>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">10</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{isRtl ? 'مراكز خدمات' : 'Service Hubs'}</p>
            </div>
            <div>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">120+</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{isRtl ? 'أداة فعلية' : 'Live Tools'}</p>
            </div>
            <div>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">IQD</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{isRtl ? 'أسعار بالدينار' : 'Local Pricing'}</p>
            </div>
            <div>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">RTL</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{isRtl ? 'دعم عربي كامل' : 'Arabic First'}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                if (firebaseUser) {
                  setActiveHub('overview');
                  setViewMode('app');
                } else {
                  void handleGoogleSignIn();
                }
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{firebaseUser ? (isRtl ? 'الانتقال إلى لوحة الخدمات' : 'Open Workspace') : isRtl ? 'ابدأ استخدام المنصة' : 'Get Started'}</span>
              <ArrowIcon className="w-4 h-4" />
            </button>
            <a
              href={`tel:${phoneToDisplay}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-900 text-slate-800 dark:text-slate-100 text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Phone className="w-4 h-4" />
              <span>{isRtl ? 'اتصل مباشرة' : 'Call Directly'}</span>
            </a>
            <a
              href={`mailto:${emailToDisplay}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-900 text-slate-800 dark:text-slate-100 text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Mail className="w-4 h-4" />
              <span>{isRtl ? 'راسلنا عبر البريد' : 'Send Email'}</span>
            </a>
          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="space-y-6">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            {isRtl ? 'قيمنا ومبادئ العمل' : 'Our Principles'}
          </p>
          <h2 className="text-2xl font-bold text-slate-950 dark:text-white">
            {isRtl ? 'لماذا صُممت منصة وسام بهذا الشكل؟' : 'Built Around Trust, Privacy & Utility'}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: ShieldCheck,
              titleAr: 'الخصوصية وعزل البيانات',
              titleEn: 'Strict Data Isolation',
              descAr: 'كل مستخدم يمتلك مساحة عمل مستقلة تماماً لفواتيره وملفاته وموظفيه وطلابه، ولا يمكن لأي حساب آخر الاطلاع عليها.',
              descEn: 'Every account operates in an isolated workspace for invoices, files, staff, and student records.',
            },
            {
              icon: Sparkles,
              titleAr: 'أدوات حقيقية وليست شكلية',
              titleEn: 'Real Working Tools',
              descAr: 'جميع المراكز تنتج ملفات فعلية قابلة للتنزيل والطباعة بصيغ Word وExcel وCSV وPDF وPNG وZIP.',
              descEn: 'Every hub outputs downloadable, print-ready Word, Excel, CSV, PDF, PNG, and ZIP files.',
            },
            {
              icon: Users,
              titleAr: 'مصممة للسوق العراقي',
              titleEn: 'Built for Iraq',
              descAr: 'تسعير واضح بالدينار العراقي، دعم طرق الدفع المحلية (ZainCash، FastPay، FIB، Qi Card)، وكتب رسمية مناسبة للدوائر العراقية.',
              descEn: 'Clear IQD pricing, local payment workflows, and formal Arabic drafting suited to Iraqi institutions.',
            },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <Icon className="w-5 h-5 text-blue-700 dark:text-indigo-400" />
                <h3 className="text-base font-bold text-slate-950 dark:text-white">
                  {isRtl ? item.titleAr : item.titleEn}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {isRtl ? item.descAr : item.descEn}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Brief overview of the 10 hubs */}
      <section className="p-6 md:p-8 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
              {isRtl ? 'نظرة سريعة على المحتوى' : 'Platform Overview'}
            </p>
            <h2 className="text-xl font-bold text-slate-950 dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-blue-700 dark:text-indigo-400" />
              <span>{isRtl ? 'المراكز العشرة التي تضمها المنصة' : 'The Ten Service Hubs'}</span>
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isRtl ? 'اضغط على أي مركز لفتحه مباشرة' : 'Click any hub to open it'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {SERVICE_HUBS.map((hub) => (
            <button
              key={hub.id}
              onClick={() => {
                if (firebaseUser) {
                  setActiveHub(hub.id);
                  setViewMode('app');
                } else {
                  void handleGoogleSignIn().then(() => {
                    setActiveHub(hub.id);
                    setViewMode('app');
                  });
                }
              }}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 hover:border-blue-600/60 text-start transition-colors cursor-pointer"
            >
              <span className="text-[11px] font-mono tabular-nums text-slate-400 block mb-1">{hub.index}</span>
              <span className="text-sm font-semibold text-slate-900 dark:text-white block">
                {isRtl ? hub.nameAr : hub.nameEn}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Direct Support Callout */}
      <section className="p-6 md:p-8 rounded-2xl bg-slate-950 text-white border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-400" />
            <span>{isRtl ? 'تواصل مباشر مع إدارة المنصة — وسام' : 'Direct Contact with Wisam'}</span>
          </h2>
          <p className="text-sm text-slate-300">
            {isRtl
              ? 'للاستفسارات التجارية، الاشتراكات الخاصة بالشركات والمؤسسات، أو الدعم الفني المباشر.'
              : 'For business inquiries, enterprise plans, or direct technical support.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href={`tel:${phoneToDisplay}`}
            dir="ltr"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-mono font-semibold transition-colors whitespace-nowrap"
          >
            <Phone className="w-4 h-4" />
            <span>{phoneToDisplay}</span>
          </a>
          <a
            href={`mailto:${emailToDisplay}`}
            dir="ltr"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-100 text-xs sm:text-sm font-mono transition-colors whitespace-nowrap"
          >
            <Mail className="w-4 h-4" />
            <span>{emailToDisplay}</span>
          </a>
        </div>
      </section>
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070B14] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Strictly 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-slate-50/90 dark:bg-[#070B14]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-8">
          <button onClick={() => setViewMode('landing')} className="whitespace-nowrap shrink-0 cursor-pointer">
            <BrandLogo />
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <button onClick={() => setViewMode('landing')} className="hover:text-blue-700 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              {isRtl ? 'الرئيسية' : 'Home'}
            </button>
            <span className="text-blue-700 dark:text-indigo-400 font-semibold whitespace-nowrap shrink-0">
              {isRtl ? 'عن الموقع' : 'About'}
            </span>
            <button
              onClick={() => {
                if (firebaseUser) {
                  setActiveHub('subscriptions');
                  setViewMode('app');
                } else {
                  setViewMode('landing');
                }
              }}
              className="hover:text-blue-700 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isRtl ? 'الباقات والأسعار' : 'Pricing'}
            </button>
            <a
              href={`mailto:${emailToDisplay}`}
              className="hover:text-blue-700 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0"
            >
              {isRtl ? 'تواصل مباشر' : 'Direct Contact'}
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              onClick={() => (firebaseUser ? setViewMode('app') : void handleGoogleSignIn())}
              className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-blue-700 hover:bg-slate-800 dark:hover:bg-blue-600 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {firebaseUser ? (isRtl ? 'فتح المنصة' : 'Open Workspace') : isRtl ? 'دخول / اشتراك' : 'Sign In / Start'}
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto w-full px-5 md:px-8 pt-6 flex items-center justify-between text-xs">
        <button
          onClick={() => setViewMode('landing')}
          className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400 hover:text-blue-700 dark:hover:text-indigo-400 cursor-pointer"
        >
          <span>{isRtl ? '→ العودة إلى الصفحة الرئيسية' : '← Back to Home'}</span>
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setLanguage(isRtl ? 'en' : 'ar')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{isRtl ? 'English' : 'العربية'}</span>
          </button>
          <button
            onClick={toggleTheme}
            aria-label={isRtl ? 'تبديل المظهر' : 'Toggle theme'}
            className="inline-flex items-center justify-center p-1.5 rounded-md border border-slate-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      <main className="flex-1">{content}</main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] py-8">
        <div className="max-w-7xl mx-auto px-5 md:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <BrandLogo />
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
              {isRtl ? settings.taglineAr : settings.taglineEn} · © {new Date().getFullYear()} WISAM SERVICES
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-slate-600 dark:text-slate-400" dir="ltr">
            <a href={`tel:${phoneToDisplay}`} className="hover:text-blue-700 dark:hover:text-indigo-400">{phoneToDisplay}</a>
            <span aria-hidden="true">·</span>
            <a href={`mailto:${emailToDisplay}`} className="hover:text-blue-700 dark:hover:text-indigo-400">{emailToDisplay}</a>
          </div>
        </div>
      </footer>
    </div>
  );
};
