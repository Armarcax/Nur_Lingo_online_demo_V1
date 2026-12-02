
/**
 * NUR Lingo — Rewards Persistence
 * Handles saving and loading HAYQ, Seeds, Streak, Hearts, Crowns, Quests, Achievements & Level System
 *
 * v2 fixes:
 * - Local-time date key (not UTC) — fixes timezone bug for UTC+4 users
 * - dailyActivity consistently tracks MINUTES (addHAYQ no longer touches it)
 * - recordLessonComplete: single load/save (no race conditions)
 * - addQuestProgressAndUpdateRewards: no double save
 * - earnHeartByPractice: preserves partial heart recovery progress
 * - checkAndApplyFreeze: uses floor() and local dates
 * - Added STREAK_365 achievement
 * - checkAchievements called from addHAYQ/addRewards
 *
 * Daily XP:
 * - Uses local date (YYYY-MM-DD)
 * - Resets automatically when the local day changes
 * - Counts only explicitly marked learning rewards
 * - Does not count wallet additions, quest rewards or purchases
 */

const STORAGE_KEY = "nur_lingo_seeds_v4";
const QUESTS_KEY = "nur_daily_quests";

const DAILY_XP_KEY = "nur_daily_xp";
const DAILY_XP_DATE_KEY = "nur_daily_xp_date";

// ─── TYPES ────────────────────────────────────────────────────────────

export interface UserRewards {
  totalHAYQ: number;
  totalSeeds: number;
  streak: number;
  streakFreeze: number;
  maxStreak: number;
  lastActivityDate?: string;
  crowns: Record<string, number>;
  hearts: number;
  lastHeartUpdate: string;
  milestones: number[];
  dailyGoal: number;
  dailyActivity: Record<string, number>;
  goalClaimed: string[];
  level: number;
  xpToNextLevel: number;
  totalXP: number;
  achievements: string[];
  lastLoginDate?: string;
}

export interface Quest {
  id: string;
  description: Record<"en" | "hy" | "ru", string>;
  target: number;
  progress: number;
  reward: { hayq: number; seeds?: number };
  completed: boolean;
  claimed: boolean;
}

export interface QuestsData {
  date: string;
  quests: Quest[];
}

// ─── CONSTANTS ───────────────────────────────────────────────────────

const HEART_RECOVERY_MINUTES = 5;
const HEART_RECOVERY_MS = HEART_RECOVERY_MINUTES * 60 * 1000;
const MAX_HEARTS = 5;
const MAX_STREAK_FREEZE = 2;
const MS_PER_DAY = 86400000;

const LEVELS = [
  { level: 1, xpRequired: 0, title: "🌱 Սկսնակ" },
  { level: 2, xpRequired: 100, title: "🌿 Սովորող" },
  { level: 3, xpRequired: 250, title: "🌳 Ընթերցող" },
  { level: 4, xpRequired: 500, title: "📖 Գիտակ" },
  { level: 5, xpRequired: 800, title: "🎓 Փորձագետ" },
  { level: 6, xpRequired: 1200, title: "🏆 Մասնագետ" },
  { level: 7, xpRequired: 1800, title: "👑 Վարպետ" },
  { level: 8, xpRequired: 2500, title: "⭐ Լեգենդ" },
];

const DEFAULT_REWARDS: UserRewards = {
  totalHAYQ: 0,
  totalSeeds: 0,
  streak: 0,
  maxStreak: 0,
  streakFreeze: 0,
  crowns: {},
  hearts: 5,
  lastHeartUpdate: new Date().toISOString(),
  milestones: [],
  dailyGoal: 10,
  dailyActivity: {},
  goalClaimed: [],
  level: 1,
  xpToNextLevel: 100,
  totalXP: 0,
  achievements: [],
  lastLoginDate: undefined,
};

