"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  Clock3,
  GraduationCap,
  Lightbulb,
  ListChecks,
  ShieldCheck,
  Trophy,
  Volume2,
  XCircle,
} from "lucide-react";

import { PageShell } from "@/components/layout/PageShell";
import Nuri from "@/components/Nuri";

import {
  COURSE33_PASS_PERCENT,
  loadCourse33,
  loadCourse33Progress,
  getCourse33LessonResult,
  saveCourse33Result,
  type Course33Lesson,
  type Course33Progress,
  type Course33Question,
} from "@/lib/content/modules/civil-protection-course33";

import { getWavClient } from "@/lib/audio/WavClient";
import type { Lang } from "@/lib/content/modules/civil-protection";
import { useI18n } from "@/hooks/useI18n";

const TEXT = {
  hy: {
    loading: "Բեռնվում է դասը...",
    error: "Չհաջողվեց բեռնել դասը։",
    notFound: "Դասը չի գտնվել։",
    retry: "Կրկին փորձել",
    back: "Վերադառնալ դասերի ցանկ",
    lesson: "Դաս",
    minutes: "րոպե",
    objectives: "Ուսումնական նպատակներ",
    material: "Ուսումնական նյութ",
    keyPoints: "Հիմնական մտքեր",
    nurrikMessage: "Նուրիկի ուղերձը",
    quiz: "Գիտելիքների ստուգում",
    quizDescription: "Ընտրիր յուրաքանչյուր հարցի մեկ ճիշտ պատասխան։",
    question: "Հարց",
    submit: "Ստուգել պատասխանները",
    answered: "Պատասխանված հարցեր",
    correct: "Ճիշտ պատասխաններ",
    incorrect: "Սխալ պատասխաններ",
    score: "Արդյունք",
    passed: "Շնորհավորում եմ։ Դասը հաջողությամբ ավարտված է։",
    failed: "Այս անգամ անցողիկ շեմը չհաղթահարվեց։ Կարող ես կրկին ուսումնասիրել նյութը և փորձել։",
    passThreshold: "Անցողիկ շեմ",
    retryQuiz: "Կրկին անցնել թեստը",
    completed: "Դասն ավարտված է",
    explanation: "Բացատրություն",
    correctAnswer: "Ճիշտ պատասխան",
    yourAnswer: "Քո պատասխանը",
    source: "Աղբյուր և գրականություն",
    book: "Գիրք",
    authors: "Հեղինակներ",
    institution: "Հաստատություն",
    year: "Տարեթիվ",
    chapter: "Բաժին",
    pages: "Էջեր",
    noQuestions: "Այս դասի համար թեստային հարցեր չկան։",
    saveError: "Արդյունքը պահպանել չհաջողվեց։ Փորձիր կրկին։",
    definitions: "Սահմանումներ և հասկացություններ",
    safetyRules: "Անվտանգության կանոններ",
    conclusion: "Դասի ամփոփում",
    previousBest: "Նախորդ լավագույն արդյունք",
    attempts: "Փորձեր",
    chooseAnswer: "Նախ ընտրիր բոլոր հարցերի պատասխանները։",
    listen: "Լսել",
  },
  en: {
    loading: "Loading lesson...",
    error: "Could not load the lesson.",
    notFound: "Lesson not found.",
    retry: "Try again",
    back: "Back to lessons",
    lesson: "Lesson",
    minutes: "min",
    objectives: "Learning objectives",
    material: "Learning material",
    keyPoints: "Key points",
    nurrikMessage: "Nurrik's message",
    quiz: "Knowledge check",
    quizDescription: "Choose one correct answer for each question.",
    question: "Question",
    submit: "Check answers",
    answered: "Answered questions",
    correct: "Correct answers",
    incorrect: "Incorrect answers",
    score: "Score",
    passed: "Congratulations! You have successfully completed the lesson.",
    failed: "You did not reach the passing score this time. Review the material and try again.",
    passThreshold: "Passing score",
    retryQuiz: "Retake the quiz",
    completed: "Lesson completed",
    explanation: "Explanation",
    correctAnswer: "Correct answer",
    yourAnswer: "Your answer",
    source: "Sources and references",
    book: "Book",
    authors: "Authors",
    institution: "Institution",
    year: "Year",
    chapter: "Chapter",
    pages: "Pages",
    noQuestions: "There are no quiz questions for this lesson.",
    saveError: "Could not save the result. Please try again.",
    definitions: "Definitions and concepts",
    safetyRules: "Safety rules",
    conclusion: "Lesson summary",
    previousBest: "Previous best score",
    attempts: "Attempts",
    chooseAnswer: "Please answer all questions first.",
    listen: "Listen",
  },
  ru: {
    loading: "Загрузка урока...",
    error: "Не удалось загрузить урок.",
    notFound: "Урок не найден.",
    retry: "Повторить",
    back: "Вернуться к списку уроков",
    lesson: "Урок",
    minutes: "мин",
    objectives: "Учебные цели",
    material: "Учебный материал",
    keyPoints: "Основные положения",
    nurrikMessage: "Послание Нурика",
    quiz: "Проверка знаний",
    quizDescription: "Выберите один правильный ответ на каждый вопрос.",
    question: "Вопрос",
    submit: "Проверить ответы",
    answered: "Отвечено вопросов",
    correct: "Правильные ответы",
    incorrect: "Неправильные ответы",
    score: "Результат",
    passed: "Поздравляю! Урок успешно завершён.",
    failed: "В этот раз проходной балл не достигнут. Повторите материал и попробуйте ещё раз.",
    passThreshold: "Проходной балл",
    retryQuiz: "Пройти тест ещё раз",
    completed: "Урок завершён",
    explanation: "Объяснение",
    correctAnswer: "Правильный ответ",
    yourAnswer: "Ваш ответ",
    source: "Источники и литература",
    book: "Книга",
    authors: "Авторы",
    institution: "Учреждение",
    year: "Год",
    chapter: "Раздел",
    pages: "Страницы",
    noQuestions: "Для этого урока нет тестовых вопросов.",
    saveError: "Не удалось сохранить результат. Попробуйте ещё раз.",
    definitions: "Определения и понятия",
    safetyRules: "Правила безопасности",
    conclusion: "Итоги урока",
    previousBest: "Предыдущий лучший результат",
    attempts: "Попытки",
    chooseAnswer: "Сначала ответьте на все вопросы.",
    listen: "Слушать",
  },
};

