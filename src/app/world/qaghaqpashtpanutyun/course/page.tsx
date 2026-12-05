
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Languages,
  PlayCircle,
  ShieldCheck,
  Trophy,
  AlertCircle,
} from "lucide-react";

import { PageShell } from "@/components/layout/PageShell";
import Nuri from "@/components/Nuri";

import {
  loadCourse33,
  loadCourse33Language,
  saveCourse33Language,
  loadCourse33Progress,
  getCourse33CompletedCount,
  getCourse33ProgressPercent,
  isCourse33LessonCompleted,
  getCourse33LessonResult,
  type Course33Data,
  type Course33Progress,
} from "@/lib/content/modules/civil-protection-course33";

import type { Lang } from "@/lib/content/modules/civil-protection";

const LANGUAGE_LABELS: Record<Lang, string> = {
  hy: "Հայերեն",
  en: "English",
  ru: "Русский",
};

const TEXT = {
  hy: {
    subtitle: "33 դաս՝ քաղաքացիական պաշտպանության գիտելիքների համար",
    welcome: "Ողջույն։ Պատրա՞ստ ես նոր գիտելիքներ ձեռք բերել։",
    course: "Ուսումնական դասընթաց",
    progress: "Քո առաջընթացը",
    completed: "Ավարտված դասեր",
    total: "Ընդհանուր դասեր",
    pass: "Անցողիկ շեմ՝ 80%",
    lesson: "Դաս",
    minutes: "րոպե",
    questions: "հարց",
    completedLabel: "Ավարտված է",
    start: "Սկսել դասը",
    continue: "Շարունակել",
    bestScore: "Լավագույն արդյունք",
    loading: "Բեռնվում է դասընթացը...",
    error: "Չհաջողվեց բեռնել դասընթացը։",
    retry: "Կրկին փորձել",
    source: "Ուսումնական աղբյուր",
    sourceNote: "Դասընթացի նյութերը ներկայացված են ուսումնական նպատակներով։",
    achievement: "Դասընթացի առաջընթաց",
    allLessons: "Բոլոր դասերը",
  },
  en: {
    subtitle: "33 lessons for learning civil protection",
    welcome: "Hello! Are you ready to learn something new?",
    course: "Learning course",
    progress: "Your progress",
    completed: "Completed lessons",
    total: "Total lessons",
    pass: "Passing score: 80%",
    lesson: "Lesson",
    minutes: "min",
    questions: "questions",
    completedLabel: "Completed",
    start: "Start lesson",
    continue: "Continue",
    bestScore: "Best score",
    loading: "Loading course...",
    error: "Could not load the course.",
    retry: "Try again",
    source: "Learning source",
    sourceNote: "The course materials are provided for educational purposes.",
    achievement: "Course progress",
    allLessons: "All lessons",
  },
  ru: {
    subtitle: "33 урока по гражданской защите",
    welcome: "Привет! Готов узнавать новое?",
    course: "Учебный курс",
    progress: "Ваш прогресс",
    completed: "Завершённые уроки",
    total: "Всего уроков",
    pass: "Проходной балл: 80%",
    lesson: "Урок",
    minutes: "мин",
    questions: "вопросов",
    completedLabel: "Завершено",
    start: "Начать урок",
    continue: "Продолжить",
    bestScore: "Лучший результат",
    loading: "Загрузка курса...",
    error: "Не удалось загрузить курс.",
    retry: "Повторить",
    source: "Учебный источник",
    sourceNote: "Материалы курса представлены в образовательных целях.",
    achievement: "Прогресс курса",
    allLessons: "Все уроки",
  },
};

