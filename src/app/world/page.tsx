// src/app/world/page.tsx
"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useNuri } from "@/hooks/useNuri";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Trophy, Lock, Unlock, Gift, CheckCircle, Clock, Sparkles, Target, 
  ArrowUp, Palette, ChevronRight, BookOpen, Type, Award
} from "lucide-react";
import BottomNav from "@/components/BottomNav";
import ThemeToggle from "@/components/ThemeToggle";
import {
  syncHearts, checkAndApplyFreeze, checkStreakMilestones, checkDailyGoalBonus,
  addRewards, loadRewards, saveRewards, type UserRewards, loadQuests, claimReward, type Quest,
} from "@/lib/rewards/seeds";
import { getLessonsForPair, LangPair, MultiLesson, MultiUnit } from "@/lib/i18n/multilingual";
import { hayqToLevel } from "@/lib/lessons/engine";
import { loadLangConfig, LangCode } from "@/lib/i18n/index";
import { GlassCard } from "@/components/ui/glass-card";
import { useI18n } from "@/hooks/useI18n";

// ─── TYPES & HELPERS ──────────────────────────────────────────────────

interface WorldStats {
  totalLessons: number;
  completedLessons: number;
  totalUnits: number;
  completedUnits: number;
  overallProgress: number;
  totalCrowns: number;
  currentStreak: number;
  bestStreak: number;
  totalHAYQ: number;
  totalSeeds: number;
}

function Confetti({ color, count = 30, active = true }: { color: string; count?: number; active?: boolean }) {
  if (!active) return null;
  return (
    <div className="absolute inset-0 pointer-events-none z-0 overflow-visible">
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 1, x: 0, y: 0, scale: Math.random() * 0.5 + 0.5, rotate: 0 }}
          animate={{
            opacity: 0,
            x: (Math.random() - 0.5) * 500,
            y: (Math.random() - 0.5) * 500,
            rotate: Math.random() * 720,
            scale: 0,
          }}
          transition={{ duration: 2.5, repeat: Infinity, repeatDelay: Math.random() * 4 + 1, ease: "easeOut" }}
          className="absolute w-2.5 h-2.5 rounded-sm"
          style={{ backgroundColor: color, left: "50%", top: "50%" }}
        />
      ))}
    </div>
  );
}