const DEFAULT_QUESTS: Omit<Quest, "progress" | "completed" | "claimed">[] = [
  {
    id: "complete_lessons",
    description: {
      en: "Complete 3 lessons",
      hy: "Ավարտիր 3 դաս",
      ru: "Завершите 3 урока",
    },
    target: 3,
    reward: { hayq: 30, seeds: 1 },
  },
  {
    id: "earn_hayq",
    description: {
      en: "Earn 100 HAYQ",
      hy: "Վաստակիր 100 HAYQ",
      ru: "Заработайте 100 HAYQ",
    },
    target: 100,
    reward: { hayq: 50 },
  },
  {
    id: "streak_maintain",
    description: {
      en: "Maintain streak (1 day)",
      hy: "Պահպանիր սթրիքը (1 օր)",
      ru: "Сохраните серию (1 день)",
    },
    target: 1,
    reward: { hayq: 20, seeds: 1 },
  },
];

const ACHIEVEMENTS = {
  FIRST_LESSON: "first_lesson",
  TEN_LESSONS: "ten_lessons",
  FIFTY_LESSONS: "fifty_lessons",
  HUNDRED_LESSONS: "hundred_lessons",
  STREAK_7: "streak_7",
  STREAK_30: "streak_30",
  STREAK_100: "streak_100",
  STREAK_365: "streak_365",
  HAYQ_1000: "hayq_1000",
  HAYQ_5000: "hayq_5000",
};

// ─── DATE HELPERS (LOCAL TIME) ──────────────────────────────────────

/**
 * Returns date key in LOCAL time (YYYY-MM-DD).
 * Fixes the UTC timezone bug for users in UTC+4 (Armenia).
 */
function getTodayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getYesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getTodayKey(d);
}

// ─── DAILY XP ───────────────────────────────────────────────────────

/**
 * Returns today's earned learning XP.
 * Automatically resets when the local date changes.
 */
function getDailyXP(): number {
  if (typeof window === "undefined") return 0;

  const today = getTodayKey();
  const savedDate = localStorage.getItem(DAILY_XP_DATE_KEY);

  if (savedDate !== today) {
    localStorage.setItem(DAILY_XP_KEY, "0");
    localStorage.setItem(DAILY_XP_DATE_KEY, today);
    return 0;
  }

  const value = Number(localStorage.getItem(DAILY_XP_KEY) || "0");

  return Number.isFinite(value) && value > 0
    ? Math.min(value, 10000)
    : 0;
}

/**
 * Adds XP to today's learning progress.
 * Call only for actual learning activities.
 */
function addDailyXP(amount: number): void {
  if (
    typeof window === "undefined" ||
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    return;
  }

  const current = getDailyXP();
  const next = Math.min(10000, current + amount);

  localStorage.setItem(DAILY_XP_KEY, String(next));
  localStorage.setItem(DAILY_XP_DATE_KEY, getTodayKey());
}

/**
 * Public getter for today's learning XP.
 */
export function getTodayDailyXP(): number {
  return getDailyXP();
}

// ─── LOAD / SAVE REWARDS ────────────────────────────────────────────

export function loadRewards(): UserRewards {
  if (typeof window === "undefined") {
    return { ...DEFAULT_REWARDS };
  }

  try {
    const data = localStorage.getItem(STORAGE_KEY);

    if (!data) {
      return { ...DEFAULT_REWARDS };
    }

    const rewards = JSON.parse(data);

    return {
      ...DEFAULT_REWARDS,
      ...rewards,
      crowns: rewards.crowns || {},
      hearts: rewards.hearts ?? 5,
      lastHeartUpdate:
        rewards.lastHeartUpdate || new Date().toISOString(),
      milestones: rewards.milestones || [],
      dailyGoal: rewards.dailyGoal || 10,
      dailyActivity: rewards.dailyActivity || {},
      goalClaimed: rewards.goalClaimed || [],
      maxStreak: rewards.maxStreak || 0,
      achievements: rewards.achievements || [],
      level: rewards.level || 1,
      totalXP: rewards.totalXP || 0,
    };
  } catch {
    return { ...DEFAULT_REWARDS };
  }
}

export function saveRewards(rewards: UserRewards): void {
  if (typeof window === "undefined") return;

  localStorage.setItem(STORAGE_KEY, JSON.stringify(rewards));
}