export default function CivilProtectionCourse33Page() {
  const router = useRouter();

  const [course, setCourse] = useState<Course33Data | null>(null);
  const [progress, setProgress] = useState<Course33Progress>({});
  const [lang, setLang] = useState<Lang>("hy");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const t = TEXT[lang];

  async function loadPageData() {
    setLoading(true);
    setError("");

    try {
      const savedLanguage = loadCourse33Language();
      const savedProgress = loadCourse33Progress();
      const loadedCourse = await loadCourse33();

      setLang(savedLanguage);
      setProgress(savedProgress);
      setCourse(loadedCourse);
    } catch (err) {
      console.error("Course 33 loading error:", err);
      setError(TEXT.hy.error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPageData();
  }, []);

  const lessons = useMemo(() => {
    if (!course) return [];

    return [...course.lessons].sort((a, b) => a.order - b.order);
  }, [course]);

  const completedCount = getCourse33CompletedCount(progress);
  const progressPercent = getCourse33ProgressPercent(progress, 33);

  function changeLanguage(nextLang: Lang) {
    setLang(nextLang);
    saveCourse33Language(nextLang);
  }

  function openLesson(lessonId: string) {
    router.push(
      `/world/qaghaqpashtpanutyun/course/${lessonId}`
    );
  }

  if (loading) {
    return (
      <PageShell
        title="Քաղաքացիական պաշտպանություն"
        subtitle="Ուսումնական դասընթաց"
        backHref="/world/qaghaqpashtpanutyun"
      >
        <div className="flex min-h-[55vh] flex-col items-center justify-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-red-200 border-t-red-600" />
          <p className="text-sm font-medium text-muted-foreground">
            {t.loading}
          </p>
        </div>
      </PageShell>
    );
  }

  if (error || !course) {
    return (
      <PageShell
        title="Քաղաքացիական պաշտպանություն"
        subtitle="Ուսումնական դասընթաց"
        backHref="/world/qaghaqpashtpanutyun"
      >
        <div className="mx-auto flex max-w-lg flex-col items-center gap-4 rounded-3xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900 dark:bg-red-950/20">
          <AlertCircle className="h-12 w-12 text-red-600" />
          <p className="font-semibold text-red-700 dark:text-red-300">
            {t.error}
          </p>
          <button
            type="button"
            onClick={() => void loadPageData()}
            className="rounded-xl bg-red-600 px-6 py-3 font-semibold text-white transition hover:bg-red-700"
          >
            {t.retry}
          </button>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title={course.title[lang]}
      subtitle={t.subtitle}
      icon={<ShieldCheck className="h-6 w-6" />}
      backHref="/world/qaghaqpashtpanutyun"
    >
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 pb-6">

        {/* Language selector */}
        <div className="flex items-center justify-end gap-2">
          <Languages className="h-4 w-4 text-muted-foreground" />
          <div className="flex rounded-xl bg-muted p-1">
            {(["hy", "en", "ru"] as Lang[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => changeLanguage(item)}
                className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                  lang === item
                    ? "bg-white text-red-600 shadow-sm dark:bg-neutral-800"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {item.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Nurrik welcome */}
        <section className="relative overflow-hidden rounded-3xl border border-red-100 bg-gradient-to-br from-red-50 via-white to-orange-50 p-5 dark:border-red-950 dark:from-red-950/30 dark:via-card dark:to-orange-950/20">
          <div className="flex items-center gap-4">
            <div className="shrink-0">
              <Nuri
                mood="learning"
                size={76}
                animate
              />
            </div>

            <div className="min-w-0">
              <div className="mb-1 flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-red-600" />
                <h2 className="font-extrabold text-foreground">
                  {t.course}
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {lessons[0]?.nurrik?.intro?.[lang] || t.welcome}
              </p>
            </div>
          </div>
        </section>

        {/* Progress overview */}
        <section className="rounded-3xl border border-border bg-card p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-500" />
              <h2 className="font-extrabold">{t.progress}</h2>
            </div>
            <span className="text-2xl font-black tabular-nums text-red-600">
              {progressPercent}%
            </span>
          </div>

          <div className="mb-4 h-3 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-gradient-to-r from-red-600 to-orange-500 transition-all duration-700"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-muted/60 p-3">
              <div className="text-2xl font-black text-foreground">
                {completedCount}
                <span className="text-sm font-semibold text-muted-foreground">
                  /33
                </span>
              </div>
              <p className="text-xs text-muted-foreground">{t.completed}</p>
            </div>

            <div className="rounded-2xl bg-muted/60 p-3">
              <div className="text-2xl font-black text-foreground">33</div>
              <p className="text-xs text-muted-foreground">{t.total}</p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {t.pass}
          </div>
        </section>

        {/* Lesson list */}
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold">
              {t.allLessons}
            </h2>
            <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-700 dark:bg-red-950/40 dark:text-red-300">
              33 {t.lesson.toLowerCase()}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {lessons.map((lesson) => {
              const completed = isCourse33LessonCompleted(
                progress,
                lesson.id
              );

              const result = getCourse33LessonResult(
                progress,
                lesson.id
              );

              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => openLesson(lesson.id)}
                  className="group w-full rounded-2xl border border-border bg-card p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-red-300 hover:shadow-md dark:hover:border-red-800"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-black ${
                        completed
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                          : "bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-300"
                      }`}
                    >
                      {completed ? (
                        <CheckCircle2 className="h-6 w-6" />
                      ) : (
                        String(lesson.order).padStart(2, "0")
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-muted-foreground">
                          {t.lesson} {lesson.order}
                        </span>

                        {completed && (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                            {t.completedLabel}
                          </span>
                        )}
                      </div>

                      <h3 className="font-bold leading-snug text-foreground transition group-hover:text-red-600">
                        {lesson.title[lang]}
                      </h3>

                      <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                        {lesson.description?.[lang] || lesson.description?.hy || ""}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock3 className="h-3.5 w-3.5" />
                          {lesson.estimated_duration_minutes} {t.minutes}
                        </span>

                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="h-3.5 w-3.5" />
                          {lesson.quiz.question_count} {t.questions}
                        </span>

                        {result && (
                          <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                            {t.bestScore}: {result.bestScore}%
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-1 shrink-0 text-muted-foreground group-hover:text-red-600">
                      {completed ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        <PlayCircle className="h-5 w-5" />
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Source note */}
        <section className="rounded-2xl border border-border bg-muted/40 p-4">
          <div className="mb-2 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-muted-foreground" />
            <h3 className="text-sm font-bold">{t.source}</h3>
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground">
            {course.source_note?.[lang] || t.sourceNote}
          </p>
        </section>
      </div>
    </PageShell>
  );
}