type AttemptSummary = {
  score: number;
  correct: number;
  total: number;
  passed: boolean;
};

function isLang(value: unknown): value is Lang {
  return value === "hy" || value === "en" || value === "ru";
}

function getText(
  value: Record<Lang, string> | undefined,
  lang: Lang
): string {
  return value?.[lang] || "";
}

function getLines(
  value: Record<Lang, string[]> | undefined,
  lang: Lang
): string[] {
  const lines = value?.[lang];

  return Array.isArray(lines)
    ? lines.filter((line) => Boolean(line?.trim()))
    : [];
}

// ─── NURRI MASCOT (floating, top-right) ─────────────────────
function NurriListening() {
  return (
    <div className="pointer-events-none fixed right-2 top-32 z-30 sm:right-6">
      <img
        src="/images/nuri/nuri-listening.png"
        alt=""
        aria-hidden="true"
        className="h-16 w-16 object-contain animate-float sm:h-20 sm:w-20"
      />
    </div>
  );
}

// ─── FEMALE VOICE AUDIO ──────────────────────────────────────
function playAudioWithFemaleVoice(
  text: string,
  lang: Lang
): Promise<void> {
  return new Promise((resolve, reject) => {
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
      lang === "en"
        ? "en-US"
        : lang === "ru"
          ? "ru-RU"
          : "hy-AM";

    utterance.rate = lang === "hy" ? 1.2 : 1.0;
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
          v.lang.startsWith(lang) &&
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
            v.lang.startsWith(lang) &&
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
            v.lang.startsWith(lang) &&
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
  });
}

