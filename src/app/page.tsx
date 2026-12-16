
// src/app/page.tsx
"use client";

import {
  useEffect,
  useState,
  useCallback,
  useRef,
  useMemo,
} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Flame,
  Globe,
  Sparkles,
  Zap,
  Heart,
  Trophy,
  Target,
  Settings,
  Languages,
  RotateCcw,
  Loader2,
  XCircle,
  Car,
  ShieldAlert,
  GraduationCap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Nuri, { NuriSpeech, type NuriMood } from "@/components/Nuri";
import ThemeToggle from "@/components/ThemeToggle";
import { NuriRain } from "@/components/NuriRain";
import BottomNav from "@/components/BottomNav";
import {
  syncHearts,
  loadQuests,
  claimReward,
  addRewards,
  getTodayDailyXP,
  type UserRewards,
  type Quest,
} from "@/lib/rewards/seeds";
import {
  loadLangConfig,
  saveLangConfig,
  type LangCode,
  type LangPair,
} from "@/lib/i18n/index";
import { useI18n } from "@/hooks/useI18n";

// ─── TYPES ────────────────────────────────────────────────────────────

interface HomeStats {
  streak: number;
  totalHAYQ: number;
  hearts: number;
  hasStarted: boolean;
  dailyProgress: number;
  dailyGoal: number;
}

interface ModuleCard {
  id: string;
  href: string;
  icon: LucideIcon;
  titleKey: string;
  descKey: string;
  gradient: string;
  shadow: string;
}

interface LanguageOption {
  code: LangCode;
  label: string;
  flag: string;
  color: string;
}

// ─── CONSTANTS ────────────────────────────────────────────────────────

const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: "hy", label: "Հայերեն", flag: "🇦🇲", color: "text-red-400" },
  { code: "en", label: "English", flag: "🇬🇧", color: "text-blue-400" },
  { code: "ru", label: "Русский", flag: "🇷🇺", color: "text-green-400" },
];

const LANG_BY_CODE: Record<LangCode, (typeof LANGUAGE_OPTIONS)[number]> =
  Object.fromEntries(LANGUAGE_OPTIONS.map((l) => [l.code, l])) as Record<
    LangCode,
    (typeof LANGUAGE_OPTIONS)[number]
  >;

const MODULES: ModuleCard[] = [
  {
    id: "languages",
    href: "/worlds",
    icon: Globe,
    titleKey: "onboarding_path_languages",
    descKey: "onboarding_path_languages_desc",
    gradient: "from-blue-500 to-cyan-400",
    shadow: "shadow-blue-500/30",
  },
  {
    id: "drive",
    href: "/drive-test",
    icon: Car,
    titleKey: "onboarding_path_drive",
    descKey: "onboarding_path_drive_desc",
    gradient: "from-orange-500 to-amber-400",
    shadow: "shadow-orange-500/30",
  },
  {
    id: "civil",
    href: "/world/qaghaqpashtpanutyun",
    icon: ShieldAlert,
    titleKey: "onboarding_path_civil",
    descKey: "onboarding_path_civil_desc",
    gradient: "from-red-500 to-pink-500",
    shadow: "shadow-red-500/30",
  },
];

const EXTRA_TR: Record<string, Record<string, string>> = {
  onboarding_path_civil: {
    hy: "Քաղպաշտպանություն",
    en: "Civil Defense",
    ru: "Гражданская оборона",
  },
  onboarding_path_civil_desc: {
    hy: "Անվտանգություն և առաջին օգնություն",
    en: "Safety and first aid",
    ru: "Безопасность и первая помощь",
  },
  onboarding_path_languages: {
    hy: "Լեզուներ",
    en: "Languages",
    ru: "Языки",
  },
  onboarding_path_languages_desc: {
    hy: "Հայերեն, անգլերեն, ռուսերեն",
    en: "Armenian, English, Russian",
    ru: "Армянский, английский, русский",
  },
  onboarding_path_drive: {
    hy: "Վարորդական",
    en: "Driver's Test",
    ru: "Вождение",
  },
  onboarding_path_drive_desc: {
    hy: "Թեստեր և ճանապարհային նշաններ",
    en: "Tests and road signs",
    ru: "Тесты и дорожные знаки",
  },
};