function SnakePath({
  lessons, unit, crowns, onStart, native, isUnlocked = false,
}: {
  lessons: MultiLesson[]; unit: MultiUnit; crowns: Record<string, number>;
  onStart: (l: MultiLesson) => void; native: LangCode; isUnlocked?: boolean;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(400);

  useEffect(() => {
    const measure = () => {
      const el = wrapperRef.current;
      if (!el || !el.parentElement) return;
      const available = el.parentElement.clientWidth - 48;
      setContainerWidth(Math.max(260, Math.min(400, available)));
    };
    const t = setTimeout(measure, 0);
    window.addEventListener("resize", measure);
    return () => { clearTimeout(t); window.removeEventListener("resize", measure); };
  }, []);

  const WIDTH = containerWidth;
  const scale = WIDTH / 400;
  const STEP_Y = 130 * scale;
  const AMPLITUDE = 140 * scale;
  const centerX = WIDTH / 2;
  const height = Math.max(160 * scale, lessons.length * STEP_Y + 40);
  const NODES_PER_SWING = 3.5;

  const nodeX = (i: number) => centerX + Math.sin((i / NODES_PER_SWING) * Math.PI) * AMPLITUDE;
  const nodeY = (i: number) => 50 + i * STEP_Y;

  const pathD = lessons.reduce((acc, _, i) => {
    const x = nodeX(i); const y = nodeY(i);
    if (i === 0) return `M ${x} ${y}`;
    const prevX = nodeX(i - 1); const prevY = nodeY(i - 1);
    const midY = (prevY + y) / 2;
    return `${acc} C ${prevX} ${midY}, ${x} ${midY}, ${x} ${y}`;
  }, "");

  const currentIdx = lessons.findIndex(l => (crowns[l.id] || 0) === 0);
  const isUnitComplete = lessons.every(l => (crowns[l.id] || 0) > 0);

  const isLessonUnlocked = (index: number) => {
    if (isUnlocked) return true;
    if (index === 0) return true;
    return (crowns[lessons[index - 1].id] || 0) > 0;
  };

  return (
    <div ref={wrapperRef} className="relative mx-auto" style={{ width: WIDTH, height }}>
      <svg className="absolute inset-0 pointer-events-none" width={WIDTH} height={height}>
        <path d={pathD} fill="none" stroke={unit.colorFrom || "#D90012"} strokeOpacity={0.35} strokeWidth={4} strokeDasharray="8 10" strokeLinecap="round" />
      </svg>
      {lessons.map((l, i) => {
        const done = (crowns[l.id] || 0) > 0;
        const isCurrent = i === currentIdx && !isUnitComplete;
        const isReview = l.id.startsWith("review_");
        const unlocked = isLessonUnlocked(i) || isUnlocked;
        const crownLevel = crowns[l.id] || 0;

        return (
          <motion.button
            key={l.id}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: i * 0.05 }}
            whileHover={unlocked ? { scale: 1.1 } : {}}
            whileTap={unlocked ? { scale: 0.95 } : {}}
            onClick={() => unlocked && onStart(l)}
            disabled={!unlocked}
            className={`absolute -translate-x-1/2 -translate-y-1/2 group ${isCurrent ? "animate-bob" : ""}`}
            style={{ left: nodeX(i), top: nodeY(i) }}
          >
            {done && (
              <div className="absolute -top-2 -right-2 flex gap-0.5 z-10">
                {[1, 2, 3].map((level) => (
                  <motion.div key={level} initial={{ scale: 0 }} animate={{ scale: crownLevel >= level ? 1 : 0 }} className="w-5 h-5 text-[9px] bg-yellow-400 rounded-full flex items-center justify-center shadow-lg border border-yellow-600">⭐</motion.div>
                ))}
              </div>
            )}
            {!unlocked && !done && (
              <div className="absolute -top-2 -right-2 z-10">
                <div className="w-7 h-7 bg-gray-700 rounded-full flex items-center justify-center shadow-lg border-2 border-gray-600"><Lock size={12} className="text-gray-400" /></div>
              </div>
            )}
            <div
              className={`w-16 h-16 md:w-20 md:h-20 rounded-[35%_65%_70%_30%/30%_30%_70%_70%] flex items-center justify-center text-3xl shadow-2xl border-4 transition-all ${
                !unlocked ? "border-white/10 opacity-40 grayscale" : done ? "border-yellow-400 shadow-glow" : isReview ? "border-purple-400/60" : "border-white/20"
              }`}
              style={{ background: unlocked ? `linear-gradient(135deg, ${isReview ? "#9333ea" : unit.colorFrom || "#D90012"}, ${isReview ? "#581c87" : unit.colorTo || "#F2A800"})` : "rgba(255,255,255,0.05)" }}
            >
              <span className="drop-shadow-lg">{!unlocked ? "🔒" : isReview ? "🏆" : unit.iconEmoji}</span>
            </div>
            <p className="mt-2 text-[10px] font-bold text-white/70 max-w-[90px] truncate text-center">{l.title[native] || l.title.en}</p>
            {unlocked && !done && (
              <div className="pointer-events-none absolute -left-14 -top-8 z-20 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                <img src="/images/nuri/nuri-wink.png" alt="Nuri wink" className="h-14 w-14 animate-bounce object-contain" />
              </div>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}

function UnitProgressBar({ completed, total }: { completed: number; total: number }) {
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3 mt-3 w-full">
      <div className="flex-1 h-1.5 rounded-full bg-white/10 dark:bg-gray-700 overflow-hidden">
        <motion.div className="h-full rounded-full bg-gradient-to-r from-[#FFA500] to-[#D90012]" initial={{ width: 0 }} animate={{ width: `${percentage}%` }} transition={{ duration: 0.8 }} />
      </div>
      <span className="text-[10px] font-medium text-gray-400 min-w-[32px] text-right">{percentage}%</span>
    </div>
  );
}

// ─── MAIN COMPONENT ──────────────────────────────────────────────────

export default function WorldPage() {
  const router = useRouter();
  const { setPage } = useNuri();
  const { t } = useI18n();
  
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<"success" | "error" | "info">("info");
  const showMessage = useCallback((text: string, type: "success" | "error" | "info" = "info") => {
    setToastMessage(text); setToastType(type); setTimeout(() => setToastMessage(""), 3000);
  }, []);
  
  useEffect(() => setPage("world"), [setPage]);
  
  const [rewards, setRewards] = useState<UserRewards | null>(null);
  const [units, setUnits] = useState<MultiUnit[]>([]);
  const [allLessons, setAllLessons] = useState<MultiLesson[]>([]);
  const [native, setNative] = useState<LangCode>("en");
  const [pair, setPair] = useState<LangPair>("en-hy");
  const [quests, setQuests] = useState<Quest[]>([]);
  const [selectedUnit, setSelectedUnit] = useState<string | null>(null);
  const [unlockAllActive, setUnlockAllActive] = useState(false);
  const [worldStats, setWorldStats] = useState<WorldStats | null>(null);
  
  const topRef = useRef<HTMLDivElement>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    try {
      const config = loadLangConfig();
      const p = (config?.pair || "en-hy") as LangPair;
      setNative((config?.native || "en") as LangCode); setPair(p);

      const r = syncHearts(); const withFreeze = checkAndApplyFreeze(); const res = checkStreakMilestones(); const goalRes = checkDailyGoalBonus();
      const mergedRewards: UserRewards = { ...r, ...withFreeze, ...(res.rewards || {}), ...(goalRes.rewards || {}) };
      setRewards(mergedRewards);

      try {
        const data = getLessonsForPair(p); setUnits(data.units || []); setAllLessons(data.lessons || []);
      } catch { setUnits([]); setAllLessons([]); }
      
      try { setQuests(loadQuests() || []); } catch { setQuests([]); }
      try { if (localStorage.getItem("nurlingo_unlock_all") === "true") setUnlockAllActive(true); } catch {}

      if (!localStorage.getItem("nur_lang_config")) { router.push("/onboarding"); return; }
    } catch (error) { setRewards(syncHearts()); }
  }, [router]);

  useEffect(() => {
    if (!rewards || !allLessons.length) return;
    setWorldStats({
      totalLessons: allLessons.length,
      completedLessons: allLessons.filter(l => (rewards.crowns[l.id] || 0) > 0).length,
      totalUnits: units.length,
      completedUnits: units.filter(u => allLessons.filter(l => l.unitId === u.id).every(l => (rewards.crowns[l.id] || 0) > 0)).length,
      overallProgress: Math.round((allLessons.filter(l => (rewards.crowns[l.id] || 0) > 0).length / allLessons.length) * 100),
      totalCrowns: allLessons.reduce((sum, l) => sum + (rewards.crowns[l.id] || 0), 0),
      currentStreak: rewards.streak || 0, bestStreak: rewards.maxStreak || rewards.streak || 0,
      totalHAYQ: rewards.totalHAYQ || 0, totalSeeds: rewards.totalSeeds || 0,
    });
  }, [rewards, allLessons, units]);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 400);
    window.addEventListener("scroll", onScroll); return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const startLesson = useCallback((l: MultiLesson) => { router.push(`/learn?lesson=${l.id}&pair=${pair}`); }, [router, pair]);

  const handleClaimQuest = useCallback((questId: string) => {
    try {
      const reward = claimReward(questId);
      if (reward) {
        setRewards(addRewards(reward.hayq, reward.seeds || 0));
        setQuests(loadQuests() || []);
        showMessage(t("page_quest_claimed", { hayq: reward.hayq }), "success");
      }
    } catch (error) { showMessage(t("page_quest_claim_failed"), "error"); }
  }, [showMessage, t]);

  const toggleUnlockAll = useCallback(() => {
    const newVal = !unlockAllActive;
    try { localStorage.setItem("nurlingo_unlock_all", String(newVal)); } catch {}

    if (newVal) {
      try {
        const current = loadRewards();
        const updated = { ...current, crowns: { ...current.crowns } };
        for (let i = 1; i <= 10; i++) {
          const id = `w1_l${i}`;
          if (!updated.crowns[id]) updated.crowns[id] = 3;
        }
        saveRewards(updated);
        setRewards(updated);
      } catch (error) { console.warn("Failed to grant unlock-all crowns:", error); }
    }
    setUnlockAllActive(newVal);
    showMessage(newVal ? "Բոլոր դասերը բացված են" : "Դասերը կողպված են", newVal ? "success" : "info");
  }, [unlockAllActive, showMessage]);

  const filteredUnits = useMemo(() => selectedUnit ? units.filter(u => u.id === selectedUnit) : units, [units, selectedUnit]);
  const level = useMemo(() => (rewards ? hayqToLevel(rewards.totalHAYQ || 0) : null), [rewards]);

  if (!rewards || !level) return null;

  const completedLessons = allLessons.filter(l => (rewards.crowns[l.id] || 0) > 0).length;
  const totalLessons = allLessons.length;
  const overallProgress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  return (
    <div className="min-h-screen bg-transparent dark:bg-transparent text-gray-900 dark:text-white pb-24">
      <div ref={topRef} className="relative z-10 flex flex-col">

        {/* Nuri learning mascot, carried over from the reference page */}
        <div className="pointer-events-none fixed right-2 top-24 z-20 sm:right-6">
          <img
            src="/images/nuri/nuri-learning.png"
            alt={native === "ru" ? "Нури учится" : "Նուռիկը սովորում է"}
            className="h-16 w-16 object-contain animate-float sm:h-20 sm:w-20"
          />
        </div>

        {/* ─── HEADER ─── */}
        <nav className="flex items-center justify-between px-4 md:px-8 py-4 border-b border-white/20 dark:border-white/5 bg-white/40 dark:bg-gray-900/50 backdrop-blur-sm sticky top-0 z-30 shadow-sm">
          <div className="flex items-center gap-3">
            <Link href="/" className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#D90012] to-[#FFA500] flex items-center justify-center font-black text-xl shadow-lg border border-white/20">Ն</Link>
            <span className="font-black tracking-tighter text-xl uppercase italic text-gray-900 dark:text-white">NUR Lingo</span>
          </div>
          
          <div className="flex items-center gap-2">
            <button onClick={() => window.dispatchEvent(new Event("nur-open-bg"))} className="p-2 rounded-xl bg-white/40 dark:bg-gray-900/50 backdrop-blur-sm border border-white/20 dark:border-white/5 hover:border-white/30 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors shadow-sm" title="Ֆոնի ընտրություն">
              <Palette size={20} />
            </button>
            <ThemeToggle size="md" />
            <button onClick={toggleUnlockAll} className={`p-2 rounded-xl backdrop-blur-sm border transition-all shadow-sm ${unlockAllActive ? "bg-amber-500/20 border-amber-500/30 text-amber-500" : "bg-white/40 dark:bg-gray-900/50 border-white/20 dark:border-white/5 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"}`} title={unlockAllActive ? "Կողպել դասերը" : "Բացել բոլոր դասերը"}>
              {unlockAllActive ? <Unlock size={20} /> : <Lock size={20} />}
            </button>
          </div>
        </nav>

        {/* ─── QUESTS ─── */}
        {quests.length > 0 && (
          <div className="max-w-4xl mx-auto px-4 py-4 w-full">
            <GlassCard variant="premium" className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Trophy size={16} className="text-yellow-500" />
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">{t("page_daily_quests")}</h3>
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {quests.filter((q) => q.claimed).length}/{quests.length}
                </span>
              </div>
              <div className="space-y-2">
                {quests.map((q) => {
                  const getDescription = (q: Quest, lang: LangCode): string => {
                    if (typeof q.description === "string") return q.description;
                    return q.description?.[lang] || q.description?.en || t("page_quest");
                  };
                  
                  return (
                    <div key={q.id} className="flex items-center gap-3">
                      <div className="flex-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-700 dark:text-gray-300">
                            {getDescription(q, native)}
                          </span>
                          <span className="text-gray-500 dark:text-gray-400">
                            {q.progress}/{q.target}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-gray-200 dark:bg-gray-700 mt-1 overflow-hidden">
                          <motion.div
                            className="h-full rounded-full bg-gradient-to-r from-red-500 to-orange-400"
                            initial={{ width: 0 }}
                            animate={{ width: `${(q.progress / q.target) * 100}%` }}
                            transition={{ duration: 0.5 }}
                          />
                        </div>
                      </div>
                      {q.completed && !q.claimed ? (
                        <button
                          onClick={() => handleClaimQuest(q.id)}
                          className="px-3 py-1.5 text-xs font-bold rounded-xl bg-[#FFA500] text-black hover:bg-[#FFA500]/80 transition-colors"
                        >
                          <Gift size={12} className="inline mr-1" />
                          {t("page_claim")}
                        </button>
                      ) : q.claimed ? (
                        <span className="px-3 py-1.5 text-xs font-bold text-emerald-500">
                          <CheckCircle size={14} />
                        </span>
                      ) : (
                        <span className="px-3 py-1.5 text-xs font-bold text-gray-400">
                          <Clock size={14} />
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </GlassCard>
          </div>
        )}

        {/* ─── HERO ─── */}
        <div className="px-6 pt-10 pb-6 max-w-4xl mx-auto text-center">
          <motion.h1 
            className="text-5xl md:text-7xl font-black leading-none mb-3 tracking-tighter italic mt-4 text-gray-900 dark:text-white"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            {t("page_seed_world")}
          </motion.h1>
          <p className="text-gray-500 dark:text-gray-400 font-bold uppercase tracking-[0.3em] text-xs flex items-center justify-center gap-2">
            <Sparkles size={12} className="text-yellow-500" />
            {t("page_organic_learning")}
            <Sparkles size={12} className="text-yellow-500" />
          </p>
          
          <div className="mt-4 flex items-center justify-center gap-6 text-xs text-gray-500 dark:text-gray-400 flex-wrap">
            <span className="flex items-center gap-1">
              <CheckCircle size={12} className="text-emerald-500" />
              {completedLessons}/{totalLessons} {t("page_lessons")}
            </span>
            <span className="w-px h-4 bg-gray-300 dark:bg-gray-600" />
            <span className="flex items-center gap-1">
              <Trophy size={12} className="text-yellow-500" />
              {worldStats?.totalCrowns || 0} {t("page_crowns")}
            </span>
            <span className="w-px h-4 bg-gray-300 dark:bg-gray-600" />
            <span className="flex items-center gap-1">
              <Target size={12} className="text-blue-500" />
              {overallProgress}%
            </span>
          </div>
        </div>

        {/* ✅ ─── EXPLORE SECTION (3 CARDS) ─── */}
        <div className="max-w-4xl mx-auto px-4 pb-10 w-full">
          <div className="flex items-center gap-2 mb-4 px-2">
            <Sparkles className="text-amber-500" size={20} />
            <h2 className="text-lg font-black text-gray-800 dark:text-white uppercase tracking-wider">Հետազոտիր և Սովորիր</h2>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Direct entry to the English grammar lessons */}
            <Link href="/grammar" className="w-full">
              <motion.div
                whileHover={{ scale: 1.03, y: -3 }}
                whileTap={{ scale: 0.97 }}
                className="group relative h-full w-full rounded-3xl bg-gradient-to-br from-rose-600 to-amber-500 p-1 shadow-[0_8px_30px_rgba(225,29,72,0.22)] transition-shadow hover:shadow-xl"
              >
                <div className="flex h-full flex-col items-center justify-center rounded-[22px] bg-gray-900/95 px-4 py-5 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-tr from-rose-500 to-amber-300 shadow-[0_0_20px_rgba(255,215,0,0.35)]">
                    <BookOpen size={24} className="text-white" />
                  </div>
                  <h3 className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-rose-200 to-amber-300">
                    {native === "ru" ? "Английская грамматика" : "Անգլերենի քերականություն"}
                  </h3>
                  <p className="mt-1 text-[10px] font-medium text-gray-400">{native === "ru" ? "115 уроков · объяснения на армянском и русском" : "115 դաս · հայերեն և ռուսերեն բացատրություններով"}</p>
                  <span className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-amber-400 px-4 py-2 text-xs font-extrabold text-white shadow-md shadow-rose-950/20 transition group-hover:brightness-110">
                    {native === "ru" ? "Открыть уроки" : "Բացել դասերը"}<ChevronRight size={15} aria-hidden="true" />
                  </span>
                </div>
              </motion.div>
            </Link>

            {/* Reading Card */}
            <Link href="/reading" className="w-full">
              <motion.div
                whileHover={{ scale: 1.03, y: -3 }}
                whileTap={{ scale: 0.97 }}
                className="relative w-full p-1 rounded-3xl bg-gradient-to-br from-blue-600 via-blue-500 to-cyan-400 shadow-[0_8px_30px_rgba(0,100,255,0.3)] cursor-pointer group h-full"
              >
                <div className="relative bg-gray-900/95 backdrop-blur-xl rounded-[22px] px-4 py-5 flex flex-col items-center justify-center overflow-hidden h-full text-center">
                  <motion.div
                    animate={{ y: [0, -4, 0], rotate: [0, -10, 10, 0] }}
                    transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                    className="w-12 h-12 rounded-full bg-gradient-to-tr from-blue-500 to-cyan-300 flex items-center justify-center shadow-[0_0_20px_rgba(0,255,255,0.6)] mb-3"
                  >
                    <BookOpen size={24} className="text-white drop-shadow-md" />
                  </motion.div>
                  <h3 className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 to-blue-500 tracking-wide">
                    Ընթերցանություն
                  </h3>
                  <p className="text-[10px] text-gray-400 font-medium mt-1">Կարդա և սովորիր</p>
                </div>
              </motion.div>
            </Link>

            {/* Alphabet Card */}
            <Link href="/learn/alphabet" className="w-full">
              <motion.div
                whileHover={{ scale: 1.03, y: -3 }}
                whileTap={{ scale: 0.97 }}
                className="relative w-full p-1 rounded-3xl bg-gradient-to-br from-purple-600 via-fuchsia-500 to-pink-400 shadow-[0_8px_30px_rgba(200,0,255,0.3)] cursor-pointer group h-full"
              >
                <div className="relative bg-gray-900/95 backdrop-blur-xl rounded-[22px] px-4 py-5 flex flex-col items-center justify-center overflow-hidden h-full text-center">
                  <motion.div
                    animate={{ y: [0, -4, 0], scale: [1, 1.1, 1] }}
                    transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                    className="w-12 h-12 rounded-full bg-gradient-to-tr from-purple-500 to-pink-300 flex items-center justify-center shadow-[0_0_20px_rgba(255,0,255,0.6)] mb-3"
                  >
                    <Type size={24} className="text-white drop-shadow-md" />
                  </motion.div>
                  <h3 className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-200 to-purple-500 tracking-wide">
                    Այբուբեն
                  </h3>
                  <p className="text-[10px] text-gray-400 font-medium mt-1">Սովորիր տառերը</p>
                </div>
              </motion.div>
            </Link>
          </div>
        </div>

        {/* ─── MAIN LEARNING PATH ─── */}
        <div className="max-w-4xl mx-auto px-4 md:px-8 pb-32 w-full mt-4">
          
          {/* Unit Selector */}
          {units.length > 1 && (
            <div className="mb-6">
              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                <button
                  onClick={() => setSelectedUnit(null)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                    !selectedUnit
                      ? "bg-[#FFA500] text-black"
                      : "bg-white/40 dark:bg-gray-900/50 backdrop-blur-sm border border-white/20 dark:border-white/5 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.2)]"
                  }`}
                >
                  📚 {t("page_all")}
                </button>
                {units.map(u => (
                  <button
                    key={u.id}
                    onClick={() => setSelectedUnit(u.id)}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                      selectedUnit === u.id
                        ? "bg-[#FFA500] text-black"
                        : "bg-white/40 dark:bg-gray-900/50 backdrop-blur-sm border border-white/20 dark:border-white/5 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.2)]"
                    }`}
                  >
                    {u.iconEmoji} {u.title[native] || u.title.en}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Snake Paths */}
          <div className="flex flex-col gap-20">
            {filteredUnits.length === 0 ? (
              <div className="text-center py-16">
                <div className="text-6xl mb-4">🔍</div>
                <p className="text-gray-600 dark:text-gray-400 font-medium">
                  {t("page_no_units")}
                </p>
              </div>
            ) : (
              filteredUnits.map((unit) => {
                const lessons = allLessons.filter(l => l.unitId === unit.id);
                const completed = lessons.filter(l => (rewards.crowns[l.id] || 0) > 0).length;
                const pct = lessons.length ? (completed / lessons.length) * 100 : 0;
                const isComplete = pct === 100;

                return (
                  <GlassCard 
                    key={unit.id} 
                    variant="world"
                    className="p-6 relative overflow-hidden"
                  >
                    <div className="flex flex-col items-center mb-6">
                      <div className="px-6 py-3 rounded-2xl bg-white/40 dark:bg-gray-900/50 backdrop-blur-sm border border-white/20 dark:border-white/5 relative shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.2)]">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{unit.iconEmoji}</span>
                          <h2 className="text-xl md:text-2xl font-black text-[#FFA500]">{unit.title[native] || unit.title.en}</h2>
                          {isComplete && (
                            <motion.span
                              initial={{ scale: 0, rotate: -20 }}
                              animate={{ scale: 1, rotate: 0 }}
                              className="text-xl"
                            >
                              🌟
                            </motion.span>
                          )}
                        </div>
                        <p className="text-[10px] text-center text-gray-500 dark:text-gray-400 font-bold uppercase mt-1">{unit.description[native] || unit.description.en}</p>
                      </div>

                      {isComplete && <Confetti color={unit.colorFrom || "#D90012"} count={20} active={isComplete} />}

                      <UnitProgressBar completed={completed} total={lessons.length} />
                    </div>

                    <SnakePath
                      lessons={lessons}
                      unit={unit}
                      crowns={rewards.crowns}
                      onStart={startLesson}
                      native={native}
                      isUnlocked={unlockAllActive}
                    />
                  </GlassCard>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* ─── TOAST MESSAGE ─── */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed bottom-28 left-1/2 -translate-x-1/2 z-50 bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm border px-6 py-3 max-w-sm rounded-xl text-center shadow-xl ${
              toastType === "success"
                ? "border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                : toastType === "error"
                ? "border-red-500/30 text-red-600 dark:text-red-400"
                : "border-blue-500/30 text-blue-600 dark:text-blue-400"
            }`}
          >
            <p className="text-sm font-medium">{toastMessage}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── SCROLL TO TOP ─── */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={() => topRef.current?.scrollIntoView({ behavior: "smooth" })}
            className="fixed bottom-24 right-6 z-50 bg-white/40 dark:bg-gray-900/50 backdrop-blur-sm border border-white/20 dark:border-white/5 p-3.5 rounded-2xl shadow-lg transition-all"
          >
            <ArrowUp size={20} className="text-gray-900 dark:text-white" />
          </motion.button>
        )}
      </AnimatePresence>

      <BottomNav />
    </div>
  );
}// src/app/world/page.tsx
"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useNuri } from "@/hooks/useNuri";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Trophy,
  Lock,
  Unlock,
  Gift,
  CheckCircle,
  Clock,
  Sparkles,
  Target,
  ArrowUp,
  Palette,
  ChevronRight,
  BookOpen,
  Type,
} from "lucide-react";
import BottomNav from "@/components/BottomNav";
import ThemeToggle from "@/components/ThemeToggle";
import {
  syncHearts,
  checkAndApplyFreeze,
  checkStreakMilestones,
  checkDailyGoalBonus,
  addRewards,
  loadRewards,
  saveRewards,
  type UserRewards,
  loadQuests,
  claimReward,
  type Quest,
} from "@/lib/rewards/seeds";
import {
  getLessonsForPair,
  LangPair,
  MultiLesson,
  MultiUnit,
} from "@/lib/i18n/multilingual";
import { hayqToLevel } from "@/lib/lessons/engine";
import { loadLangConfig, LangCode } from "@/lib/i18n/index";
import { GlassCard } from "@/components/ui/glass-card";
import { useI18n } from "@/hooks/useI18n";

// ─── TYPES & HELPERS ──────────────────────────────────────────────────

interface WorldStats {
  totalLessons: number;
  completedLessons: number;
  totalUnits: number;
  completedUnits: number;
  overallProgress: number;
  totalCrowns: number;
  currentStreak: number;
  bestStreak: number;
  totalHAYQ: number;
  totalSeeds: number;
}

function Confetti({
  color,
  count = 30,
  active = true,
}: {
  color: string;
  count?: number;
  active?: boolean;
}) {
  if (!active) return null;
  return (
    <div className="absolute inset-0 pointer-events-none z-0 overflow-visible">
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          initial={{
            opacity: 1,
            x: 0,
            y: 0,
            scale: Math.random() * 0.5 + 0.5,
            rotate: 0,
          }}
          animate={{
            opacity: 0,
            x: (Math.random() - 0.5) * 500,
            y: (Math.random() - 0.5) * 500,
            rotate: Math.random() * 720,
            scale: 0,
          }}
          transition={{
            duration: 2.5,
            repeat: Infinity,
            repeatDelay: Math.random() * 4 + 1,
            ease: "easeOut",
          }}
          className="absolute w-2.5 h-2.5 rounded-sm"
          style={{ backgroundColor: color, left: "50%", top: "50%" }}
        />
      ))}
    </div>
  );
}

function SnakePath({
  lessons,
  unit,
  crowns,
  onStart,
  native,
  isUnlocked = false,
}: {
  lessons: MultiLesson[];
  unit: MultiUnit;
  crowns: Record<string, number>;
  onStart: (l: MultiLesson) => void;
  native: LangCode;
  isUnlocked?: boolean;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(400);

  useEffect(() => {
    const measure = () => {
      const el = wrapperRef.current;
      if (!el || !el.parentElement) return;
      const available = el.parentElement.clientWidth - 48;
      setContainerWidth(Math.max(260, Math.min(400, available)));
    };
    const t = setTimeout(measure, 0);
    window.addEventListener("resize", measure);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", measure);
    };
  }, []);

  const WIDTH = containerWidth;
  const scale = WIDTH / 400;
  const STEP_Y = 130 * scale;
  const AMPLITUDE = 140 * scale;
  const centerX = WIDTH / 2;
  const height = Math.max(160 * scale, lessons.length * STEP_Y + 40);
  const NODES_PER_SWING = 3.5;

  const nodeX = (i: number) =>
    centerX + Math.sin((i / NODES_PER_SWING) * Math.PI) * AMPLITUDE;
  const nodeY = (i: number) => 50 + i * STEP_Y;

  const pathD = lessons.reduce((acc, _, i) => {
    const x = nodeX(i);
    const y = nodeY(i);
    if (i === 0) return `M ${x} ${y}`;
    const prevX = nodeX(i - 1);
    const prevY = nodeY(i - 1);
    const midY = (prevY + y) / 2;
    return `${acc} C ${prevX} ${midY}, ${x} ${midY}, ${x} ${y}`;
  }, "");

  const currentIdx = lessons.findIndex((l) => (crowns[l.id] || 0) === 0);
  const isUnitComplete = lessons.every((l) => (crowns[l.id] || 0) > 0);

  const isLessonUnlocked = (index: number) => {
    if (isUnlocked) return true;
    if (index === 0) return true;
    return (crowns[lessons[index - 1].id] || 0) > 0;
  };

  return (
    <div
      ref={wrapperRef}
      className="relative mx-auto"
      style={{ width: WIDTH, height }}
    >
      <svg
        className="absolute inset-0 pointer-events-none"
        width={WIDTH}
        height={height}
      >
        <path
          d={pathD}
          fill="none"
          stroke={unit.colorFrom || "#D90012"}
          strokeOpacity={0.35}
          strokeWidth={4}
          strokeDasharray="8 10"
          strokeLinecap="round"
        />
      </svg>
      {lessons.map((l, i) => {
        const done = (crowns[l.id] || 0) > 0;
        const isCurrent = i === currentIdx && !isUnitComplete;
        const isReview = l.id.startsWith("review_");
        const unlocked = isLessonUnlocked(i) || isUnlocked;
        const crownLevel = crowns[l.id] || 0;

        return (
          <motion.button
            key={l.id}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: i * 0.05 }}
            whileHover={unlocked ? { scale: 1.1 } : {}}
            whileTap={unlocked ? { scale: 0.95 } : {}}
            onClick={() => unlocked && onStart(l)}
            disabled={!unlocked}
            className={`absolute -translate-x-1/2 -translate-y-1/2 group ${
              isCurrent ? "animate-bob" : ""
            }`}
            style={{ left: nodeX(i), top: nodeY(i) }}
          >
            {done && (
              <div className="absolute -top-2 -right-2 flex gap-0.5 z-10">
                {[1, 2, 3].map((level) => (
                  <motion.div
                    key={level}
                    initial={{ scale: 0 }}
                    animate={{ scale: crownLevel >= level ? 1 : 0 }}
                    className="w-5 h-5 text-[9px] bg-yellow-400 rounded-full flex items-center justify-center shadow-lg border border-yellow-600"
                  >
                    ⭐
                  </motion.div>
                ))}
              </div>
            )}
            {!unlocked && !done && (
              <div className="absolute -top-2 -right-2 z-10">
                <div className="w-7 h-7 bg-gray-700 rounded-full flex items-center justify-center shadow-lg border-2 border-gray-600">
                  <Lock size={12} className="text-gray-400" />
                </div>
              </div>
            )}
            <div
              className={`w-16 h-16 md:w-20 md:h-20 rounded-[35%_65%_70%_30%/30%_30%_70%_70%] flex items-center justify-center text-3xl shadow-2xl border-4 transition-all ${
                !unlocked
                  ? "border-white/10 opacity-40 grayscale"
                  : done
                  ? "border-yellow-400 shadow-glow"
                  : isReview
                  ? "border-purple-400/60"
                  : "border-white/20"
              }`}
              style={{
                background: unlocked
                  ? `linear-gradient(135deg, ${
                      isReview ? "#9333ea" : unit.colorFrom || "#D90012"
                    }, ${isReview ? "#581c87" : unit.colorTo || "#F2A800"})`
                  : "rgba(255,255,255,0.05)",
              }}
            >
              <span className="drop-shadow-lg">
                {!unlocked ? "🔒" : isReview ? "🏆" : unit.iconEmoji}
              </span>
            </div>
            <p className="mt-2 text-[10px] font-bold text-white/70 max-w-[90px] truncate text-center">
              {l.title[native] || l.title.en}
            </p>
            {unlocked && !done && (
              <div className="pointer-events-none absolute -left-14 -top-8 z-20 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                <img
                  src="/images/nuri/nuri-wink.png"
                  alt="Nuri wink"
                  className="h-14 w-14 animate-bounce object-contain"
                />
              </div>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}

function UnitProgressBar({
  completed,
  total,
}: {
  completed: number;
  total: number;
}) {
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3 mt-3 w-full">
      <div className="flex-1 h-1.5 rounded-full bg-white/10 dark:bg-gray-700 overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-[#FFA500] to-[#D90012]"
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.8 }}
        />
      </div>
      <span className="text-[10px] font-medium text-gray-400 min-w-[32px] text-right">
        {percentage}%
      </span>
    </div>
  );
}

// ─── MAIN COMPONENT ──────────────────────────────────────────────────

export default function WorldPage() {
  const router = useRouter();
  const { setPage } = useNuri();
  const { t } = useI18n();

  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<"success" | "error" | "info">(
    "info"
  );
  const showMessage = useCallback(
    (text: string, type: "success" | "error" | "info" = "info") => {
      setToastMessage(text);
      setToastType(type);
      setTimeout(() => setToastMessage(""), 3000);
    },
    []
  );

  useEffect(() => setPage("world"), [setPage]);

  const [rewards, setRewards] = useState<UserRewards | null>(null);
  const [units, setUnits] = useState<MultiUnit[]>([]);
  const [allLessons, setAllLessons] = useState<MultiLesson[]>([]);
  const [native, setNative] = useState<LangCode>("en");
  const [pair, setPair] = useState<LangPair>("en-hy");
  const [quests, setQuests] = useState<Quest[]>([]);
  const [selectedUnit, setSelectedUnit] = useState<string | null>(null);
  const [unlockAllActive, setUnlockAllActive] = useState(false);
  const [worldStats, setWorldStats] = useState<WorldStats | null>(null);

  const topRef = useRef<HTMLDivElement>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    try {
      const config = loadLangConfig();
      const p = (config?.pair || "en-hy") as LangPair;
      setNative((config?.native || "en") as LangCode);
      setPair(p);

      const r = syncHearts();
      const withFreeze = checkAndApplyFreeze();
      const res = checkStreakMilestones();
      const goalRes = checkDailyGoalBonus();
      const mergedRewards: UserRewards = {
        ...r,
        ...withFreeze,
        ...(res.rewards || {}),
        ...(goalRes.rewards || {}),
      };
      setRewards(mergedRewards);

      try {
        const data = getLessonsForPair(p);
        setUnits(data.units || []);
        setAllLessons(data.lessons || []);
      } catch {
        setUnits([]);
        setAllLessons([]);
      }

      try {
        setQuests(loadQuests() || []);
      } catch {
        setQuests([]);
      }
      try {
        if (localStorage.getItem("nurlingo_unlock_all") === "true")
          setUnlockAllActive(true);
      } catch {}

      if (!localStorage.getItem("nur_lang_config")) {
        router.push("/onboarding");
        return;
      }
    } catch (error) {
      setRewards(syncHearts());
    }
  }, [router]);

  useEffect(() => {
    if (!rewards || !allLessons.length) return;
    setWorldStats({
      totalLessons: allLessons.length,
      completedLessons: allLessons.filter(
        (l) => (rewards.crowns[l.id] || 0) > 0
      ).length,
      totalUnits: units.length,
      completedUnits: units.filter((u) =>
        allLessons
          .filter((l) => l.unitId === u.id)
          .every((l) => (rewards.crowns[l.id] || 0) > 0)
      ).length,
      overallProgress: Math.round(
        (allLessons.filter((l) => (rewards.crowns[l.id] || 0) > 0).length /
          allLessons.length) *
          100
      ),
      totalCrowns: allLessons.reduce(
        (sum, l) => sum + (rewards.crowns[l.id] || 0),
        0
      ),
      currentStreak: rewards.streak || 0,
      bestStreak: rewards.maxStreak || rewards.streak || 0,
      totalHAYQ: rewards.totalHAYQ || 0,
      totalSeeds: rewards.totalSeeds || 0,
    });
  }, [rewards, allLessons, units]);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 400);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const startLesson = useCallback(
    (l: MultiLesson) => {
      router.push(`/learn?lesson=${l.id}&pair=${pair}`);
    },
    [router, pair]
  );

  const handleClaimQuest = useCallback(
    (questId: string) => {
      try {
        const reward = claimReward(questId);
        if (reward) {
          setRewards(addRewards(reward.hayq, reward.seeds || 0));
          setQuests(loadQuests() || []);
          showMessage(
            t("page_quest_claimed", { hayq: reward.hayq }),
            "success"
          );
        }
      } catch (error) {
        showMessage(t("page_quest_claim_failed"), "error");
      }
    },
    [showMessage, t]
  );

  // ✅ FIX #2 — Unlock All now grants crowns to ACTUAL lessons (not hardcoded)
  const toggleUnlockAll = useCallback(() => {
    const newVal = !unlockAllActive;
    try {
      localStorage.setItem("nurlingo_unlock_all", String(newVal));
    } catch {}

    if (newVal && allLessons.length > 0) {
      try {
        const current = loadRewards();
        const updated = { ...current, crowns: { ...current.crowns } };
        // ✅ Grant 3 stars to every real lesson in the current pair
        let granted = 0;
        for (const l of allLessons) {
          if (!updated.crowns[l.id] || updated.crowns[l.id] < 3) {
            updated.crowns[l.id] = 3;
            granted++;
          }
        }
        saveRewards(updated);
        setRewards(updated);
        showMessage(
          newVal
            ? `🔓 ${granted} դաս բացված է`
            : "Դասերը կողպված են",
          newVal ? "success" : "info"
        );
        return;
      } catch (error) {
        console.warn("Failed to grant unlock-all crowns:", error);
      }
    }

    setUnlockAllActive(newVal);
    showMessage(
      newVal ? "Բոլոր դասերը բացված են" : "Դասերը կողպված են",
      newVal ? "success" : "info"
    );
  }, [unlockAllActive, showMessage, allLessons]);

  const filteredUnits = useMemo(
    () => (selectedUnit ? units.filter((u) => u.id === selectedUnit) : units),
    [units, selectedUnit]
  );
  const level = useMemo(
    () => (rewards ? hayqToLevel(rewards.totalHAYQ || 0) : null),
    [rewards]
  );

  if (!rewards || !level) return null;

  const completedLessons = allLessons.filter(
    (l) => (rewards.crowns[l.id] || 0) > 0
  ).length;
  const totalLessons = allLessons.length;
  const overallProgress =
    totalLessons > 0
      ? Math.round((completedLessons / totalLessons) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-transparent dark:bg-transparent text-gray-900 dark:text-white pb-24">
      <div ref={topRef} className="relative z-10 flex flex-col">
        {/* ─── NURI MASCOT (responsive) ─── */}
        <div className="pointer-events-none fixed right-1 top-20 z-20 sm:right-4 sm:top-24 md:right-6">
          <img
            src="/images/nuri/nuri-learning.png"
            alt={native === "ru" ? "Нури учится" : "Նուռիկը սովորում է"}
            className="h-12 w-12 object-contain animate-float sm:h-16 sm:w-16 md:h-20 md:w-20"
          />
        </div>

        {/* ─── HEADER ─── */}
        <nav className="flex items-center justify-between px-3 md:px-8 py-3 md:py-4 border-b border-white/20 dark:border-white/5 bg-white/40 dark:bg-gray-900/50 backdrop-blur-sm sticky top-0 z-30 shadow-sm">
          <div className="flex items-center gap-2 md:gap-3">
            <Link
              href="/"
              className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-gradient-to-br from-[#D90012] to-[#FFA500] flex items-center justify-center font-black text-lg md:text-xl shadow-lg border border-white/20"
            >
              Ն
            </Link>
            <span className="font-black tracking-tighter text-base md:text-xl uppercase italic text-gray-900 dark:text-white">
              NUR Lingo
            </span>
          </div>

          <div className="flex items-center gap-1.5 md:gap-2">
            <button
              onClick={() =>
                window.dispatchEvent(new Event("nur-open-bg"))
              }
              className="p-1.5 md:p-2 rounded-xl bg-white/40 dark:bg-gray-900/50 backdrop-blur-sm border border-white/20 dark:border-white/5 hover:border-white/30 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors shadow-sm"
              title="Ֆոնի ընտրություն"
            >
              <Palette size={18} />
            </button>
            <ThemeToggle size="md" />
            <button
              onClick={toggleUnlockAll}
              className={`p-1.5 md:p-2 rounded-xl backdrop-blur-sm border transition-all shadow-sm ${
                unlockAllActive
                  ? "bg-amber-500/20 border-amber-500/30 text-amber-500"
                  : "bg-white/40 dark:bg-gray-900/50 border-white/20 dark:border-white/5 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              }`}
              title={
                unlockAllActive ? "Կողպել դասերը" : "Բացել բոլոր դասերը"
              }
            >
              {unlockAllActive ? <Unlock size={18} /> : <Lock size={18} />}
            </button>
          </div>
        </nav>

        {/* ─── UNLOCK-ALL STATUS BAR ─── */}
        <AnimatePresence>
          {unlockAllActive && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="max-w-4xl mx-auto px-4 py-2 w-full">
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-amber-400">
                    <Unlock size={14} />
                    <span>🔓 Բոլոր դասերը բացված են</span>
                    <span className="text-[8px] bg-amber-500/20 px-1.5 py-0.5 rounded ml-1">
                      DEV
                    </span>
                  </div>
                  <button
                    onClick={toggleUnlockAll}
                    className="text-xs text-amber-400/60 hover:text-amber-400 transition-colors"
                  >
                    Անջատել
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ─── QUESTS ─── */}
        {quests.length > 0 && (
          <div className="max-w-4xl mx-auto px-4 py-4 w-full">
            <GlassCard variant="premium" className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Trophy size={16} className="text-yellow-500" />
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                    {t("page_daily_quests")}
                  </h3>
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {quests.filter((q) => q.claimed).length}/{quests.length}
                </span>
              </div>
              <div className="space-y-2">
                {quests.map((q) => {
                  const getDescription = (
                    q: Quest,
                    lang: LangCode
                  ): string => {
                    if (typeof q.description === "string")
                      return q.description;
                    return (
                      q.description?.[lang] ||
                      q.description?.en ||
                      t("page_quest")
                    );
                  };

                  return (
                    <div key={q.id} className="flex items-center gap-3">
                      <div className="flex-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-700 dark:text-gray-300">
                            {getDescription(q, native)}
                          </span>
                          <span className="text-gray-500 dark:text-gray-400">
                            {q.progress}/{q.target}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-gray-200 dark:bg-gray-700 mt-1 overflow-hidden">
                          <motion.div
                            className="h-full rounded-full bg-gradient-to-r from-red-500 to-orange-400"
                            initial={{ width: 0 }}
                            animate={{
                              width: `${(q.progress / q.target) * 100}%`,
                            }}
                            transition={{ duration: 0.5 }}
                          />
                        </div>
                      </div>
                      {q.completed && !q.claimed ? (
                        <button
                          onClick={() => handleClaimQuest(q.id)}
                          className="px-3 py-1.5 text-xs font-bold rounded-xl bg-[#FFA500] text-black hover:bg-[#FFA500]/80 transition-colors"
                        >
                          <Gift size={12} className="inline mr-1" />
                          {t("page_claim")}
                        </button>
                      ) : q.claimed ? (
                        <span className="px-3 py-1.5 text-xs font-bold text-emerald-500">
                          <CheckCircle size={14} />
                        </span>
                      ) : (
                        <span className="px-3 py-1.5 text-xs font-bold text-gray-400">
                          <Clock size={14} />
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </GlassCard>
          </div>
        )}

        {/* ─── HERO ─── */}
        <div className="px-4 md:px-6 pt-8 md:pt-10 pb-6 max-w-4xl mx-auto text-center">
          <motion.h1
            className="text-4xl sm:text-5xl md:text-7xl font-black leading-none mb-3 tracking-tighter italic mt-2 md:mt-4 text-gray-900 dark:text-white"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            {t("page_seed_world")}
          </motion.h1>
          <p className="text-gray-500 dark:text-gray-400 font-bold uppercase tracking-[0.2em] md:tracking-[0.3em] text-[10px] md:text-xs flex items-center justify-center gap-2">
            <Sparkles size={12} className="text-yellow-500" />
            {t("page_organic_learning")}
            <Sparkles size={12} className="text-yellow-500" />
          </p>

          <div className="mt-4 flex items-center justify-center gap-3 md:gap-6 text-[10px] md:text-xs text-gray-500 dark:text-gray-400 flex-wrap">
            <span className="flex items-center gap-1">
              <CheckCircle size={12} className="text-emerald-500" />
              {completedLessons}/{totalLessons} {t("page_lessons")}
            </span>
            <span className="w-px h-4 bg-gray-300 dark:bg-gray-600" />
            <span className="flex items-center gap-1">
              <Trophy size={12} className="text-yellow-500" />
              {worldStats?.totalCrowns || 0} {t("page_crowns")}
            </span>
            <span className="w-px h-4 bg-gray-300 dark:bg-gray-600" />
            <span className="flex items-center gap-1">
              <Target size={12} className="text-blue-500" />
              {overallProgress}%
            </span>
          </div>
        </div>

        {/* ─── EXPLORE SECTION ─── */}
        <div className="max-w-4xl mx-auto px-4 pb-10 w-full">
          <div className="flex items-center gap-2 mb-4 px-2">
            <Sparkles className="text-amber-500" size={20} />
            <h2 className="text-base md:text-lg font-black text-gray-800 dark:text-white uppercase tracking-wider">
              Հետազոտիր և Սովորիր
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Grammar */}
            <Link href="/grammar" className="w-full">
              <motion.div
                whileHover={{ scale: 1.03, y: -3 }}
                whileTap={{ scale: 0.97 }}
                className="group relative h-full w-full rounded-3xl bg-gradient-to-br from-rose-600 to-amber-500 p-1 shadow-[0_8px_30px_rgba(225,29,72,0.22)] transition-shadow hover:shadow-xl"
              >
                <div className="flex h-full flex-col items-center justify-center rounded-[22px] bg-gray-900/95 px-4 py-5 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-tr from-rose-500 to-amber-300 shadow-[0_0_20px_rgba(255,215,0,0.35)]">
                    <BookOpen size={24} className="text-white" />
                  </div>
                  <h3 className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-rose-200 to-amber-300">
                    {native === "ru"
                      ? "Английская грамматика"
                      : "Անգլերենի քերականություն"}
                  </h3>
                  <p className="mt-1 text-[10px] font-medium text-gray-400">
                    {native === "ru"
                      ? "115 уроков · объяснения на армянском и русском"
                      : "115 դաս · հայերեն և ռուսերեն բացատրություններով"}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-amber-400 px-4 py-2 text-xs font-extrabold text-white shadow-md shadow-rose-950/20 transition group-hover:brightness-110">
                    {native === "ru" ? "Открыть уроки" : "Բացել դասերը"}
                    <ChevronRight size={15} aria-hidden="true" />
                  </span>
                </div>
              </motion.div>
            </Link>

            {/* Reading */}
            <Link href="/reading" className="w-full">
              <motion.div
                whileHover={{ scale: 1.03, y: -3 }}
                whileTap={{ scale: 0.97 }}
                className="relative w-full p-1 rounded-3xl bg-gradient-to-br from-blue-600 via-blue-500 to-cyan-400 shadow-[0_8px_30px_rgba(0,100,255,0.3)] cursor-pointer group h-full"
              >
                <div className="relative bg-gray-900/95 backdrop-blur-xl rounded-[22px] px-4 py-5 flex flex-col items-center justify-center overflow-hidden h-full text-center">
                  <motion.div
                    animate={{ y: [0, -4, 0], rotate: [0, -10, 10, 0] }}
                    transition={{
                      repeat: Infinity,
                      duration: 4,
                      ease: "easeInOut",
                    }}
                    className="w-12 h-12 rounded-full bg-gradient-to-tr from-blue-500 to-cyan-300 flex items-center justify-center shadow-[0_0_20px_rgba(0,255,255,0.6)] mb-3"
                  >
                    <BookOpen size={24} className="text-white drop-shadow-md" />
                  </motion.div>
                  <h3 className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 to-blue-500 tracking-wide">
                    Ընթերցանություն
                  </h3>
                  <p className="text-[10px] text-gray-400 font-medium mt-1">
                    Կարդա և սովորիր
                  </p>
                </div>
              </motion.div>
            </Link>

            {/* Alphabet */}
            <Link href="/learn/alphabet" className="w-full">
              <motion.div
                whileHover={{ scale: 1.03, y: -3 }}
                whileTap={{ scale: 0.97 }}
                className="relative w-full p-1 rounded-3xl bg-gradient-to-br from-purple-600 via-fuchsia-500 to-pink-400 shadow-[0_8px_30px_rgba(200,0,255,0.3)] cursor-pointer group h-full"
              >
                <div className="relative bg-gray-900/95 backdrop-blur-xl rounded-[22px] px-4 py-5 flex flex-col items-center justify-center overflow-hidden h-full text-center">
                  <motion.div
                    animate={{ y: [0, -4, 0], scale: [1, 1.1, 1] }}
                    transition={{
                      repeat: Infinity,
                      duration: 3,
                      ease: "easeInOut",
                    }}
                    className="w-12 h-12 rounded-full bg-gradient-to-tr from-purple-500 to-pink-300 flex items-center justify-center shadow-[0_0_20px_rgba(255,0,255,0.6)] mb-3"
                  >
                    <Type size={24} className="text-white drop-shadow-md" />
                  </motion.div>
                  <h3 className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-200 to-purple-500 tracking-wide">
                    Այբուբեն
                  </h3>
                  <p className="text-[10px] text-gray-400 font-medium mt-1">
                    Սովորիր տառերը
                  </p>
                </div>
              </motion.div>
            </Link>
          </div>
        </div>

        {/* ─── MAIN LEARNING PATH ─── */}
        <div className="max-w-4xl mx-auto px-4 md:px-8 pb-32 w-full mt-4">
          {/* Unit Selector */}
          {units.length > 1 && (
            <div className="mb-6">
              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                <button
                  onClick={() => setSelectedUnit(null)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                    !selectedUnit
                      ? "bg-[#FFA500] text-black"
                      : "bg-white/40 dark:bg-gray-900/50 backdrop-blur-sm border border-white/20 dark:border-white/5 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.2)]"
                  }`}
                >
                  📚 {t("page_all")}
                </button>
                {units.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => setSelectedUnit(u.id)}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                      selectedUnit === u.id
                        ? "bg-[#FFA500] text-black"
                        : "bg-white/40 dark:bg-gray-900/50 backdrop-blur-sm border border-white/20 dark:border-white/5 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.2)]"
                    }`}
                  >
                    {u.iconEmoji} {u.title[native] || u.title.en}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Snake Paths */}
          <div className="flex flex-col gap-16 md:gap-20">
            {filteredUnits.length === 0 ? (
              <div className="text-center py-16">
                <div className="text-6xl mb-4">🔍</div>
                <p className="text-gray-600 dark:text-gray-400 font-medium">
                  {t("page_no_units")}
                </p>
              </div>
            ) : (
              filteredUnits.map((unit) => {
                const lessons = allLessons.filter(
                  (l) => l.unitId === unit.id
                );
                const completed = lessons.filter(
                  (l) => (rewards.crowns[l.id] || 0) > 0
                ).length;
                const pct = lessons.length
                  ? (completed / lessons.length) * 100
                  : 0;
                const isComplete = pct === 100;

                return (
                  <GlassCard
                    key={unit.id}
                    variant="world"
                    className="p-4 md:p-6 relative overflow-hidden"
                  >
                    <div className="flex flex-col items-center mb-6">
                      <div className="px-4 md:px-6 py-2 md:py-3 rounded-2xl bg-white/40 dark:bg-gray-900/50 backdrop-blur-sm border border-white/20 dark:border-white/5 relative shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.2)] max-w-full">
                        <div className="flex items-center gap-2 md:gap-3 flex-wrap justify-center">
                          <span className="text-xl md:text-2xl">
                            {unit.iconEmoji}
                          </span>
                          <h2 className="text-lg md:text-2xl font-black text-[#FFA500] text-center">
                            {unit.title[native] || unit.title.en}
                          </h2>
                          {isComplete && (
                            <motion.span
                              initial={{ scale: 0, rotate: -20 }}
                              animate={{ scale: 1, rotate: 0 }}
                              className="text-lg md:text-xl"
                            >
                              🌟
                            </motion.span>
                          )}
                        </div>
                        <p className="text-[10px] text-center text-gray-500 dark:text-gray-400 font-bold uppercase mt-1">
                          {unit.description[native] || unit.description.en}
                        </p>
                      </div>

                      {isComplete && (
                        <Confetti
                          color={unit.colorFrom || "#D90012"}
                          count={20}
                          active={isComplete}
                        />
                      )}

                      <UnitProgressBar
                        completed={completed}
                        total={lessons.length}
                      />
                    </div>

                    <SnakePath
                      lessons={lessons}
                      unit={unit}
                      crowns={rewards.crowns}
                      onStart={startLesson}
                      native={native}
                      isUnlocked={unlockAllActive}
                    />
                  </GlassCard>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* ─── TOAST ─── */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed bottom-28 left-1/2 -translate-x-1/2 z-50 bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm border px-6 py-3 max-w-sm rounded-xl text-center shadow-xl ${
              toastType === "success"
                ? "border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                : toastType === "error"
                ? "border-red-500/30 text-red-600 dark:text-red-400"
                : "border-blue-500/30 text-blue-600 dark:text-blue-400"
            }`}
          >
            <p className="text-sm font-medium">{toastMessage}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── SCROLL TOP ─── */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={() =>
              topRef.current?.scrollIntoView({ behavior: "smooth" })
            }
            className="fixed bottom-24 right-4 md:right-6 z-50 bg-white/40 dark:bg-gray-900/50 backdrop-blur-sm border border-white/20 dark:border-white/5 p-3 md:p-3.5 rounded-2xl shadow-lg transition-all"
          >
            <ArrowUp size={18} className="text-gray-900 dark:text-white" />
          </motion.button>
        )}
      </AnimatePresence>

      <BottomNav />
    </div>
  );
}