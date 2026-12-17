// Spaced Repetition System (SRS) – mastery tracking
export interface MasteryEntry {
  wordId: string;
  level: number;          // 0..5 (0 = never seen, 5 = mastered)
  nextReviewDate: number; // timestamp
  lastScore: number;      // 0..1
  intervalDays: number;
}

const STORAGE_KEY = "nur_mastery";
const CORRUPT_BACKUP_KEY = "nur_mastery_corrupt_backup_v1";

function isMasteryEntry(value: unknown, key: string): value is MasteryEntry {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.wordId === "string" &&
    entry.wordId === key &&
    typeof entry.level === "number" &&
    Number.isInteger(entry.level) &&
    entry.level >= 0 &&
    entry.level <= 5 &&
    typeof entry.nextReviewDate === "number" &&
    Number.isFinite(entry.nextReviewDate) &&
    typeof entry.lastScore === "number" &&
    Number.isFinite(entry.lastScore) &&
    entry.lastScore >= 0 &&
    entry.lastScore <= 1 &&
    typeof entry.intervalDays === "number" &&
    Number.isFinite(entry.intervalDays) &&
    entry.intervalDays >= 0
  );
}

function preserveCorruptMastery(raw: string): void {
  try {
    // Keep the first recovery copy; never overwrite an earlier backup.
    if (localStorage.getItem(CORRUPT_BACKUP_KEY) === null) {
      localStorage.setItem(CORRUPT_BACKUP_KEY, raw);
    }
  } catch {
    // Storage may be full or unavailable. Reading progress must still work.
  }
}

export function loadMastery(): Record<string, MasteryEntry> {
  if (typeof window === "undefined") return {};

  let raw: string | null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return {};
  }
  if (!raw) return {};

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    preserveCorruptMastery(raw);
    return {};
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    preserveCorruptMastery(raw);
    return {};
  }

  const validEntries: Record<string, MasteryEntry> = {};
  let hasInvalidEntry = false;
  for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
    if (isMasteryEntry(value, key)) validEntries[key] = value;
    else hasInvalidEntry = true;
  }

  if (hasInvalidEntry) preserveCorruptMastery(raw);
  return validEntries;
}

export function saveMastery(mastery: Record<string, MasteryEntry>): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mastery));
  } catch {
    // Keep the app usable when browser storage is unavailable or full.
  }
}

export function updateMastery(wordId: string, score: number): void {
  if (!wordId || !Number.isFinite(score)) return;
  const normalizedScore = Math.max(0, Math.min(1, score));
  const mastery = loadMastery();
  const entry = mastery[wordId] || {
    wordId,
    level: 0,
    nextReviewDate: Date.now(),
    lastScore: 0,
    intervalDays: 0,
  };

  // Simple Leitner-like progression
  if (normalizedScore >= 0.9) {
    entry.level = Math.min(5, entry.level + 1);
    entry.intervalDays = [0, 1, 2, 4, 7, 14][entry.level];
  } else if (normalizedScore < 0.7) {
    entry.level = Math.max(0, entry.level - 1);
    entry.intervalDays = [0, 1, 2, 4, 7, 14][entry.level];
  }
  entry.lastScore = normalizedScore;
  entry.nextReviewDate = Date.now() + entry.intervalDays * 24 * 60 * 60 * 1000;
  mastery[wordId] = entry;
  saveMastery(mastery);
}

export function getDueWords(): string[] {
  const now = Date.now();
  const mastery = loadMastery();
  return Object.values(mastery)
    .filter((entry) => entry.nextReviewDate <= now && entry.level < 5)
    .map((entry) => entry.wordId);
}