function tr(key: string, lang: string, fallbackFn: (k: string) => string): string {
  if (EXTRA_TR[key]?.[lang]) return EXTRA_TR[key][lang];
  return fallbackFn(key);
}

// ─── ACCESSIBLE MODAL COMPONENT ──────────────────────────────────────

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  labelledBy: string;
  zIndex?: number;
}

function Modal({
  isOpen,
  onClose,
  children,
  labelledBy,
  zIndex = 100,
}: ModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  // Պահում ենք վերջին onClose ֆունկցիան՝
  // առանց focus effect-ը ամեն render-ի ժամանակ վերագործարկելու
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;

    const modalEl = modalRef.current;
    if (!modalEl) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;

    const getFocusableElements = () => {
      return Array.from(
        modalEl.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => {
        return el.offsetWidth > 0 || el.offsetHeight > 0;
      });
    };

    // Բացման պահին ֆոկուսը տեղափոխում ենք Modal-ի ներս
    const focusableElements = getFocusableElements();

    if (focusableElements.length > 0) {
      focusableElements[0].focus();
    } else {
      modalEl.focus();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      // ESC — փակել Modal-ը
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }

      // Tab — ֆոկուսը պահել Modal-ի ներսում
      if (e.key !== "Tab") return;

      const elements = getFocusableElements();

      if (elements.length === 0) {
        e.preventDefault();
        modalEl.focus();
        return;
      }

      const first = elements[0];
      const last = elements[elements.length - 1];
      const activeElement = document.activeElement;

      // Shift + Tab առաջին տարրից → վերջին տարր
      if (e.shiftKey && (activeElement === first || !modalEl.contains(activeElement))) {
        e.preventDefault();
        last.focus();
        return;
      }

      // Tab վերջին տարրից → առաջին տարր
      if (!e.shiftKey && (activeElement === last || !modalEl.contains(activeElement))) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);

      // Փակվելուց հետո վերադարձնում ենք ֆոկուսը
      // այն տարրին, որը Modal-ը բացել էր
      if (previouslyFocused?.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={labelledBy}
          className="fixed inset-0 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          style={{ zIndex }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onCloseRef.current();
            }
          }}
        >
          <motion.div
            ref={modalRef}
            tabIndex={-1}
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.18 }}
            className="w-full max-w-sm rounded-3xl p-6 bg-[var(--color-bg-card)] border border-white/20 dark:border-white/10 shadow-2xl relative outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────

