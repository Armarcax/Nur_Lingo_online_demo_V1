
import type { Lang } from "./civil-protection";

export type Course33Tri = Record<Lang, string>;

export type Course33SectionType =
  | "content"
  | "explanation"
  | "definitions"
  | "safety_rules"
  | "text";

export interface Course33Item {
  id: string;
  term: Course33Tri;
  text: Course33Tri;
  metadata: Record<string, unknown>;
}

export interface Course33Group {
  id: string;
  label: Course33Tri;
  content: Record<Lang, string[]>;
  items: Course33Item[];
  metadata: Record<string, unknown>;
}

export interface Course33Section {
  id: string;
  type: Course33SectionType;
  title: Course33Tri;
  content: Record<Lang, string[]>;
  items: Course33Item[];
  groups: Course33Group[];
  note: Course33Tri;
  metadata: Record<string, unknown>;
}

export interface Course33Option {
  id: string;
  text: Course33Tri;
}

export interface Course33Question {
  id: string;
  type: "single_choice";
  question: Course33Tri;
  options: Course33Option[];
  correct_answer: string;
  explanation: Course33Tri;
}

export interface Course33Objective {
  id: string;
  text: Course33Tri;
}

export interface Course33Nurrik {
  intro: Course33Tri;
  key_message: Course33Tri;
  conclusion: Course33Tri;
}

export interface Course33Source {
  book?: string | null;
  authors?: string | null;
  institution?: string | null;
  year?: number | string | null;
  chapter?: string | null;
  pages?: string | null;
  [key: string]: unknown;
}

export interface Course33Lesson {
  id: string;
  order: number;
  title: Course33Tri;
  description: Course33Tri;
  estimated_duration_minutes: number;
  difficulty: string;
  learning_objectives: Course33Objective[];
  source: Course33Source;
  sections: Course33Section[];
  nurrik: Course33Nurrik;
  key_points: Course33Objective[];
  quiz: {
    question_count: number;
    questions: Course33Question[];
  };
  related_question_ids: number[];
  status: string;
}

export interface Course33Data {
  id: string;
  title: Course33Tri;
  mascot: string;
  language: string;
  lessons: Course33Lesson[];
  lesson_count: number;
  content_languages: Lang[];
  source_note: Course33Tri;
  section_schema_version: string;
}

export interface Course33File {
  course: Course33Data;
}

export interface Course33LessonResult {
  bestScore: number;
  attempts: number;
  passed: boolean;
  lastScore: number;
  completedAt: string | null;
  lastAttemptAt: string | null;
}

export type Course33Progress = Record<
  string,
  Course33LessonResult
>;

export const COURSE33_PASS_PERCENT = 80;

export const COURSE33_DATA_URL =
  "/qp_test/NUR_Lingo_Civil_Protection_33_Lessons_UNIFIED.json";

const PROGRESS_KEY = "nur_cp_course33_progress_v1";
const LANGUAGE_KEY = "nur_cp_course33_lang_v1";

const DEFAULT_LANGUAGE: Lang = "hy";

/**
 * Բեռնում է 33 դասերի ամբողջական JSON-ը։
 * Տվյալները վերցվում են public/qp_test պանակից։
 */
export async function loadCourse33(): Promise<Course33Data> {
  const response = await fetch(COURSE33_DATA_URL, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      `Չհաջողվեց բեռնել քաղաքացիական պաշտպանության դասընթացը (${response.status})`
    );
  }

  const data = (await response.json()) as Course33File;

  if (
    !data.course ||
    !Array.isArray(data.course.lessons) ||
    data.course.lessons.length !== 33
  ) {
    throw new Error("Դասընթացի JSON կառուցվածքը սխալ է կամ դասերի քանակը 33 չէ։");
  }

  return data.course;
}

/**
 * Վերադարձնում է պահպանված լեզուն։
 */
export function loadCourse33Language(): Lang {
  if (typeof window === "undefined") {
    return DEFAULT_LANGUAGE;
  }

  try {
    const saved = localStorage.getItem(LANGUAGE_KEY);

    if (saved === "hy" || saved === "en" || saved === "ru") {
      return saved;
    }
  } catch {
    // LocalStorage-ը կարող է անհասանելի լինել։
  }

  return DEFAULT_LANGUAGE;
}

/**
 * Պահպանում է դասընթացի լեզուն։
 * Չի փոխում գործող 198 հարցերի լեզուն։
 */
export function saveCourse33Language(lang: Lang): void {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(LANGUAGE_KEY, lang);
  } catch {
    // Պահպանման սխալը չի խափանում դասընթացը։
  }
}

/**
 * Կարդում է միայն 33 դասերի առանձին առաջընթացը։
 */
export function loadCourse33Progress(): Course33Progress {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const raw = localStorage.getItem(PROGRESS_KEY);

    if (!raw) return {};

    const parsed = JSON.parse(raw);

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    return parsed as Course33Progress;
  } catch {
    return {};
  }
}

/**
 * Պահպանում է միայն 33 դասերի առաջընթացը։
 * Չի օգտագործում գործող saveResult() ֆունկցիան։
 * HAYQ չի տրամադրում։
 */
export function saveCourse33Result(
  lessonId: string,
  correct: number,
  total: number
): {
  score: number;
  passed: boolean;
  result: Course33LessonResult;
} {
  if (total <= 0 || correct < 0 || correct > total) {
    throw new Error("Թեստի արդյունքների տվյալները սխալ են։");
  }

  const score = Math.round((correct / total) * 100);
  const passed = score >= COURSE33_PASS_PERCENT;

  const progress = loadCourse33Progress();
  const previous = progress[lessonId];

  const now = new Date().toISOString();

  const result: Course33LessonResult = {
    bestScore: Math.max(previous?.bestScore ?? 0, score),
    attempts: (previous?.attempts ?? 0) + 1,
    passed: Boolean(previous?.passed || passed),
    lastScore: score,
    completedAt:
      previous?.completedAt ?? (passed ? now : null),
    lastAttemptAt: now,
  };

  progress[lessonId] = result;

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      throw new Error("Չհաջողվեց պահպանել դասընթացի առաջընթացը։");
    }
  }

  return {
    score,
    passed,
    result,
  };
}

/**
 * Հաշվում է ավարտված դասերի քանակը։
 */
export function getCourse33CompletedCount(
  progress: Course33Progress
): number {
  return Object.values(progress).filter((item) => item.passed).length;
}

/**
 * Հաշվում է ընդհանուր առաջընթացը տոկոսով։
 */
export function getCourse33ProgressPercent(
  progress: Course33Progress,
  totalLessons = 33
): number {
  if (totalLessons <= 0) return 0;

  return Math.round(
    (getCourse33CompletedCount(progress) / totalLessons) * 100
  );
}

/**
 * Ստուգում է՝ արդյոք տվյալ դասը հաջողությամբ ավարտված է։
 */
export function isCourse33LessonCompleted(
  progress: Course33Progress,
  lessonId: string
): boolean {
  return progress[lessonId]?.passed === true;
}

/**
 * Վերադարձնում է դասի վերջին արդյունքը։
 */
export function getCourse33LessonResult(
  progress: Course33Progress,
  lessonId: string
): Course33LessonResult | null {
  return progress[lessonId] ?? null;
}
