import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  getDocs,
  addDoc,
  serverTimestamp,
  increment,
  query,
  limit,
} from 'firebase/firestore';
import {
  auth,
  db,
  signInWithGoogle,
  logOut,
  testConnection,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  type HubId,
  type Language,
  type PlanId,
  type SubscriptionPlan,
  type SystemSetting,
  type ThemeMode,
  type UserProfile,
  type WorkspaceModule,
} from '../lib/types';
import { DEFAULT_PLANS, DEFAULT_SETTINGS, PLAN_RANK } from '../lib/catalog';

interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface AppContextValue {
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  language: Language;
  isRtl: boolean;
  theme: ThemeMode;
  activeHub: HubId;
  viewMode: 'landing' | 'about' | 'app';
  plans: SubscriptionPlan[];
  settings: SystemSetting;
  currentPlan: SubscriptionPlan;
  toasts: ToastMessage[];
  setLanguage: (lang: Language) => void;
  toggleTheme: () => void;
  setActiveHub: (hub: HubId) => void;
  setViewMode: (mode: 'landing' | 'about' | 'app') => void;
  navigateToHub: (hub: HubId) => void;
  handleGoogleSignIn: () => Promise<void>;
  handleSignOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshPlans: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  consumeAiCredits: (credits: number, toolLabel: string) => Promise<boolean>;
  logUsage: (module: WorkspaceModule, category: string, title: string, amount?: number) => Promise<void>;
  canAccessPlan: (minPlan: PlanId) => boolean;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: number) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>(DEFAULT_PLANS);
  const [settings, setSettings] = useState<SystemSetting>(DEFAULT_SETTINGS);
  const [activeHub, setActiveHub] = useState<HubId>('overview');
  const [viewMode, setViewMode] = useState<'landing' | 'about' | 'app'>('landing');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('wisam_lang');
    return saved === 'en' ? 'en' : 'ar';
  });

  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('wisam_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const isRtl = language === 'ar';

  const showToast = useCallback((text: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Sync HTML dir/lang and dark class
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('wisam_lang', language);
  }, [language]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('wisam_theme', theme);
  }, [theme]);

  // Initial Firestore connectivity validation
  useEffect(() => {
    void testConnection();
  }, []);

  const refreshPlans = useCallback(async () => {
    try {
      const snap = await getDocs(query(collection(db, 'subscription_plans'), limit(20)));
      if (!snap.empty) {
        const loaded = snap.docs
          .map((d) => ({ ...(d.data() as SubscriptionPlan), id: d.id }))
          .sort((a, b) => a.priceIqd - b.priceIqd);
        setPlans(loaded);
      }
    } catch {
      // Fallback to default plans silently if collection not yet seeded
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const snap = await getDoc(doc(db, 'system_settings', 'global'));
      if (snap.exists()) {
        setSettings({ ...DEFAULT_SETTINGS, ...(snap.data() as Partial<SystemSetting>), id: 'global' });
      }
    } catch {
      // Use defaults
    }
  }, []);

  useEffect(() => {
    void refreshPlans();
    void refreshSettings();
  }, [refreshPlans, refreshSettings]);

  const loadOrCreateProfile = useCallback(async (user: FirebaseUser): Promise<UserProfile | null> => {
    const userPath = `users/${user.uid}`;
    const userRef = doc(db, 'users', user.uid);
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        return snap.data() as UserProfile;
      }
      const isBootstrapAdmin =
        user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() && user.emailVerified;
      const newProfile = {
        uid: user.uid,
        email: user.email || '',
        fullName: user.displayName || (user.email ? user.email.split('@')[0] : 'مستخدم وسام'),
        phone: '',
        city: 'بغداد',
        accountType: 'individual',
        role: isBootstrapAdmin ? 'super_admin' : 'user',
        planId: 'free',
        subscriptionStatus: 'active',
        aiCreditsRemaining: 15,
        storageUsedBytes: 0,
        language,
        theme,
        photoUrl: user.photoURL || '',
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, newProfile);
      return {
        ...newProfile,
        role: isBootstrapAdmin ? 'super_admin' : 'user',
        planId: 'free',
        subscriptionStatus: 'active',
        language,
        theme,
        accountType: 'individual',
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }
  }, [language, theme]);

  const refreshProfile = useCallback(async () => {
    if (!firebaseUser) return;
    try {
      const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
      }
    } catch {
      // ignore transient refresh failure
    }
  }, [firebaseUser]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const loaded = await loadOrCreateProfile(user);
          setProfile(loaded);
        } catch (err) {
          console.error('Profile sync failed:', err);
          showToast(
            language === 'ar'
              ? 'تم تسجيل الدخول لكن تعذر مزامنة الملف الشخصي حالياً.'
              : 'Signed in, but profile sync failed.',
            'error'
          );
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadOrCreateProfile, language, showToast]);

  const setLanguage = useCallback(
    (lang: Language) => {
      setLanguageState(lang);
      if (firebaseUser && profile) {
        void updateDoc(doc(db, 'users', firebaseUser.uid), {
          language: lang,
          updatedAt: serverTimestamp(),
        }).catch(() => undefined);
      }
    },
    [firebaseUser, profile]
  );

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      if (firebaseUser && profile) {
        void updateDoc(doc(db, 'users', firebaseUser.uid), {
          theme: next,
          updatedAt: serverTimestamp(),
        }).catch(() => undefined);
      }
      return next;
    });
  }, [firebaseUser, profile]);

  const handleGoogleSignIn = useCallback(async () => {
    try {
      await signInWithGoogle();
      setViewMode('app');
      setActiveHub('overview');
      showToast(language === 'ar' ? 'مرحباً بك في منصة وسام للخدمات الإلكترونية' : 'Welcome to WISAM SERVICES', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code || 'unknown')
          : 'unknown';
      console.error('Google sign-in error:', { code, message, err });
      if (!code.includes('popup-closed-by-user') && !message.includes('popup-closed-by-user')) {
        showToast(
          language === 'ar'
            ? `فشل تسجيل الدخول عبر Google [${code}]: ${message}`
            : `Google sign-in failed [${code}]: ${message}`,
          'error'
        );
      }
    }
  }, [language, showToast]);

  const handleSignOut = useCallback(async () => {
    await logOut();
    setProfile(null);
    setViewMode('landing');
    setActiveHub('overview');
    showToast(language === 'ar' ? 'تم تسجيل الخروج بنجاح' : 'Signed out successfully', 'info');
  }, [language, showToast]);

  const navigateToHub = useCallback(
    (hub: HubId) => {
      setActiveHub(hub);
      setViewMode('app');
    },
    []
  );

  const isAdmin =
    Boolean(profile && (profile.role === 'admin' || profile.role === 'super_admin')) ||
    Boolean(
      firebaseUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
        firebaseUser?.emailVerified
    );

  const currentPlan =
    plans.find((p) => p.id === (profile?.planId || 'free')) || DEFAULT_PLANS[0];

  const canAccessPlan = useCallback(
    (minPlan: PlanId) => {
      if (isAdmin) return true;
      const userPlan = profile?.planId || 'free';
      if (profile?.subscriptionStatus === 'expired' || profile?.subscriptionStatus === 'suspended') {
        return minPlan === 'free';
      }
      return (PLAN_RANK[userPlan] ?? 0) >= (PLAN_RANK[minPlan] ?? 0);
    },
    [isAdmin, profile]
  );

  const logUsage = useCallback(
    async (module: WorkspaceModule, category: string, title: string, amount?: number) => {
      if (!firebaseUser) return;
      try {
        await addDoc(collection(db, 'users', firebaseUser.uid, 'records'), {
          ownerId: firebaseUser.uid,
          module,
          category,
          title: title.slice(0, 180),
          ...(typeof amount === 'number' ? { amount } : {}),
          createdAt: serverTimestamp(),
        });
      } catch {
        // non-blocking telemetry
      }
    },
    [firebaseUser]
  );

  const consumeAiCredits = useCallback(
    async (credits: number, toolLabel: string): Promise<boolean> => {
      if (!firebaseUser || !profile) {
        showToast(language === 'ar' ? 'يرجى تسجيل الدخول أولاً' : 'Please sign in first', 'error');
        return false;
      }
      if (!isAdmin && profile.aiCreditsRemaining < credits) {
        showToast(
          language === 'ar'
            ? `رصيد الذكاء الاصطناعي غير كافٍ (المطلوب ${credits}، المتاح ${profile.aiCreditsRemaining}). يرجى ترقية الباقة.`
            : `Insufficient AI credits (need ${credits}, have ${profile.aiCreditsRemaining}). Please upgrade.`,
          'error'
        );
        return false;
      }
      try {
        if (!isAdmin) {
          await updateDoc(doc(db, 'users', firebaseUser.uid), {
            aiCreditsRemaining: increment(-credits),
            updatedAt: serverTimestamp(),
          });
          setProfile((prev) =>
            prev
              ? { ...prev, aiCreditsRemaining: Math.max(0, prev.aiCreditsRemaining - credits) }
              : prev
          );
        }
        await logUsage('usage', 'ai', toolLabel, credits);
        return true;
      } catch (err) {
        console.error('Credit deduction error:', err);
        return false;
      }
    },
    [firebaseUser, profile, isAdmin, language, showToast, logUsage]
  );

  return (
    <AppContext.Provider
      value={{
        authReady,
        firebaseUser,
        profile,
        isAdmin,
        language,
        isRtl,
        theme,
        activeHub,
        viewMode,
        plans,
        settings,
        currentPlan,
        toasts,
        setLanguage,
        toggleTheme,
        setActiveHub,
        setViewMode,
        navigateToHub,
        handleGoogleSignIn,
        handleSignOut,
        refreshProfile,
        refreshPlans,
        refreshSettings,
        consumeAiCredits,
        logUsage,
        canAccessPlan,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