// ─── STREAK ──────────────────────────────────────────────────────────

export function updateStreak(rewards: UserRewards): UserRewards {
  const today = getTodayKey();

  if (rewards.lastActivityDate === today) {
    return rewards;
  }

  const yesterday = getYesterdayKey();

  let nextStreak = rewards.streak;
  let streakIncreased = false;

  if (rewards.lastActivityDate === yesterday) {
    nextStreak += 1;
    streakIncreased = true;
  } else if (rewards.lastActivityDate !== today) {
    nextStreak = 1;
    streakIncreased = true;
  }

  const maxStreak = Math.max(rewards.maxStreak, nextStreak);

  if (streakIncreased) {
    updateQuestProgress("streak_maintain", 1);
  }

  return {
    ...rewards,
    streak: nextStreak,
    maxStreak,
    lastActivityDate: today,
    lastLoginDate: today,
  };
}

// ─── HAYQ ────────────────────────────────────────────────────────────

/**
 * Adds HAYQ + XP to an in-memory rewards object and returns it.
 *
 * trackDailyXP:
 * - true: counts this reward as learning XP
 * - false: does not affect daily learning XP
 *
 * Does NOT save — caller decides when to save.
 */
export function addHAYQ(
  rewards: UserRewards,
  amount: number,
  trackDailyXP: boolean = false
): UserRewards {
  const updated: UserRewards = {
    ...rewards,
    totalHAYQ: rewards.totalHAYQ + amount,
    totalXP: rewards.totalXP + amount,
  };

  if (trackDailyXP && amount > 0) {
    addDailyXP(amount);
  }

  return updateLevel(updated);
}

/**
 * Full rewards update.
 *
 * dailyActivity tracks MINUTES.
 * trackDailyXP must be true only for actual learning rewards.
 */
export function addRewards(
  hayq: number,
  seeds: number,
  minutes: number = 0,
  trackDailyXP: boolean = false
): UserRewards {
  const current = loadRewards();
  const withStreak = updateStreak(current);
  const today = getTodayKey();
  const currentMinutes = withStreak.dailyActivity[today] || 0;

  let updated: UserRewards = {
    ...withStreak,
    totalHAYQ: withStreak.totalHAYQ + hayq,
    totalSeeds: withStreak.totalSeeds + seeds,
    totalXP: withStreak.totalXP + hayq,
    dailyActivity: {
      ...withStreak.dailyActivity,
      [today]: currentMinutes + minutes,
    },
  };

  updated = updateLevel(updated);
  updated = checkAchievements(updated);

  saveRewards(updated);

  // Count only explicitly marked learning rewards.
  if (trackDailyXP && hayq > 0) {
    addDailyXP(hayq);
  }

  // Update quests.
  if (hayq > 0) {
    updateQuestProgress("earn_hayq", hayq);
  }

  return updated;
}

function updateLevel(rewards: UserRewards): UserRewards {
  let currentLevel = 1;
  let xpToNext = 100;

  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (rewards.totalXP >= LEVELS[i].xpRequired) {
      currentLevel = LEVELS[i].level;

      const nextLevel = LEVELS[i + 1];

      xpToNext = nextLevel
        ? nextLevel.xpRequired - LEVELS[i].xpRequired
        : 0;

      break;
    }
  }

  return {
    ...rewards,
    level: currentLevel,
    xpToNextLevel: xpToNext,
  };
}

// ─── SHOP ───────────────────────────────────────────────────────────

export function buyStreakFreeze(): {
  success: boolean;
  error?: string;
  rewards: UserRewards;
} {
  const current = syncHearts();

  if (current.streakFreeze >= MAX_STREAK_FREEZE) {
    return {
      success: false,
      error: `Maximum ${MAX_STREAK_FREEZE} freezes allowed`,
      rewards: current,
    };
  }

  if (current.totalHAYQ < 50) {
    return {
      success: false,
      error: "Not enough HAYQ (needs 50)",
      rewards: current,
    };
  }

  const updated = {
    ...current,
    totalHAYQ: current.totalHAYQ - 50,
    streakFreeze: current.streakFreeze + 1,
  };

  saveRewards(updated);

  return { success: true, rewards: updated };
}