export default function HomePage() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const lang = locale as LangCode;

  const [stats, setStats] = useState<HomeStats>({
    streak: 0,
    totalHAYQ: 0,
    hearts: 5,
    hasStarted: false,
    dailyProgress: 0,
    dailyGoal: 50,
  });

  const [rewards, setRewards] = useState<UserRewards | null>(null);
  const [quests, setQuests] = useState<Quest[]>([]);
  const [nuriMood, setNuriMood] = useState<NuriMood>("idle");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showStatsModal, setShowStatsModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const [currentNative, setCurrentNative] = useState<LangCode>("hy");
  const [currentLearning, setCurrentLearning] = useState<LangCode>("en");
  const [selectedNative, setSelectedNative] = useState<LangCode>("hy");
  const [selectedLearning, setSelectedLearning] = useState<LangCode>("en");
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        setLoading(true);
        setError(null);

        const config = loadLangConfig();
        const completed = localStorage.getItem("nurlingo_onboarding_complete");

        if (!completed) {
          router.replace("/onboarding");
          return;
        }

        if (config) {
          setCurrentNative(config.native as LangCode);
          setSelectedNative(config.native as LangCode);
          setCurrentLearning(config.learning as LangCode);
          setSelectedLearning(config.learning as LangCode);
        } else {
          if (!cancelled) router.replace("/onboarding");
          return;
        }

        const rewardsData = await syncHearts();
        if (cancelled) return;

        setRewards(rewardsData);

        const loadedQuests = loadQuests();
        setQuests(loadedQuests);

        // Օրվա նպատակը կարդում ենք onboarding-ի պահած բանալիից։
        const storedDailyGoalRaw = Number(
          localStorage.getItem("nurlingo_daily_goal") ??
          localStorage.getItem("nur_daily_goal")
        );

        const storedDailyGoal =
          Number.isFinite(storedDailyGoalRaw) && storedDailyGoalRaw > 0
            ? Math.min(storedDailyGoalRaw, 10000)
            : 50;

        // Օրական XP-ի ամսաթվային ստուգումը կատարվում է seeds.ts-ում։
        const storedDailyXP = Math.min(
          getTodayDailyXP(),
          storedDailyGoal
        );

        setStats({
          streak: rewardsData.streak ?? 0,
          totalHAYQ: rewardsData.totalHAYQ ?? 0,
          hearts: rewardsData.hearts ?? 5,
          hasStarted:
            (rewardsData.totalXP ?? 0) > 0 ||
            (rewardsData.streak ?? 0) > 0,
          dailyProgress: storedDailyXP,
          dailyGoal: storedDailyGoal,
        });

        if ((rewardsData.hearts ?? 5) <= 1) {
          setNuriMood("sad");
        } else if ((rewardsData.streak ?? 0) >= 7) {
          setNuriMood("celebrating");
        } else {
          setNuriMood("happy");
        }
      } catch (err) {
        console.error("Failed to load home page data:", err);
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load data");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadData();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const streak = stats.streak;
  const totalHAYQ = stats.totalHAYQ;
  const hearts = stats.hearts;

  const dailyProgressPercent =
    stats.dailyGoal > 0 && Number.isFinite(stats.dailyGoal)
      ? Math.min(
          100,
          Math.max(0, (stats.dailyProgress / stats.dailyGoal) * 100)
        )
      : 0;

  const claimableQuests = useMemo(
    () => quests.filter((q) => q.progress >= q.target && !q.claimed),
    [quests]
  );
  const claimableCount = claimableQuests.length;

  const handleClaimQuest = useCallback(
    (questId: string) => {
      const result = claimReward(questId);
      if (!result) return;

      const freshRewards = addRewards(result.hayq, result.seeds);
      setRewards(freshRewards);
      setQuests(loadQuests());
      setStats((prev) => ({
        ...prev,
        totalHAYQ: freshRewards.totalHAYQ ?? prev.totalHAYQ,
      }));
      setNuriMood("celebrating");
      setTimeout(() => setNuriMood("idle"), 2500);
    },
    []
  );

  const openSettingsModal = useCallback(() => {
    const config = loadLangConfig();
    if (config) {
      setSelectedNative(config.native as LangCode);
      setSelectedLearning(config.learning as LangCode);
    }
    setShowSettingsModal(true);
  }, []);

  const openStatsModal = useCallback(() => {
    setShowStatsModal(true);
  }, []);

  const canSaveLanguages =
    selectedNative !== selectedLearning &&
    (selectedNative !== currentNative || selectedLearning !== currentLearning);

  const handleSaveLanguages = async () => {
    if (!canSaveLanguages || savingSettings) return;

    try {
      setSavingSettings(true);
      const pair = `${selectedNative}-${selectedLearning}` as LangPair;

      saveLangConfig({
        pair,
        native: selectedNative,
        learning: selectedLearning,
      });

      setCurrentNative(selectedNative);
      setCurrentLearning(selectedLearning);
      setShowSettingsModal(false);

      if (typeof window !== "undefined") {
        document.documentElement.lang = selectedNative;
      }

      setNuriMood("celebrating");
      setTimeout(() => setNuriMood("idle"), 2000);
    } catch (err) {
      console.error("Failed to save language settings:", err);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleResetOnboarding = () => {
    setIsResetting(true);
    try {
      const keysToRemove = [
        "nur_lang_config",
        "nurlingo_onboarding_complete",
        "nur_learning_mode",
        "nur_daily_xp",
        "nur_daily_goal",
        "nur_audio_cache",
        "nur_daily_xp_date",
        "nurlingo_daily_goal",
      ];
      keysToRemove.forEach((k) => localStorage.removeItem(k));

      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && (key.startsWith("wav_audio_") || key.startsWith("dialogue_audio_"))) {
          localStorage.removeItem(key);
        }
      }

      sessionStorage.clear();
      window.location.href = "/onboarding";
    } catch (err) {
      console.error("Reset failed:", err);
      setIsResetting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="flex flex-col items-center gap-3"
        >
          <div className="w-12 h-12 rounded-full border-4 border-red-500 border-t-transparent animate-spin" />
          <span className="text-xs uppercase tracking-widest text-[var(--color-text-muted)] font-bold">
            {t("page_loading")}
          </span>
        </motion.div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-center">
        <div className="max-w-md p-6 rounded-3xl bg-red-500/10 border border-red-500/20 backdrop-blur-md">
          <p className="text-red-400 font-bold mb-2">{t("home_error_title")}</p>
          <p className="text-sm text-[var(--color-text-secondary)]">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 px-6 py-2 bg-red-500/20 text-red-400 rounded-xl hover:bg-red-500/30 transition"
          >
            {t("home_error_reload")}
          </button>
        </div>
      </div>
    );
  }

  const isReturning = stats.hasStarted;

  return (
    <main className="min-h-screen overflow-hidden relative">
      <NuriRain langs={[currentNative]} count={35} speed={0.7} />

      {/* HEADER ACTIONS */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        {isReturning && claimableCount > 0 && (
          <button
            type="button"
            onClick={openStatsModal}
            className="relative p-1"
            title={t("home_quest_badge_title", { count: claimableCount })}
          >
            <div className="w-6 h-6 bg-yellow-500 rounded-full flex items-center justify-center text-[10px] font-bold text-black animate-pulse">
              {claimableCount}
            </div>
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full animate-ping" />
          </button>
        )}

        <button
          type="button"
          onClick={openSettingsModal}
          className="p-2 rounded-full bg-white/10 dark:bg-white/10 backdrop-blur-sm border border-white/20 dark:border-white/10 hover:bg-white/20 transition-all"
          aria-label={t("page_settings")}
        >
          <Settings
            size={20}
            className="text-[var(--color-text-secondary)] hover:text-[var(--color-text)] transition"
          />
        </button>

        <ThemeToggle size="lg" />
      </div>

      {/* MAIN CONTENT */}
      <div className="relative z-10 flex flex-col items-center min-h-screen px-6 pt-12 pb-32">
        {/* NURI */}
        <motion.div
          animate={{ y: [0, -12, 0] }}
          transition={{ duration: 3.5, repeat: Infinity }}
          className="mb-3"
        >
          <Nuri mood={nuriMood} size={140} glow />
        </motion.div>

        <NuriSpeech
          text={
            isReturning
              ? claimableCount > 0
                ? t("page_nuri_quests_ready", { count: claimableCount })
                : t("page_nuri_continue")
              : t("page_nuri_welcome")
          }
          mood={nuriMood}
        />

        {/* TITLE */}
        <h1 className="text-5xl md:text-7xl font-black tracking-tighter mt-4 mb-1">
          <span className="text-shimmer">NUR Lingo</span>
        </h1>
        <p className="text-[var(--color-text-muted)] text-sm font-bold uppercase tracking-[0.3em] mb-6">
          {t("page_subtitle")}
        </p>

        {/* ═══════════ ՀԻՄՆԱԿԱՆ ՈՒՍՈՒՑՈՒՄ (LEARN) HERO CTA ═══════════ */}
        <div className="w-full max-w-md mb-4">
          <Link
            href="/learn"
            className="group relative flex items-center justify-between p-4 rounded-2xl bg-gradient-to-r from-red-600 via-red-500 to-amber-500 text-white shadow-xl hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98] transition-all overflow-hidden border border-white/20"
          >
            <div className="flex items-center gap-3.5 z-10">
              <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-inner flex-shrink-0 group-hover:scale-110 transition-transform">
                <GraduationCap size={26} strokeWidth={2.5} />
              </div>
              <div className="text-left">
                <span className="text-xs uppercase font-extrabold tracking-wider text-red-100/90 block">
                  {t("home_daily_lesson")}
                </span>
                <span className="text-base font-black tracking-tight block">
                  {t("home_start_learning")}
                </span>
              </div>
            </div>
            <div className="z-10 w-9 h-9 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white group-hover:translate-x-1 transition-transform">
              <Sparkles size={18} />
            </div>
            {/* Shimmer reflection */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
          </Link>
        </div>

        {/* 3 ԳԼԽԱՎՈՐ ՄՈԴՈՒԼՆԵՐԸ */}
        <div className="grid grid-cols-3 gap-3 w-full max-w-md mb-8">
          {MODULES.map((m) => {
            const Icon = m.icon;
            return (
              <Link
                key={m.id}
                href={m.href}
                className="group flex flex-col items-center gap-2 p-3 rounded-2xl bg-white/40 dark:bg-white/10 backdrop-blur-md border border-white/30 dark:border-white/10 hover:bg-white/50 dark:hover:bg-white/20 transition-all shadow-lg hover:shadow-xl hover:scale-105 active:scale-95"
              >
                <div
                  className={`p-3 rounded-2xl bg-gradient-to-br ${m.gradient} ${m.shadow} shadow-lg group-hover:scale-110 transition-transform`}
                >
                  <Icon size={24} className="text-white" strokeWidth={2.5} />
                </div>
                <div className="text-center min-w-0 w-full">
                  <h3 className="text-[11px] font-black text-gray-900 dark:text-white leading-tight line-clamp-2">
                    {tr(m.titleKey, lang, t)}
                  </h3>
                  <p className="text-[9px] text-[var(--color-text-muted)] leading-tight mt-0.5 line-clamp-2">
                    {tr(m.descKey, lang, t)}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>

        {/* STATS */}
        {isReturning && (
          <div className="flex items-center gap-3 mb-6 flex-wrap justify-center">
            <button
              type="button"
              onClick={openStatsModal}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/40 dark:bg-white/10 backdrop-blur-sm border border-white/20 dark:border-white/10 hover:bg-white/50 dark:hover:bg-white/20 transition-all"
              aria-label={t("page_stats")}
            >
              <Flame size={14} className="text-orange-500" />
              <span className="text-sm font-bold text-[var(--color-text)]">{streak}</span>
            </button>

            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/40 dark:bg-white/10 backdrop-blur-sm border border-white/20 dark:border-white/10">
              <Zap size={14} className="text-yellow-500" />
              <span className="text-sm font-bold text-[var(--color-text)]">{totalHAYQ}</span>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/40 dark:bg-white/10 backdrop-blur-sm border border-white/20 dark:border-white/10">
              <Heart size={14} className="text-red-500" />
              <span className="text-sm font-bold text-[var(--color-text)]">{hearts}</span>
            </div>

            {rewards && (rewards.streakFreeze ?? 0) > 0 && (
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-blue-500/20 backdrop-blur-sm border border-blue-500/30">
                <span className="text-xs">🛡️</span>
                <span className="text-xs font-bold text-blue-500">{rewards.streakFreeze}</span>
              </div>
            )}
          </div>
        )}

        {/* DAILY PROGRESS */}
        {isReturning && (
          <div className="w-full max-w-md mb-6">
            <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)] mb-1">
              <span className="flex items-center gap-1.5">
                <Target size={12} />
                {t("page_daily_goal")}
              </span>
              <span>
                {Math.round(stats.dailyProgress)} / {stats.dailyGoal} XP
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={Math.round(stats.dailyProgress)}
              aria-valuemin={0}
              aria-valuemax={stats.dailyGoal}
              className="w-full h-1.5 rounded-full bg-white/20 dark:bg-white/10 backdrop-blur-sm overflow-hidden"
            >
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${dailyProgressPercent}%` }}
                className="h-full rounded-full bg-gradient-to-r from-[var(--palette-primary)] via-[var(--palette-accent)] to-[#0033A0]"
              />
            </div>
          </div>
        )}

        {/* FOOTER */}
        <p className="text-[var(--color-text-muted)] text-[10px] font-bold uppercase tracking-[0.2em] mt-8 opacity-40">
          {t("page_footer_platform")}
        </p>
      </div>

      {/* ═══════════ STATS MODAL ═══════════ */}
      <Modal
        isOpen={showStatsModal && !!rewards}
        onClose={() => setShowStatsModal(false)}
        labelledBy="stats-modal-title"
      >
        {rewards && (
          <>
            <div className="flex items-center justify-between mb-4">
              <h3 id="stats-modal-title" className="text-lg font-bold text-[var(--color-text)] flex items-center gap-2">
                <Trophy size={20} className="text-yellow-500" />
                {t("page_stats")}
              </h3>
              <button
                type="button"
                onClick={() => setShowStatsModal(false)}
                className="text-[var(--color-text-muted)] hover:text-[var(--color-text)] p-1 rounded-lg"
                aria-label={t("page_close")}
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <StatRow label={t("page__streak")} value={rewards.streak ?? 0} valueClass="text-[var(--color-text)]" />
              <StatRow label={t("page__hayq")} value={rewards.totalHAYQ ?? 0} valueClass="text-yellow-500" />
              <StatRow label={t("page__seeds")} value={rewards.totalSeeds ?? 0} valueClass="text-emerald-500" />
              <StatRow label={t("page__hearts")} value={rewards.hearts ?? 0} valueClass="text-red-500" />
              <StatRow label={t("page__freeze")} value={rewards.streakFreeze ?? 0} valueClass="text-blue-500" />
              <StatRow
                label={t("page__crowns")}
                value={Object.values(rewards.crowns || {}).reduce((a, b) => a + b, 0)}
                valueClass="text-amber-500"
              />
            </div>

            {claimableQuests.length > 0 && (
              <div className="mt-4">
                <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider mb-2">
                  {t("page__completed_quests")}
                </p>
                <div className="space-y-1.5">
                  {claimableQuests.map((q) => (
                    <div
                      key={q.id}
                      className="flex items-center justify-between p-2 bg-white/40 dark:bg-white/5 rounded-lg text-xs"
                    >
                      <span className="text-[var(--color-text-secondary)]">
                        {q.description?.[lang] ?? q.description?.en ?? q.id}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleClaimQuest(q.id)}
                        className="px-2 py-0.5 bg-yellow-500/20 text-yellow-600 dark:text-yellow-400 rounded-lg hover:bg-yellow-500/30 text-[10px] font-bold"
                      >
                        {t("page_claim")}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </Modal>

      {/* ═══════════ SETTINGS MODAL ═══════════ */}
      <Modal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        labelledBy="settings-modal-title"
      >
        <div className="flex items-center justify-between mb-4">
          <h3
            id="settings-modal-title"
            className="text-lg font-bold text-[var(--color-text)] flex items-center gap-2"
          >
            <Languages size={20} />
            {t("page_languages")}
          </h3>
          <button
            type="button"
            onClick={() => setShowSettingsModal(false)}
            className="text-[var(--color-text-muted)] hover:text-[var(--color-text)] p-1 rounded-lg"
            aria-label={t("page_close")}
          >
            ✕
          </button>
        </div>

        <div className="mb-4">
          <label className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider font-bold block mb-2">
            {t("page_native_lang")}
          </label>
          <div className="grid grid-cols-3 gap-2">
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setSelectedNative(opt.code)}
                className={`p-2.5 rounded-xl border text-center transition-all ${
                  selectedNative === opt.code
                    ? "border-[var(--color-primary)] bg-[var(--color-primary)]/10 font-bold"
                    : "border-white/20 dark:border-white/10 hover:bg-white/5"
                }`}
              >
                <div className="text-xl mb-1">{opt.flag}</div>
                <div className="text-xs text-[var(--color-text)]">{opt.label}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="mb-6">
          <label className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider font-bold block mb-2">
            {t("page_learning_lang")}
          </label>
          <div className="grid grid-cols-3 gap-2">
            {LANGUAGE_OPTIONS.map((opt) => {
              const disabled = opt.code === selectedNative;
              return (
                <button
                  key={opt.code}
                  type="button"
                  disabled={disabled}
                  onClick={() => setSelectedLearning(opt.code)}
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    disabled
                      ? "opacity-30 cursor-not-allowed border-transparent"
                      : selectedLearning === opt.code
                      ? "border-[var(--color-primary)] bg-[var(--color-primary)]/10 font-bold"
                      : "border-white/20 dark:border-white/10 hover:bg-white/5"
                  }`}
                >
                  <div className="text-xl mb-1">{opt.flag}</div>
                  <div className="text-xs text-[var(--color-text)]">{opt.label}</div>
                </button>
              );
            })}
          </div>
        </div>

        {selectedNative === selectedLearning && (
          <p className="text-xs text-red-500 mb-4 text-center">
            {t("page_languages_cannot_be_same")}
          </p>
        )}

        <button
          type="button"
          onClick={handleSaveLanguages}
          disabled={!canSaveLanguages || savingSettings}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-red-500 to-amber-500 text-white font-bold disabled:opacity-40 hover:opacity-90 transition shadow-lg"
        >
          {savingSettings ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 size={16} className="animate-spin" />
              {t("page_saving")}
            </span>
          ) : (
            t("page_save")
          )}
        </button>

        <hr className="my-4 border-white/20 dark:border-white/10" />

        <button
          type="button"
          onClick={() => {
            setShowSettingsModal(false);
            setShowResetConfirm(true);
          }}
          className="w-full py-2.5 rounded-xl border border-red-500/30 text-red-500 hover:bg-red-500/10 transition text-xs font-bold flex items-center justify-center gap-2"
        >
          <RotateCcw size={14} />
          {t("page_reset_onboarding")}
        </button>
        <p className="text-[10px] text-[var(--color-text-muted)] text-center mt-1">
          {t("page_reset_warning")}
        </p>

        <button
          type="button"
          onClick={() => setShowSettingsModal(false)}
          className="w-full mt-3 py-2.5 rounded-xl border border-white/20 dark:border-white/10 text-[var(--color-text-muted)] hover:text-[var(--color-text)] text-sm font-medium"
        >
          {t("page_cancel")}
        </button>
      </Modal>

      {/* ═══════════ RESET CONFIRM MODAL ═══════════ */}
      <Modal
        isOpen={showResetConfirm}
        onClose={() => setShowResetConfirm(false)}
        labelledBy="reset-modal-title"
        zIndex={101}
      >
        <div className="text-center">
          <div className="text-5xl mb-4" aria-hidden="true">⚠️</div>
          <h3 id="reset-modal-title" className="text-xl font-bold text-[var(--color-text)] mb-2">
            {t("page_reset_onboarding_title")}
          </h3>
          <p className="text-sm text-[var(--color-text-secondary)] mb-6">
            {t("page_reset_onboarding_description")}
            <br />
            <span className="text-red-500 font-bold">{t("page_reset_irreversible")}</span>
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setShowResetConfirm(false)}
              className="flex-1 py-3 rounded-xl border border-white/20 dark:border-white/10 text-[var(--color-text-secondary)] font-medium"
            >
              {t("page_cancel")}
            </button>
            <button
              type="button"
              onClick={handleResetOnboarding}
              disabled={isResetting}
              className="flex-1 py-3 rounded-xl bg-red-500 text-white font-bold hover:bg-red-600 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {isResetting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  {t("page_deleting")}
                </>
              ) : (
                <>
                  <XCircle size={16} />
                  {t("page_confirm")}
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>

      {/* ═══════════ BOTTOM NAVIGATION ═══════════ */}
      <BottomNav />
    </main>
  );
}

// ─── SUB-COMPONENTS ──────────────────────────────────────────────────

function StatRow({
  label,
  value,
  valueClass = "text-[var(--color-text)]",
}: {
  label: string;
  value: number | string;
  valueClass?: string;
}) {
  return (
    <div className="flex items-center justify-between p-3 bg-white/40 dark:bg-white/5 rounded-xl">
      <span className="text-[var(--color-text-secondary)]">{label}</span>
      <span className={`font-bold ${valueClass}`}>{value}</span>
    </div>
  );
}