/**
 * Ձայնային կոճակ։
 * Հայերեն՝ WAV / Ani (female)։
 * Անգլերեն և ռուսերեն՝ Browser Speech Synthesis՝ կանացի ձայնով։
 */
function SpeakButton({
  text,
  lang,
}: {
  text: string;
  lang: Lang;
}) {
  async function handleSpeak() {
    const cleanText = text?.trim();

    if (!cleanText) return;

    if (
      typeof window !== "undefined" &&
      "speechSynthesis" in window
    ) {
      window.speechSynthesis.cancel();
    }

    if (lang === "hy") {
      try {
        const client = getWavClient();

        if (client) {
          await client.playPrompt(cleanText, "hy-en", "Ani");
          return;
        }
      } catch (error) {
        console.error("WAV playback error:", error);
      }
    }

    try {
      await playAudioWithFemaleVoice(cleanText, lang);
    } catch (error) {
      console.warn("TTS playback error:", error);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleSpeak()}
      disabled={!text?.trim()}
      aria-label={TEXT[lang].listen}
      title={TEXT[lang].listen}
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
    >
      <Volume2 className="h-4 w-4" />
    </button>
  );
}

export default function CivilProtectionCourse33LessonPage() {
  const params = useParams<{ lessonId: string }>();
  const router = useRouter();
  const { locale } = useI18n();

  const lessonId = params?.lessonId;
  const lang: Lang = isLang(locale) ? locale : "hy";

  const [lesson, setLesson] = useState<Course33Lesson | null>(null);
  const [progress, setProgress] = useState<Course33Progress>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, string>
  >({});
  const [submitted, setSubmitted] = useState(false);
  const [attemptSummary, setAttemptSummary] =
    useState<AttemptSummary | null>(null);
  const [quizError, setQuizError] = useState("");
  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >({});

  const t = TEXT[lang];

  async function loadLesson() {
    setLoading(true);
    setError("");

    try {
      const course = await loadCourse33();

      const foundLesson = course.lessons.find(
        (item) => item.id === lessonId
      );

      if (!foundLesson) {
        setError("not-found");
        return;
      }

      const savedProgress = loadCourse33Progress();

      setLesson(foundLesson);
      setProgress(savedProgress);
    } catch (err) {
      console.error("Course 33 lesson loading error:", err);
      setError("course-load-error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (lessonId) {
      void loadLesson();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId]);

  const questions = useMemo(
    () => lesson?.quiz?.questions ?? [],
    [lesson]
  );

  const previousResult = lesson
    ? getCourse33LessonResult(progress, lesson.id)
    : null;

  const answeredCount = questions.filter(
    (question) => Boolean(selectedAnswers[question.id])
  ).length;

  function selectAnswer(questionId: string, optionId: string) {
    if (submitted) return;

    setSelectedAnswers((current) => ({
      ...current,
      [questionId]: optionId,
    }));
  }

  function submitQuiz() {
    setQuizError("");

    if (!lesson || questions.length === 0) return;

    if (answeredCount !== questions.length) {
      setQuizError(t.chooseAnswer);
      return;
    }

    const correct = questions.filter(
      (question) =>
        selectedAnswers[question.id] === question.correct_answer
    ).length;

    try {
      const saved = saveCourse33Result(
        lesson.id,
        correct,
        questions.length
      );

      setAttemptSummary({
        score: saved.score,
        correct,
        total: questions.length,
        passed: saved.passed,
      });

      setProgress(loadCourse33Progress());
      setSubmitted(true);
    } catch (err) {
      console.error("Course 33 result saving error:", err);
      setQuizError(t.saveError);
    }
  }

  function retryQuiz() {
    setSelectedAnswers({});
    setSubmitted(false);
    setAttemptSummary(null);
    setQuizError("");

    window.scrollTo({
      top:
        document.getElementById("course33-quiz")?.offsetTop ?? 0,
      behavior: "smooth",
    });
  }

  function toggleSection(sectionId: string) {
    setExpandedSections((current) => ({
      ...current,
      [sectionId]: !current[sectionId],
    }));
  }

  function renderQuestion(
    question: Course33Question,
    index: number
  ) {
    const selected = selectedAnswers[question.id];

    const correctOption = question.options.find(
      (option) => option.id === question.correct_answer
    );

    const selectedOption = question.options.find(
      (option) => option.id === selected
    );

    const questionText = getText(question.question, lang);
    const explanationText = getText(question.explanation, lang);
    const correctOptionText = correctOption
      ? getText(correctOption.text, lang)
      : "";

    return (
      <div
        key={question.id}
        className="rounded-2xl border border-border bg-card p-4 sm:p-5"
      >
        <div className="mb-3 flex items-start gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-red-50 text-sm font-black text-red-700 dark:bg-red-950/40 dark:text-red-300">
            {index + 1}
          </span>

          <h3 className="flex-1 pt-1 font-bold leading-relaxed">
            {questionText}
          </h3>

          <SpeakButton text={questionText} lang={lang} />
        </div>

        <div className="flex flex-col gap-2 pl-0 sm:pl-11">
          {question.options.map((option) => {
            const isSelected = selected === option.id;
            const isCorrect = option.id === question.correct_answer;
            const isWrongSelection =
              submitted && isSelected && !isCorrect;

            const optionText = getText(option.text, lang);

            let optionStyle =
              "border-border bg-background hover:border-red-300 hover:bg-red-50/50 dark:hover:bg-red-950/20";

            if (!submitted && isSelected) {
              optionStyle =
                "border-red-500 bg-red-50 dark:border-red-400 dark:bg-red-950/30";
            }

            if (submitted && isCorrect) {
              optionStyle =
                "border-emerald-500 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/30";
            }

            if (isWrongSelection) {
              optionStyle =
                "border-red-500 bg-red-50 dark:border-red-700 dark:bg-red-950/30";
            }

            return (
              <div
                key={option.id}
                className="flex items-center gap-2"
              >
                <button
                  type="button"
                  disabled={submitted}
                  onClick={() =>
                    selectAnswer(question.id, option.id)
                  }
                  className={`flex min-w-0 flex-1 items-center gap-3 rounded-xl border p-3 text-left text-sm transition ${optionStyle} ${
                    submitted
                      ? "cursor-default"
                      : "cursor-pointer"
                  }`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-current/20 text-xs font-black">
                    {option.id.toUpperCase()}
                  </span>

                  <span className="flex-1 leading-relaxed">
                    {optionText}
                  </span>

                  {submitted && isCorrect && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  )}

                  {isWrongSelection && (
                    <XCircle className="h-5 w-5 shrink-0 text-red-600" />
                  )}
                </button>

                <SpeakButton
                  text={optionText}
                  lang={lang}
                />
              </div>
            );
          })}
        </div>

        {submitted && (
          <div className="mt-4 rounded-xl bg-muted/60 p-3 text-sm">
            {correctOption && (
              <div className="mb-2 flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-bold">
                    {t.correctAnswer}: {correctOptionText}
                  </p>
                </div>

                <SpeakButton
                  text={correctOptionText}
                  lang={lang}
                />
              </div>
            )}

            {selectedOption && (
              <p className="mb-2 text-muted-foreground">
                {t.yourAnswer}: {getText(selectedOption.text, lang)}
              </p>
            )}

            {explanationText && (
              <div className="mt-2 border-t border-border pt-2">
                <div className="mb-1 flex items-center gap-2">
                  <p className="flex-1 font-bold text-foreground">
                    {t.explanation}
                  </p>

                  <SpeakButton
                    text={explanationText}
                    lang={lang}
                  />
                </div>

                <p className="leading-relaxed text-muted-foreground">
                  {explanationText}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (loading) {
    return (
      <PageShell
        title="Քաղաքացիական պաշտպանություն"
        subtitle={TEXT.hy.loading}
        backHref="/world/qaghaqpashtpanutyun/course"
      >
        <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-red-200 border-t-red-600" />
          <p className="text-sm text-muted-foreground">
            {TEXT.hy.loading}
          </p>
        </div>
      </PageShell>
    );
  }

  if (error || !lesson) {
    const errorText =
      error === "course-load-error"
        ? t.error
        : error === "not-found"
          ? t.notFound
          : error || t.notFound;

    return (
      <PageShell
        title="Քաղաքացիական պաշտպանություն"
        subtitle="Ուսումնական դասընթաց"
        backHref="/world/qaghaqpashtpanutyun/course"
      >
        <div className="mx-auto flex max-w-lg flex-col items-center gap-4 rounded-3xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900 dark:bg-red-950/20">
          <AlertCircle className="h-12 w-12 text-red-600" />

          <p className="font-semibold text-red-700 dark:text-red-300">
            {errorText}
          </p>

          <button
            type="button"
            onClick={() => void loadLesson()}
            className="rounded-xl bg-red-600 px-6 py-3 font-semibold text-white"
          >
            {t.retry}
          </button>

          <button
            type="button"
            onClick={() =>
              router.push("/world/qaghaqpashtpanutyun/course")
            }
            className="text-sm font-semibold text-muted-foreground underline"
          >
            {t.back}
          </button>
        </div>
      </PageShell>
    );
  }

  const isCompleted = previousResult?.passed === true;

  const source = lesson.source;

  const sourceFields = [
    [t.book, source.book],
    [t.authors, source.authors],
    [t.institution, source.institution],
    [t.year, source.year],
    [t.chapter, source.chapter],
    [t.pages, source.pages],
  ].filter(
    ([, value]) =>
      value !== null && value !== undefined && value !== ""
  );

  const objectivesSpeechText =
    lesson.learning_objectives
      ?.map((objective) => getText(objective.text, lang))
      .filter(Boolean)
      .join(". ") ?? "";

  const keyPointsSpeechText =
    lesson.key_points
      ?.map((point) => getText(point.text, lang))
      .filter(Boolean)
      .join(". ") ?? "";

  const lessonHeadingSpeechText = [
    getText(lesson.title, lang),
    getText(lesson.description, lang),
  ]
    .filter(Boolean)
    .join(". ");

  return (
    <PageShell
      title={`${t.lesson} ${lesson.order}`}
      subtitle={lesson.title[lang]}
      icon={<ShieldCheck className="h-5 w-5" />}
      backHref="/world/qaghaqpashtpanutyun/course"
      maxWidth="5xl"
    >
      {/* Listening mascot - Nurrik */}
      <NurriListening />

      <div className="mx-auto flex w-full flex-col gap-6 pb-6">

        {/* Lesson heading */}
        <section className="overflow-hidden rounded-3xl border border-red-100 bg-gradient-to-br from-red-50 via-white to-orange-50 p-5 dark:border-red-950 dark:from-red-950/30 dark:via-card dark:to-orange-950/20">
          <div className="flex items-start gap-4">
            <div className="shrink-0">
              <Nuri mood="learning" size={76} animate />
            </div>

            <div className="min-w-0 flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700 dark:bg-red-950/50 dark:text-red-300">
                  {t.lesson} {lesson.order}
                </span>

                {isCompleted && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {t.completed}
                  </span>
                )}
              </div>

              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <h2 className="text-xl font-black leading-snug sm:text-2xl">
                    {lesson.title[lang]}
                  </h2>

                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {lesson.description[lang]}
                  </p>
                </div>

                <SpeakButton
                  text={lessonHeadingSpeechText}
                  lang={lang}
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Clock3 className="h-4 w-4" />
                  {lesson.estimated_duration_minutes} {t.minutes}
                </span>

                <span className="inline-flex items-center gap-1">
                  <ListChecks className="h-4 w-4" />
                  {lesson.quiz.question_count}{" "}
                  {lang === "hy"
                    ? "հարց"
                    : lang === "en"
                      ? "questions"
                      : "вопросов"}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Learning objectives */}
        {lesson.learning_objectives?.length > 0 && (
          <section className="rounded-2xl border border-border bg-card p-5">
            <div className="mb-4 flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-red-600" />
              <h2 className="flex-1 font-extrabold">
                {t.objectives}
              </h2>

              <SpeakButton
                text={objectivesSpeechText}
                lang={lang}
              />
            </div>

            <ul className="flex flex-col gap-3">
              {lesson.learning_objectives.map((objective) => (
                <li
                  key={objective.id}
                  className="flex items-start gap-3"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />

                  <span className="text-sm leading-relaxed">
                    {getText(objective.text, lang)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Nurrik key message */}
        {getText(lesson.nurrik?.key_message, lang).trim() && (
          <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 dark:border-amber-900 dark:bg-amber-950/20">
            <div className="mb-3 flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-amber-600" />

              <h2 className="flex-1 font-extrabold">
                {t.nurrikMessage}
              </h2>

              <SpeakButton
                text={getText(lesson.nurrik.key_message, lang)}
                lang={lang}
              />
            </div>

            <p className="text-sm leading-relaxed">
              {getText(lesson.nurrik.key_message, lang)}
            </p>
          </section>
        )}

        {/* Lesson sections */}
        <section className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-red-600" />
            <h2 className="text-lg font-extrabold">
              {t.material}
            </h2>
          </div>

          {lesson.sections.map((section, index) => {
            const isExpanded =
              expandedSections[section.id] !== false;

            const lines = getLines(section.content, lang);
            const isDefinitions = section.type === "definitions";
            const isSafetyRules = section.type === "safety_rules";
            const sectionTitle = getText(section.title, lang);

            const sectionSpeechParts = [
              sectionTitle,
              ...lines,
              ...(section.items ?? []).flatMap((item) => [
                getText(item.term, lang),
                getText(item.text, lang),
              ]),
              ...(section.groups ?? []).flatMap((group) => [
                getText(group.label, lang),
                ...getLines(group.content, lang),
                ...(group.items ?? []).flatMap((item) => [
                  getText(item.term, lang),
                  getText(item.text, lang),
                ]),
              ]),
              getText(section.note, lang),
            ];

            const sectionSpeechText = sectionSpeechParts
              .filter((part) => Boolean(part?.trim()))
              .join(". ");

            return (
              <article
                key={section.id}
                className="overflow-hidden rounded-2xl border border-border bg-card"
              >
                <div className="flex items-center gap-2 p-4">
                  <button
                    type="button"
                    onClick={() => toggleSection(section.id)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left transition"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-red-50 text-sm font-black text-red-700 dark:bg-red-950/40 dark:text-red-300">
                      {index + 1}
                    </span>

                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold leading-snug">
                        {sectionTitle}
                      </h3>

                      {isDefinitions && (
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {t.definitions}
                        </span>
                      )}

                      {isSafetyRules && (
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {t.safetyRules}
                        </span>
                      )}
                    </div>

                    {isExpanded ? (
                      <ChevronUp className="h-5 w-5 shrink-0 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground" />
                    )}
                  </button>

                  <SpeakButton
                    text={sectionSpeechText}
                    lang={lang}
                  />
                </div>

                {isExpanded && (
                  <div className="flex flex-col gap-4 border-t border-border p-4">
                    {lines.map((line, lineIndex) => (
                      <p
                        key={`${section.id}-line-${lineIndex}`}
                        className="whitespace-pre-line text-sm leading-7 text-foreground/90"
                      >
                        {line}
                      </p>
                    ))}

                    {/* Individual section learning cards */}
                    {section.items?.map((item) => {
                      const itemTerm = getText(item.term, lang);
                      const itemText = getText(item.text, lang);

                      const itemSpeechText = [
                        itemTerm,
                        itemText,
                      ]
                        .filter(Boolean)
                        .join(". ");

                      return (
                        <div
                          key={item.id}
                          className="flex items-start gap-3 rounded-xl bg-muted/50 p-4"
                        >
                          <div className="min-w-0 flex-1">
                            {itemTerm.trim() && (
                              <h4 className="mb-2 font-bold text-red-700 dark:text-red-300">
                                {itemTerm}
                              </h4>
                            )}

                            <p className="whitespace-pre-line text-sm leading-7">
                              {itemText}
                            </p>
                          </div>

                          <SpeakButton
                            text={itemSpeechText}
                            lang={lang}
                          />
                        </div>
                      );
                    })}

                    {/* Groups and their individual learning cards */}
                    {section.groups?.map((group) => (
                      <div
                        key={group.id}
                        className="rounded-xl border border-border p-4"
                      >
                        {getText(group.label, lang) && (
                          <h4 className="mb-3 font-bold">
                            {getText(group.label, lang)}
                          </h4>
                        )}

                        {getLines(group.content, lang).map(
                          (line, lineIndex) => (
                            <p
                              key={`${group.id}-line-${lineIndex}`}
                              className="mb-2 whitespace-pre-line text-sm leading-7"
                            >
                              {line}
                            </p>
                          )
                        )}

                        {group.items?.map((item) => {
                          const itemTerm = getText(item.term, lang);
                          const itemText = getText(item.text, lang);

                          const itemSpeechText = [
                            itemTerm,
                            itemText,
                          ]
                            .filter(Boolean)
                            .join(". ");

                          return (
                            <div
                              key={item.id}
                              className="mb-3 flex items-start gap-3 rounded-lg bg-muted/40 p-3 last:mb-0"
                            >
                              <div className="min-w-0 flex-1">
                                {itemTerm.trim() && (
                                  <p className="mb-1 font-semibold">
                                    {itemTerm}
                                  </p>
                                )}

                                <p className="whitespace-pre-line text-sm leading-7 text-muted-foreground">
                                  {itemText}
                                </p>
                              </div>

                              <SpeakButton
                                text={itemSpeechText}
                                lang={lang}
                              />
                            </div>
                          );
                        })}
                      </div>
                    ))}

                    {getText(section.note, lang).trim() && (
                      <div className="rounded-xl border-l-4 border-amber-400 bg-amber-50 p-3 dark:bg-amber-950/20">
                        <p className="text-sm leading-relaxed">
                          {getText(section.note, lang)}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </section>

        {/* Key points */}
        {lesson.key_points?.length > 0 && (
          <section className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 dark:border-emerald-900 dark:bg-emerald-950/20">
            <div className="mb-4 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />

              <h2 className="flex-1 font-extrabold">
                {t.keyPoints}
              </h2>

              <SpeakButton
                text={keyPointsSpeechText}
                lang={lang}
              />
            </div>

            <ul className="flex flex-col gap-3">
              {lesson.key_points.map((point) => (
                <li
                  key={point.id}
                  className="flex items-start gap-3"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />

                  <span className="text-sm leading-relaxed">
                    {getText(point.text, lang)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Nurrik conclusion */}
        {getText(lesson.nurrik?.conclusion, lang).trim() && (
          <section className="rounded-2xl border border-red-100 bg-red-50/60 p-5 dark:border-red-950 dark:bg-red-950/20">
            <div className="mb-2 flex items-center gap-2">
              <h2 className="flex-1 font-extrabold">
                {t.conclusion}
              </h2>

              <SpeakButton
                text={getText(lesson.nurrik.conclusion, lang)}
                lang={lang}
              />
            </div>

            <p className="text-sm leading-relaxed">
              {getText(lesson.nurrik.conclusion, lang)}
            </p>
          </section>
        )}

        {/* Quiz */}
        <section
          id="course33-quiz"
          className="flex flex-col gap-4 scroll-mt-24"
        >
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="mb-2 flex items-center gap-2">
              <CircleHelp className="h-6 w-6 text-red-600" />

              <h2 className="text-lg font-extrabold">
                {t.quiz}
              </h2>
            </div>

            <p className="text-sm text-muted-foreground">
              {t.quizDescription}
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-semibold">
                {t.answered}: {answeredCount}/{questions.length}
              </span>

              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                {t.passThreshold}: {COURSE33_PASS_PERCENT}%
              </span>
            </div>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-red-600 transition-all"
                style={{
                  width: `${
                    questions.length
                      ? (answeredCount / questions.length) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>

          {questions.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
              {t.noQuestions}
            </div>
          ) : (
            <>
              {questions.map((question, index) =>
                renderQuestion(question, index)
              )}

              {quizError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                  {quizError}
                </div>
              )}

              {!submitted ? (
                <button
                  type="button"
                  onClick={submitQuiz}
                  disabled={answeredCount !== questions.length}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-red-700 px-5 py-4 font-bold text-white shadow-md transition hover:from-red-700 hover:to-red-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CheckCircle2 className="h-5 w-5" />
                  {t.submit}
                </button>
              ) : (
                <>
                  {attemptSummary && (
                    <div
                      className={`rounded-3xl border p-5 ${
                        attemptSummary.passed
                          ? "border-emerald-300 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30"
                          : "border-amber-300 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30"
                      }`}
                    >
                      <div className="mb-4 flex items-center gap-3">
                        {attemptSummary.passed ? (
                          <Trophy className="h-9 w-9 text-emerald-600" />
                        ) : (
                          <AlertCircle className="h-9 w-9 text-amber-600" />
                        )}

                        <div>
                          <h3 className="font-extrabold">
                            {attemptSummary.passed
                              ? t.passed
                              : t.failed}
                          </h3>

                          <p className="mt-1 text-sm text-muted-foreground">
                            {t.score}: {attemptSummary.score}%
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl bg-white/70 p-3 dark:bg-black/10">
                          <p className="text-2xl font-black text-emerald-700 dark:text-emerald-300">
                            {attemptSummary.correct}
                          </p>

                          <p className="text-xs text-muted-foreground">
                            {t.correct}
                          </p>
                        </div>

                        <div className="rounded-xl bg-white/70 p-3 dark:bg-black/10">
                          <p className="text-2xl font-black text-red-700 dark:text-red-300">
                            {attemptSummary.total -
                              attemptSummary.correct}
                          </p>

                          <p className="text-xs text-muted-foreground">
                            {t.incorrect}
                          </p>
                        </div>
                      </div>

                      {previousResult && (
                        <div className="mt-3 text-sm text-muted-foreground">
                          {t.previousBest}: {previousResult.bestScore}% ·{" "}
                          {t.attempts}: {previousResult.attempts}
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={retryQuiz}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 py-3 font-bold transition hover:bg-muted"
                  >
                    {t.retryQuiz}
                  </button>
                </>
              )}
            </>
          )}
        </section>

        {/* Source */}
        {sourceFields.length > 0 && (
          <section className="rounded-2xl border border-border bg-muted/40 p-5">
            <h2 className="mb-3 flex items-center gap-2 font-extrabold">
              <BookOpen className="h-5 w-5 text-muted-foreground" />
              {t.source}
            </h2>

            <dl className="flex flex-col gap-2">
              {sourceFields.map(([label, value]) => (
                <div
                  key={String(label)}
                  className="grid grid-cols-[100px_1fr] gap-2 text-sm"
                >
                  <dt className="font-semibold text-muted-foreground">
                    {label}
                  </dt>

                  <dd className="leading-relaxed">
                    {String(value)}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <button
          type="button"
          onClick={() =>
            router.push("/world/qaghaqpashtpanutyun/course")
          }
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 py-3 font-bold transition hover:bg-muted"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.back}
        </button>
      </div>
    </PageShell>
  );
}