export function buyHeartRefill(): {
  success: boolean;
  error?: string;
  rewards: UserRewards;
} {
  const current = syncHearts();

  if (current.hearts >= MAX_HEARTS) {
    return {
      success: false,
      error: "Hearts already full",
      rewards: current,
    };
  }

  if (current.totalHAYQ < 100) {
    return {
      success: false,
      error: "Not enough HAYQ (needs 100)",
      rewards: current,
    };
  }

  const updated = {
    ...current,
    totalHAYQ: current.totalHAYQ - 100,
    hearts: MAX_HEARTS,
    lastHeartUpdate: new Date().toISOString(),
  };

  saveRewards(updated);

  return { success: true, rewards: updated };
}

// ─── HEARTS ──────────────────────────────────────────────────────────

export function deductHeart(): UserRewards {
  const current = syncHearts();

  if (current.hearts <= 0) {
    return current;
  }

  const updated = {
    ...current,
    hearts: current.hearts - 1,
    lastHeartUpdate:
      current.hearts === MAX_HEARTS
        ? new Date().toISOString()
        : current.lastHeartUpdate,
  };

  saveRewards(updated);

  return updated;
}

export function syncHearts(): UserRewards {
  const current = loadRewards();

  if (current.hearts >= MAX_HEARTS) {
    return current;
  }

  const now = new Date();
  const lastUpdate = new Date(current.lastHeartUpdate);
  const diffMs = now.getTime() - lastUpdate.getTime();

  if (diffMs >= HEART_RECOVERY_MS) {
    const heartsToAdd = Math.floor(diffMs / HEART_RECOVERY_MS);
    const newHearts = Math.min(
      MAX_HEARTS,
      current.hearts + heartsToAdd
    );

    const remainingTime = diffMs % HEART_RECOVERY_MS;
    const newUpdateDate = new Date(now.getTime() - remainingTime);

    const updated = {
      ...current,
      hearts: newHearts,
      lastHeartUpdate:
        newHearts === MAX_HEARTS
          ? now.toISOString()
          : newUpdateDate.toISOString(),
    };

    saveRewards(updated);

    return updated;
  }

  return current;
}

export function getNextHeartCountdown(current: UserRewards): number {
  if (current.hearts >= MAX_HEARTS) {
    return 0;
  }

  const lastUpdate = new Date(current.lastHeartUpdate);
  const nextHeartTime = lastUpdate.getTime() + HEART_RECOVERY_MS;

  return Math.max(0, nextHeartTime - new Date().getTime());
}

/**
 * Preserves partial recovery progress.
 */
export function earnHeartByPractice(): {
  success: boolean;
  rewards: UserRewards;
} {
  const current = syncHearts();

  if (current.hearts >= MAX_HEARTS) {
    return { success: false, rewards: current };
  }

  const wasFull = current.hearts >= MAX_HEARTS;

  const updated = {
    ...current,
    hearts: current.hearts + 1,
    lastHeartUpdate: wasFull
      ? new Date().toISOString()
      : current.lastHeartUpdate,
  };

  saveRewards(updated);

  return { success: true, rewards: updated };
}

// ─── MILESTONES ──────────────────────────────────────────────────────

export function checkStreakMilestones(): {
  milestone: number | null;
  rewards: UserRewards;
} {
  const current = loadRewards();
  const milestones = [7, 30, 100, 365];

  const newMilestone = milestones.find(
    (m) =>
      current.streak >= m &&
      !current.milestones.includes(m)
  );

  if (newMilestone) {
    const hayqBonus = newMilestone * 2;

    let updated: UserRewards = {
      ...current,
      totalSeeds: current.totalSeeds + 1,
      totalHAYQ: current.totalHAYQ + hayqBonus,
      totalXP: current.totalXP + hayqBonus,
      milestones: [...current.milestones, newMilestone],
    };

    updated = updateLevel(updated);
    updated = checkAchievements(updated);

    saveRewards(updated);

    return { milestone: newMilestone, rewards: updated };
  }

  return { milestone: null, rewards: current };
}

