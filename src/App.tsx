import React from 'react';
import { Loader2 } from 'lucide-react';
import { AppProvider, useApp } from './contexts/AppContext';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { ToastContainer } from './components/ui/ToastContainer';
import { LandingPage } from './components/LandingPage';
import { WorkspaceShell } from './components/WorkspaceShell';
import { OverviewHub } from './components/hubs/OverviewHub';
import { DocumentsHub } from './components/hubs/DocumentsHub';
import { AiStudioHub } from './components/hubs/AiStudioHub';
import { AccountingHub } from './components/hubs/AccountingHub';
import { DesignStudioHub } from './components/hubs/DesignStudioHub';
import { HrHub } from './components/hubs/HrHub';
import { EducationHub } from './components/hubs/EducationHub';
import { MarketingHub } from './components/hubs/MarketingHub';
import { DailyToolsHub } from './components/hubs/DailyToolsHub';
import { PersonalHub } from './components/hubs/PersonalHub';
import { StorageHub } from './components/hubs/StorageHub';
import { SubscriptionsHub } from './components/hubs/SubscriptionsHub';
import { SupportHub } from './components/hubs/SupportHub';
import { ProfileHub } from './components/hubs/ProfileHub';
import { AboutPage } from './components/AboutPage';
import { AdminDashboardHub } from './components/hubs/AdminDashboardHub';

const AppRouter: React.FC = () => {
  const { authReady, firebaseUser, viewMode, activeHub, handleGoogleSignIn, isRtl } = useApp();

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#070B14]">
        <Loader2 className="w-7 h-7 animate-spin text-blue-700 dark:text-indigo-400" />
      </div>
    );
  }

  if (viewMode === 'landing') {
    return <LandingPage />;
  }

  if (viewMode === 'about') {
    return <AboutPage />;
  }

  if (!firebaseUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#070B14] p-6">
        <div className="max-w-md w-full p-8 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-center space-y-5">
          <h1 className="text-2xl font-bold text-slate-950 dark:text-white">
            WISAM SERVICES
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {isRtl
              ? 'يرجى تسجيل الدخول للوصول إلى جميع مراكز الخدمات العشرة وبياناتك الخاصة.'
              : 'Please sign in to access all 10 service hubs and your isolated data.'}
          </p>
          <button
            onClick={() => void handleGoogleSignIn()}
            className="w-full py-3 px-5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
          >
            {isRtl ? 'تسجيل الدخول عبر Google' : 'Sign in with Google'}
          </button>
        </div>
      </div>
    );
  }

  const renderHub = () => {
    switch (activeHub) {
      case 'overview':
        return <OverviewHub />;
      case 'documents':
        return <DocumentsHub />;
      case 'ai':
        return <AiStudioHub />;
      case 'accounting':
        return <AccountingHub />;
      case 'design':
        return <DesignStudioHub />;
      case 'hr':
        return <HrHub />;
      case 'education':
        return <EducationHub />;
      case 'marketing':
        return <MarketingHub />;
      case 'daily':
        return <DailyToolsHub />;
      case 'personal':
        return <PersonalHub />;
      case 'storage':
        return <StorageHub />;
      case 'subscriptions':
        return <SubscriptionsHub />;
      case 'support':
        return <SupportHub />;
      case 'profile':
        return <ProfileHub />;
      case 'about':
        return <AboutPage embedded />;
      case 'admin':
        return <AdminDashboardHub />;
      default:
        return <OverviewHub />;
    }
  };

  return <WorkspaceShell>{renderHub()}</WorkspaceShell>;
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppRouter />
        <ToastContainer />
      </AppProvider>
    </ErrorBoundary>
  );
}
