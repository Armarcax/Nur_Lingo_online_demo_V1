// src/app/world/qaghaqpashtpanutyun/course/page.tsx
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  Clock3,
  GraduationCap,
  PlayCircle,
  ShieldCheck,
  Trophy,
  AlertCircle,
  Volume2,
  VolumeX,
} from "lucide-react";

import { PageShell } from "@/components/layout/PageShell";
import Nuri from "@/components/Nuri";

import {
  loadCourse33,
  loadCourse33Progress,
  getCourse33CompletedCount,
  getCourse33ProgressPercent,
  isCourse33LessonCompleted,
  getCourse33LessonResult,
  type Course33Data,
  type Course33Progress,
} from "@/lib/content/modules/civil-protection-course33";

import type { Lang } from "@/lib/content/modules/civil-protection";

import { useI18n } from "@/hooks/useI18n";
import { useAudioManager } from "@/lib/hooks/useAudioManager";
import { getWavClient, type WavClient } from "@/lib/audio/WavClient";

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
    listen: "Լսել",
    stopAudio: "Դադարեցնել ձայնը",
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
    listen: "Listen",
    stopAudio: "Stop audio",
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
    bestScore: "Лучший результат",
    loading: "Загрузка курса...",
    error: "Не удалось загрузить курс.",
    retry: "Повторить",
    source: "Учебный источник",
    sourceNote: "Материалы курса представлены в образовательных целях.",
    listen: "Слушать",
    stopAudio: "Остановить звук",
    allLessons: "Все уроки",
    start: "Начать урок",
  },
};

function isLang(value: unknown): value is Lang {
  return value === "hy" || value === "en" || value === "ru";
}