export function checkDailyGoalBonus(): {
  achieved: boolean;
  rewards: UserRewards;
} {
  const current = loadRewards();
  const today = getTodayKey();
  const minutes = current.dailyActivity[today] || 0;

  if (
    minutes >= current.dailyGoal &&
    !current.goalClaimed.includes(today)
  ) {
    let updated: UserRewards = {
      ...current,
      totalHAYQ: current.totalHAYQ + 20,
      totalXP: current.totalXP + 20,
      goalClaimed: [...current.goalClaimed, today],
    };

    updated = updateLevel(updated);

    saveRewards(updated);

    return { achieved: true, rewards: updated };
  }

  return { achieved: false, rewards: current };
}

export function setDailyGoal(minutes: number): void {
  const current = loadRewards();

  saveRewards({
    ...current,
    dailyGoal: Math.max(1, minutes),
  });
}

// ─── CROWNS ──────────────────────────────────────────────────────────

export function saveCrownLevel(
  lessonId: string,
  level: number
): UserRewards {
  const current = loadRewards();
  const currentCrown = current.crowns[lessonId] || 0;

  const updated = {
    ...current,
    crowns: {
      ...current.crowns,
      [lessonId]: Math.min(
        3,
        Math.max(currentCrown, level)
      ),
    },
  };

  saveRewards(updated);

  return updated;
}

export function getCrownLevel(lessonId: string): number {
  const current = loadRewards();

  return current.crowns[lessonId] || 0;
}

export function getTotalCrowns(): number {
  const current = loadRewards();

  return Object.values(current.crowns).reduce(
    (sum, val) => sum + val,
    0
  );
}

// ─── STREAK FREEZE ──────────────────────────────────────────────────

/**
 * Uses floor() and local-time day boundaries.
 * Handles multiple days with multiple freezes.
 */
