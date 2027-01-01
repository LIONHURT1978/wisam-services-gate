import React, { useState } from 'react';
import {
  LayoutDashboard,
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
  CreditCard,
  LifeBuoy,
  Shield,
  Menu,
  X,
  Moon,
  Sun,
  Globe,
  LogOut,
  ChevronRight,
  ChevronLeft,
  Home,
  User,
  Info,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { DEFAULT_AVATAR, SERVICE_HUBS } from '../lib/catalog';
import type { HubId } from '../lib/types';
import { BrandLogo } from './ui/BrandLogo';

const NAV_ICON_MAP: Record<HubId, React.FC<{ className?: string }>> = {
  overview: LayoutDashboard,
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
  subscriptions: CreditCard,
  support: LifeBuoy,
  profile: User,
  about: Info,
  admin: Shield,
};

interface WorkspaceShellProps {
  children: React.ReactNode;
}

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({ children }) => {
  const {
    profile,
    isAdmin,
    language,
    isRtl,
    theme,
    activeHub,
    currentPlan,
    setLanguage,
    toggleTheme,
    setActiveHub,
    setViewMode,
    handleSignOut,
  } = useApp();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const hubNavItems: { id: HubId; labelAr: string; labelEn: string }[] = [
    { id: 'overview', labelAr: 'لوحة التحكم', labelEn: 'Overview' },
    ...SERVICE_HUBS.map((h) => ({ id: h.id, labelAr: h.nameAr, labelEn: h.nameEn })),
  ];

  const accountNavItems: { id: HubId; labelAr: string; labelEn: string }[] = [
    { id: 'subscriptions', labelAr: 'الاشتراكات والمدفوعات', labelEn: 'Billing & Plans' },
    { id: 'support', labelAr: 'الدعم الفني', labelEn: 'Support' },
    { id: 'about', labelAr: 'عن الموقع', labelEn: 'About' },
    { id: 'profile', labelAr: 'الملف الشخصي', labelEn: 'Profile' },
    ...(isAdmin ? [{ id: 'admin' as HubId, labelAr: 'لوحة المدير', labelEn: 'Admin Console' }] : []),
  ];

  const allItems = [...hubNavItems, ...accountNavItems];
  const currentMeta = allItems.find((i) => i.id === activeHub);

  const selectHub = (id: HubId) => {
    setActiveHub(id);
    setMobileOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className={`h-16 px-4 flex items-center border-b border-slate-200 dark:border-slate-800 ${collapsed ? 'justify-center' : 'justify-between'}`}>
        <button
          onClick={() => selectHub('overview')}
          className="cursor-pointer focus:outline-none"
          aria-label="WISAM SERVICES"
        >
          <BrandLogo compact={collapsed} />
        </button>
        {!collapsed && (
          <button
            onClick={() => setCollapsed(true)}
            className="hidden lg:inline-flex p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label={isRtl ? 'طي القائمة' : 'Collapse sidebar'}
          >
            {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {collapsed && (
        <div className="hidden lg:flex justify-center py-2 border-b border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setCollapsed(false)}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label={isRtl ? 'توسيع القائمة' : 'Expand sidebar'}
          >
            {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
        <div className="space-y-1">
          {!collapsed && (
            <p className="px-2.5 pb-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
              {isRtl ? 'مراكز الخدمات' : 'Service Hubs'}
            </p>
          )}
          {hubNavItems.map((item) => {
            const Icon = NAV_ICON_MAP[item.id];
            const active = activeHub === item.id;
            return (
              <button
                key={item.id}
                onClick={() => selectHub(item.id)}
                title={collapsed ? (isRtl ? item.labelAr : item.labelEn) : undefined}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                } ${collapsed ? 'justify-center' : ''}`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-500 dark:text-slate-400'}`} />
                {!collapsed && <span className="truncate">{isRtl ? item.labelAr : item.labelEn}</span>}
              </button>
            );
          })}
        </div>

        <div className="space-y-1 pt-3 border-t border-slate-200 dark:border-slate-800">
          {!collapsed && (
            <p className="px-2.5 pb-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
              {isRtl ? 'الحساب والإدارة' : 'Account'}
            </p>
          )}
          {accountNavItems.map((item) => {
            const Icon = NAV_ICON_MAP[item.id];
            const active = activeHub === item.id;
            return (
              <button
                key={item.id}
                onClick={() => selectHub(item.id)}
                title={collapsed ? (isRtl ? item.labelAr : item.labelEn) : undefined}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                } ${collapsed ? 'justify-center' : ''}`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-500 dark:text-slate-400'}`} />
                {!collapsed && <span className="truncate">{isRtl ? item.labelAr : item.labelEn}</span>}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Bottom account card */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800">
        {!collapsed && profile && (
          <div className="mb-2.5 px-2 py-2 rounded-lg bg-slate-100 dark:bg-slate-900/70">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-slate-500 dark:text-slate-400">{isRtl ? 'الباقة' : 'Plan'}</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {isRtl ? currentPlan.nameAr : currentPlan.nameEn}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">{isRtl ? 'رصيد الذكاء' : 'AI Credits'}</span>
              <span className="font-mono tabular-nums font-semibold text-blue-700 dark:text-indigo-400">
                {profile.aiCreditsRemaining}
              </span>
            </div>
          </div>
        )}
        <div className={`flex items-center gap-2 ${collapsed ? 'flex-col' : ''}`}>
          <button
            onClick={() => setViewMode('landing')}
            title={isRtl ? 'الصفحة الرئيسية' : 'Public site'}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            {!collapsed && <span>{isRtl ? 'الرئيسية' : 'Home'}</span>}
          </button>
          <button
            onClick={() => void handleSignOut()}
            title={isRtl ? 'تسجيل الخروج' : 'Sign out'}
            className="inline-flex items-center justify-center p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#070B14] text-slate-900 dark:text-slate-100">
      {/* Desktop collapsible sidebar */}
      <aside
        className={`hidden lg:block shrink-0 bg-white dark:bg-[#0B1221] border-e border-slate-200 dark:border-slate-800 sticky top-0 h-screen transition-[width] duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[256px]'
        }`}
      >
        {renderSidebarContent()}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-[#0B1221] h-full shadow-2xl z-10">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-3.5 end-3 p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="إغلاق القائمة"
            >
              <X className="w-5 h-5" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 sticky top-0 z-30 bg-white/90 dark:bg-[#0B1221]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 md:px-7 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label={isRtl ? 'القائمة' : 'Menu'}
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400">WISAM SERVICES</span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">/</span>
              <span className="font-semibold text-slate-900 dark:text-white truncate">
                {currentMeta ? (isRtl ? currentMeta.labelAr : currentMeta.labelEn) : ''}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{isRtl ? 'EN' : 'عربي'}</span>
            </button>
            <button
              onClick={toggleTheme}
              aria-label={isRtl ? 'تبديل الوضع' : 'Toggle theme'}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={() => selectHub('profile')}
              className="flex items-center gap-2 ps-1.5 pe-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <img
                src={profile?.photoUrl || DEFAULT_AVATAR}
                alt={profile?.fullName || 'User'}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-full object-cover bg-slate-200"
              />
              <span className="hidden md:inline text-xs font-medium text-slate-800 dark:text-slate-200 max-w-[120px] truncate">
                {profile?.fullName || ''}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-7 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