function sanitizeForTTS(text: string): string {
  if (!text) return text;

  return text
    .replace(/[«»""'']/g, "")
    .replace(/՛/g, "")
    .replace(/՝/g, ",")
    .replace(/։/g, ".")
    .replace(/[.,;:!?։»«]+\s*$/g, "")
    .replace(/[։»«]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// ─── NURRI MASCOT (floating, top-right) ─────────────────────
function NurriFirstAid() {
  return (
    <div className="pointer-events-none fixed right-2 top-32 z-30 sm:right-6">
      <img
        src="/images/nuri/nuri_first_aid.png"
        alt=""
        aria-hidden="true"
        className="h-16 w-16 object-contain animate-float sm:h-20 sm:w-20"
      />
    </div>
  );
}

export default function CivilProtectionCourse33Page() {
  const router = useRouter();
  const { locale } = useI18n();

  const [course, setCourse] = useState<Course33Data | null>(null);
  const [progress, setProgress] = useState<Course33Progress>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [wavClient, setWavClient] = useState<WavClient | null>(null);
  const [isWAVAvailable, setIsWAVAvailable] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const speakingLockRef = useRef(false);

  const { stop, isPlaying } = useAudioManager();

  const lang: Lang = isLang(locale) ? locale : "hy";
  const t = TEXT[lang];

  // --------------------------------------------------
  // Load course and progress
  // --------------------------------------------------

  const loadPageData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const savedProgress = loadCourse33Progress();
      const loadedCourse = await loadCourse33();

      setProgress(savedProgress);
      setCourse(loadedCourse);
    } catch (err) {
      console.error("Course 33 loading error:", err);
      setError("course-load-error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPageData();
  }, [loadPageData]);

  // --------------------------------------------------
  // Initialize WAV audio client
  // --------------------------------------------------

  useEffect(() => {
    try {
      const client = getWavClient();

      if (client) {
        setWavClient(client);
        setIsWAVAvailable(true);
      }
    } catch (err) {
      console.warn("WAV initialization error:", err);
      setIsWAVAvailable(false);
    }
  }, []);

  // --------------------------------------------------
  // Female voice selection (browser Speech Synthesis)
  // --------------------------------------------------

  const playAudioWithFemaleVoice = useCallback(
    (text: string, language: Lang): Promise<void> =>
      new Promise((resolve, reject) => {
        if (
          typeof window === "undefined" ||
          !window.speechSynthesis
        ) {
          reject(new Error("Speech synthesis not supported"));
          return;
        }

        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);

        utterance.lang =
          language === "en"
            ? "en-US"
            : language === "hy"
              ? "hy-AM"
              : "ru-RU";

        utterance.rate = language === "hy" ? 1.2 : 1.0;
        utterance.pitch = 1.2;
        utterance.volume = 1.0;

        const voices = window.speechSynthesis.getVoices();

        const femaleVoiceNames = [
          "Samantha",
          "Google UK English Female",
          "Karen",
          "Zira",
          "Alice",
          "Victoria",
          "Emma",
          "Susan",
          "Tessa",
          "Google русский",
          "Anna",
          "Elena",
          "Katya",
          "Marina",
          "Natalia",
          "Alena",
          "Ani",
          "Google Հայերեն",
          "Armine",
          "Lusine",
        ];

        let selected: SpeechSynthesisVoice | null = null;

        for (const name of femaleVoiceNames) {
          const found = voices.find(
            (v) =>
              v.lang.startsWith(language) &&
              v.name.toLowerCase() === name.toLowerCase()
          );
          if (found) {
            selected = found;
            break;
          }
        }

        if (!selected) {
          for (const name of femaleVoiceNames) {
            const found = voices.find(
              (v) =>
                v.lang.startsWith(language) &&
                v.name.toLowerCase().includes(name.toLowerCase())
            );
            if (found) {
              selected = found;
              break;
            }
          }
        }

        if (!selected) {
          selected =
            voices.find(
              (v) =>
                v.lang.startsWith(language) &&
                (v.name.toLowerCase().includes("female") ||
                  v.name.toLowerCase().includes("samantha") ||
                  v.name.toLowerCase().includes("zira") ||
                  v.name.toLowerCase().includes("karen") ||
                  v.name.toLowerCase().includes("anna"))
            ) ?? null;
        }

        if (selected) {
          utterance.voice = selected;
        } else {
          utterance.pitch = 1.5;
        }

        utterance.onend = () => resolve();

        utterance.onerror = (event) => {
          reject(event);
        };

        window.speechSynthesis.speak(utterance);
      }),
    []
  );

  // --------------------------------------------------
  // Main audio handler
  // Armenian: WAV / Ani (female)
  // English and Russian: Browser female voice TTS
  // --------------------------------------------------

  const handleSpeak = useCallback(
    async (rawText: string) => {
      if (!rawText || speakingLockRef.current) return;

      const cleanText = sanitizeForTTS(rawText);

      if (!cleanText) return;

      speakingLockRef.current = true;
      setIsSpeaking(true);

      try {
        // Armenian audio uses the WAV service.
        if (lang === "hy" && wavClient && isWAVAvailable) {
          try {
            await wavClient.playPrompt(
              cleanText,
              "hy-en",
              "Ani"
            );

            return;
          } catch (wavError) {
            console.warn(
              "WAV playback failed. Using browser voice:",
              wavError
            );
          }
        }

        // English and Russian use browser female speech synthesis.
        await playAudioWithFemaleVoice(cleanText, lang);
      } catch (err) {
        console.warn("Audio playback error:", err);
      } finally {
        speakingLockRef.current = false;
        setIsSpeaking(false);
      }
    },
    [
      lang,
      wavClient,
      isWAVAvailable,
      playAudioWithFemaleVoice,
    ]
  );

  // --------------------------------------------------
  // Stop audio
  // --------------------------------------------------

  const handleStopAudio = useCallback(() => {
    speakingLockRef.current = false;
    setIsSpeaking(false);

    try {
      stop();

      if (
        typeof window !== "undefined" &&
        window.speechSynthesis
      ) {
        window.speechSynthesis.cancel();
      }
    } catch (err) {
      console.warn("Audio stop error:", err);
    }
  }, [stop]);

  useEffect(() => {
    return () => {
      try {
        stop();

        if (
          typeof window !== "undefined" &&
          window.speechSynthesis
        ) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // Ignore cleanup errors.
      }
    };
  }, [stop]);

  const audioIsPlaying = isPlaying || isSpeaking;

  // --------------------------------------------------
  // Course lessons
  // --------------------------------------------------

  const lessons = useMemo(() => {
    if (!course) return [];

    return [...course.lessons].sort(
      (a, b) => a.order - b.order
    );
  }, [course]);

  const completedCount = getCourse33CompletedCount(progress);
  const progressPercent = getCourse33ProgressPercent(
    progress,
    33
  );

  function openLesson(lessonId: string) {
    handleStopAudio();

    router.push(
      `/world/qaghaqpashtpanutyun/course/${lessonId}`
    );
  }

  // --------------------------------------------------
  // Loading screen
  // --------------------------------------------------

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

  // --------------------------------------------------
  // Error screen
  // --------------------------------------------------

  if (error || !course) {
    const errorText =
      error === "course-load-error"
        ? TEXT[lang].error
        : t.error;

    return (
      <PageShell
        title="Քաղաքացիական պաշտպանություն"
        subtitle="Ուսումնական դասընթաց"
        backHref="/world/qaghaqpashtpanutyun"
      >
        <div className="mx-auto flex max-w-lg flex-col items-center gap-4 rounded-3xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900 dark:bg-red-950/20">
          <AlertCircle className="h-12 w-12 text-red-600" />

          <p className="font-semibold text-red-700 dark:text-red-300">
            {errorText}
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

  const welcomeText =
    lessons[0]?.nurrik?.intro?.[lang] || t.welcome;

  // --------------------------------------------------
  // Main page
  // --------------------------------------------------

  return (
    <PageShell
      title={course.title[lang]}
      subtitle={t.subtitle}
      icon={<ShieldCheck className="h-6 w-6" />}
      backHref="/world/qaghaqpashtpanutyun"
    >
      {/* First aid mascot - Nurrik */}
      <NurriFirstAid />

      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 pb-6">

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

            <div className="min-w-0 flex-1">
              <div className="mb-1 flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-red-600" />

                <h2 className="font-extrabold text-foreground">
                  {t.course}
                </h2>
              </div>

              <p className="text-sm leading-relaxed text-muted-foreground">
                {welcomeText}
              </p>

              <button
                type="button"
                onClick={() =>
                  audioIsPlaying
                    ? handleStopAudio()
                    : void handleSpeak(welcomeText)
                }
                className="mt-3 inline-flex items-center gap-2 rounded-xl bg-white/80 px-3 py-2 text-xs font-bold text-red-700 shadow-sm transition hover:bg-white dark:bg-neutral-900/70 dark:text-red-300 dark:hover:bg-neutral-900"
                aria-label={
                  audioIsPlaying ? t.stopAudio : t.listen
                }
              >
                {audioIsPlaying ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}

                {audioIsPlaying ? t.stopAudio : t.listen}
              </button>
            </div>
          </div>
        </section>

        {/* Progress overview */}
        <section className="rounded-3xl border border-border bg-card p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-500" />

              <h2 className="font-extrabold">
                {t.progress}
              </h2>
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

              <p className="text-xs text-muted-foreground">
                {t.completed}
              </p>
            </div>

            <div className="rounded-2xl bg-muted/60 p-3">
              <div className="text-2xl font-black text-foreground">
                33
              </div>

              <p className="text-xs text-muted-foreground">
                {t.total}
              </p>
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

              const lessonTitle =
                lesson.title?.[lang] || "";

              const lessonDescription =
                lesson.description?.[lang] || "";

              const lessonAudioText = [
                `${t.lesson} ${lesson.order}.`,
                lessonTitle,
                lessonDescription,
              ]
                .filter(Boolean)
                .join(". ");

              return (
                <div
                  key={lesson.id}
                  className="group flex w-full items-stretch gap-2 rounded-2xl border border-border bg-card p-3 shadow-sm transition hover:border-red-300 hover:shadow-md dark:hover:border-red-800"
                >
                  <button
                    type="button"
                    onClick={() => openLesson(lesson.id)}
                    aria-label={`${t.start}: ${lessonTitle}`}
                    className="min-w-0 flex-1 rounded-xl p-1 text-left"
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
                          {lessonTitle}
                        </h3>

                        {lessonDescription && (
                          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                            {lessonDescription}
                          </p>
                        )}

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

                  {/* Lesson audio button */}
                  <button
                    type="button"
                    onClick={() =>
                      audioIsPlaying
                        ? handleStopAudio()
                        : void handleSpeak(lessonAudioText)
                    }
                    aria-label={
                      audioIsPlaying ? t.stopAudio : t.listen
                    }
                    title={
                      audioIsPlaying ? t.stopAudio : t.listen
                    }
                    className="my-1 flex h-10 w-10 shrink-0 items-center justify-center self-start rounded-xl bg-red-50 text-red-600 transition hover:bg-red-100 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70"
                  >
                    {audioIsPlaying ? (
                      <VolumeX className="h-5 w-5" />
                    ) : (
                      <Volume2 className="h-5 w-5" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Source note */}
        <section className="rounded-2xl border border-border bg-muted/40 p-4">
          <div className="mb-2 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-muted-foreground" />

            <h3 className="text-sm font-bold">
              {t.source}
            </h3>
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground">
            {course.source_note?.[lang] || t.sourceNote}
          </p>
        </section>
      </div>
    </PageShell>
  );
}