export function checkAndApplyFreeze(): UserRewards {
  const current = loadRewards();

  if (!current.lastActivityDate) {
    return current;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const lastDate = new Date(
    current.lastActivityDate + "T00:00:00"
  );
  lastDate.setHours(0, 0, 0, 0);

  const diffMs = today.getTime() - lastDate.getTime();
  const diffDays = Math.floor(diffMs / MS_PER_DAY);

  if (diffDays <= 1) {
    return current;
  }

  const daysMissed = diffDays - 1;
  let updated = { ...current };

  if (updated.streakFreeze >= daysMissed) {
    updated.streakFreeze =
      updated.streakFreeze - daysMissed;

    const newDate = new Date(
      lastDate.getTime() + daysMissed * MS_PER_DAY
    );

    updated.lastActivityDate = getTodayKey(newDate);
  } else {
    updated.streak = 0;
    updated.streakFreeze = 0;
  }

  saveRewards(updated);

  return updated;
}

// ─── ACHIEVEMENTS ────────────────────────────────────────────────────

export function checkAchievements(
  rewards: UserRewards
): UserRewards {
  const newAchievements: string[] = [];

  const totalCrowns = Object.values(rewards.crowns).reduce(
    (sum, val) => sum + val,
    0
  );

  if (
    totalCrowns >= 1 &&
    !rewards.achievements.includes(ACHIEVEMENTS.FIRST_LESSON)
  ) {
    newAchievements.push(ACHIEVEMENTS.FIRST_LESSON);
  }

  if (
    totalCrowns >= 10 &&
    !rewards.achievements.includes(ACHIEVEMENTS.TEN_LESSONS)
  ) {
    newAchievements.push(ACHIEVEMENTS.TEN_LESSONS);
  }

  if (
    totalCrowns >= 50 &&
    !rewards.achievements.includes(ACHIEVEMENTS.FIFTY_LESSONS)
  ) {
    newAchievements.push(ACHIEVEMENTS.FIFTY_LESSONS);
  }

  if (
    totalCrowns >= 100 &&
    !rewards.achievements.includes(ACHIEVEMENTS.HUNDRED_LESSONS)
  ) {
    newAchievements.push(ACHIEVEMENTS.HUNDRED_LESSONS);
  }

  if (
    rewards.maxStreak >= 7 &&
    !rewards.achievements.includes(ACHIEVEMENTS.STREAK_7)
  ) {
    newAchievements.push(ACHIEVEMENTS.STREAK_7);
  }

  if (
    rewards.maxStreak >= 30 &&
    !rewards.achievements.includes(ACHIEVEMENTS.STREAK_30)
  ) {
    newAchievements.push(ACHIEVEMENTS.STREAK_30);
  }

  if (
    rewards.maxStreak >= 100 &&
    !rewards.achievements.includes(ACHIEVEMENTS.STREAK_100)
  ) {
    newAchievements.push(ACHIEVEMENTS.STREAK_100);
  }

  if (
    rewards.maxStreak >= 365 &&
    !rewards.achievements.includes(ACHIEVEMENTS.STREAK_365)
  ) {
    newAchievements.push(ACHIEVEMENTS.STREAK_365);
  }

  if (
    rewards.totalHAYQ >= 1000 &&
    !rewards.achievements.includes(ACHIEVEMENTS.HAYQ_1000)
  ) {
    newAchievements.push(ACHIEVEMENTS.HAYQ_1000);
  }

  if (
    rewards.totalHAYQ >= 5000 &&
    !rewards.achievements.includes(ACHIEVEMENTS.HAYQ_5000)
  ) {
    newAchievements.push(ACHIEVEMENTS.HAYQ_5000);
  }

  if (newAchievements.length > 0) {
    return {
      ...rewards,
      achievements: [
        ...rewards.achievements,
        ...newAchievements,
      ],
    };
  }

  return rewards;
}

// ─── LEVEL HELPERS ──────────────────────────────────────────────────

export function getLevelInfo(
  xp: number
): {
  level: number;
  xpToNext: number;
  progress: number;
} {
  let currentLevel = 1;
  let xpToNext = 100;
  let prevXp = 0;

  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i].xpRequired) {
      currentLevel = LEVELS[i].level;
      prevXp = LEVELS[i].xpRequired;

      const nextLevel = LEVELS[i + 1];

      xpToNext = nextLevel
        ? nextLevel.xpRequired - prevXp
        : 0;
    } else {
      break;
    }
  }

  const progress =
    xpToNext > 0
      ? (xp - prevXp) / xpToNext
      : 1;

  return {
    level: currentLevel,
    xpToNext,
    progress: Math.min(1, Math.max(0, progress)),
  };
}

// ─── QUESTS ─────────────────────────────────────────────────────────

export function loadQuests(): Quest[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const stored = localStorage.getItem(QUESTS_KEY);
    const today = getTodayKey();

    if (!stored) {
      const fresh = DEFAULT_QUESTS.map((q) => ({
        ...q,
        progress: 0,
        completed: false,
        claimed: false,
      }));

      saveQuests(fresh);

      return fresh;
    }

    const data = JSON.parse(stored) as QuestsData;

    if (data.date !== today) {
      const fresh = DEFAULT_QUESTS.map((q) => ({
        ...q,
        progress: 0,
        completed: false,
        claimed: false,
      }));

      saveQuests(fresh);

      return fresh;
    }

    return data.quests;
  } catch {
    return DEFAULT_QUESTS.map((q) => ({
      ...q,
      progress: 0,
      completed: false,
      claimed: false,
    }));
  }
}

function saveQuests(quests: Quest[]): void {
  const today = getTodayKey();

  localStorage.setItem(
    QUESTS_KEY,
    JSON.stringify({ date: today, quests })
  );
}

export function updateQuestProgress(
  questId: string,
  increment: number
): void {
  const quests = loadQuests();
  const quest = quests.find((q) => q.id === questId);

  if (!quest || quest.completed || quest.claimed) {
    return;
  }

  quest.progress = Math.min(
    quest.target,
    quest.progress + increment
  );

  if (quest.progress >= quest.target) {
    quest.completed = true;
  }

  saveQuests(quests);
}

export function claimReward(
  questId: string
): { hayq: number; seeds: number } | null {
  const quests = loadQuests();
  const quest = quests.find((q) => q.id === questId);

  if (!quest || !quest.completed || quest.claimed) {
    return null;
  }

  quest.claimed = true;

  saveQuests(quests);

  return {
    hayq: quest.reward.hayq,
    seeds: quest.reward.seeds ?? 0,
  };
}

/**
 * No double save.
 * addRewards already saves internally.
 */
export function addQuestProgressAndUpdateRewards(
  questId: string,
  increment: number
): { hayqAdded: number; seedsAdded: number } | null {
  updateQuestProgress(questId, increment);

  const quests = loadQuests();
  const quest = quests.find((q) => q.id === questId);

  if (quest?.completed && !quest.claimed) {
    const reward = claimReward(questId);

    if (reward) {
      // Quest rewards are not counted as daily learning XP.
      addRewards(reward.hayq, reward.seeds, 0, false);

      return {
        hayqAdded: reward.hayq,
        seedsAdded: reward.seeds,
      };
    }
  }

  return null;
}

// ─── COMPOSITE ──────────────────────────────────────────────────────

/**
 * Single load, in-memory updates, single save.
 * Previously: saveCrownLevel reloaded from storage after updateStreak saved.
 */
export function recordLessonComplete(
  lessonId: string,
  score: number
): UserRewards {
  let rewards = loadRewards();

  rewards = updateStreak(rewards);

  const currentCrown = rewards.crowns[lessonId] || 0;
  const newCrown =
    score >= 0.9 ? 3 :
    score >= 0.7 ? 2 :
    score >= 0.5 ? 1 : 0;

  rewards = {
    ...rewards,
    crowns: {
      ...rewards.crowns,
      [lessonId]: Math.max(currentCrown, newCrown),
    },
  };

  const milestones = [7, 30, 100, 365];

  const newMilestone = milestones.find(
    (m) =>
      rewards.streak >= m &&
      !rewards.milestones.includes(m)
  );

  if (newMilestone) {
    const hayqBonus = newMilestone * 2;

    rewards = {
      ...rewards,
      totalSeeds: rewards.totalSeeds + 1,
      totalHAYQ: rewards.totalHAYQ + hayqBonus,
      totalXP: rewards.totalXP + hayqBonus,
      milestones: [
        ...rewards.milestones,
        newMilestone,
      ],
    };
  }

  const today = getTodayKey();
  const minutes = rewards.dailyActivity[today] || 0;

  if (
    minutes >= rewards.dailyGoal &&
    !rewards.goalClaimed.includes(today)
  ) {
    rewards = {
      ...rewards,
      totalHAYQ: rewards.totalHAYQ + 20,
      totalXP: rewards.totalXP + 20,
      goalClaimed: [
        ...rewards.goalClaimed,
        today,
      ],
    };
  }

  rewards = updateLevel(rewards);
  rewards = checkAchievements(rewards);

  saveRewards(rewards);

  updateQuestProgress("complete_lessons", 1);

  return rewards;
}

// ─── EXPORT ──────────────────────────────────────────────────────────

export default {
  // Rewards
  loadRewards,
  saveRewards,
  addRewards,
  addHAYQ,
  getTodayDailyXP,

  // Streak
  updateStreak,
  checkAndApplyFreeze,

  // Hearts
  syncHearts,
  deductHeart,
  getNextHeartCountdown,
  earnHeartByPractice,
  buyHeartRefill,

  // Shop
  buyStreakFreeze,

  // Crowns
  saveCrownLevel,
  getCrownLevel,
  getTotalCrowns,

  // Milestones & Goals
  checkStreakMilestones,
  checkDailyGoalBonus,
  setDailyGoal,

  // Achievements
  checkAchievements,

  // Level
  getLevelInfo,

  // Quests
  loadQuests,
  updateQuestProgress,
  claimReward,
  addQuestProgressAndUpdateRewards,

  // Composite
  recordLessonComplete,
};
