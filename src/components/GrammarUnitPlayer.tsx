"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  RotateCcw,
  X,
} from "lucide-react";
import { GlassCard } from "@/components/ui/glass-card";
import { loadMastery, updateMastery } from "@/lib/adaptive/mastery";
import { getWavClient, type WavClient } from "@/lib/audio/WavClient";
import type {
  GrammarExercise,
  GrammarMatchItem,
  GrammarOrderItem,
  GrammarPickItem,
  GrammarTextItem,
  GrammarUnit,
  LocalizedText,
  NativeLang,
} from "@/lib/content/grammar-types";

type Stage = "learn" | "practice" | "done";
type AnswerValue = string | number | number[];
type ItemResult = {
  correct: boolean;
  explanation: string;
  answer: string;
};
type ExerciseResult = Record<string, ItemResult>;
type PlayGrammarAudio = (text: string, id: string) => void;

const labels = {
  hy: {
    back: "Ետ դեպի քերականություն",
    learn: "Ուսուցում",
    practice: "Առաջադրանքներ",
    recallStage: "Ամրապնդում",
    continuePractice: "Անցնել առաջադրանքներին",
    continueStudy: "Սովորեցի · Ավարտել",
    continueRecall: "Անցնել ամրապնդմանը",
    finish: "Ավարտել դասը",
    reviewCard: "Գրեք ճիշտ անգլերեն տարբերակը",
    check: "Ստուգել",
    retry: "Կրկնել",
    nextExercise: "Հաջորդ առաջադրանքը",
    prevExercise: "Նախորդը",
    correct: "Ճիշտ է",
    incorrect: "Սխալ է",
    correctAnswer: "Ճիշտ պատասխանը",
    firstTry: "Առաջին փորձով ճիշտ",
    finishHint: "Ավարտելու համար լուծեք բոլոր հարցերը",
    task: "Առաջադրանք",
    answer: "Պատասխան",
    unknown: "Անհայտ տեսակի առաջադրանք",
    missing: "Լրացրեք պատասխանը",
    audioLoading: "Բեռնվում է...",
    audioPlaying: "Նվագարկվում է...",
    audioError: "Ձայնը չհաջողվեց նվագարկել",
    reviewAccuracy: "Ամրապնդման ճշգրտություն",
    summaryTitle: "Դասն ավարտված է",
    summarySubtitle:
      "Շարունակեք կանոնավոր կրկնությունը՝ գիտելիքն ամրապնդելու համար։",
    restart: "Նորից անցնել",
    nextReview: "Հաջորդ կրկնությունը",
    dueSoon: "Այսօր կամ վաղը",
    unit: "Միավոր",
    theoryCards: "Տեսական քարտեր",
    rules: "Կանոններ",
    examples: "Օրինակներ",
    commonErrors: "Տարածված սխալներ",
    spacedRepetition: "Պարբերական կրկնություն",
    playAudio: "Նվագարկել ձայնը",
  },

  en: {
    back: "Back to grammar",
    learn: "Learning",
    practice: "Exercises",
    recallStage: "Review",
    continuePractice: "Continue to exercises",
    continueStudy: "I've learned this · Finish",
    continueRecall: "Continue to review",
    finish: "Finish lesson",
    reviewCard: "Write the correct English version",
    check: "Check",
    retry: "Try again",
    nextExercise: "Next exercise",
    prevExercise: "Previous",
    correct: "Correct",
    incorrect: "Incorrect",
    correctAnswer: "Correct answer",
    firstTry: "Correct on first attempt",
    finishHint: "Complete all questions to finish",
    task: "task",
    answer: "Answer",
    unknown: "Unknown exercise type",
    missing: "Please enter your answer",
    audioLoading: "Loading...",
    audioPlaying: "Playing...",
    audioError: "Could not play audio",
    reviewAccuracy: "Review accuracy",
    summaryTitle: "Lesson completed",
    summarySubtitle:
      "Keep reviewing regularly to strengthen what you have learned.",
    restart: "Start again",
    nextReview: "Next review",
    dueSoon: "Today or tomorrow",
    unit: "Unit",
    theoryCards: "Theory cards",
    rules: "Rules",
    examples: "Examples",
    commonErrors: "Common mistakes",
    spacedRepetition: "Spaced repetition",
    playAudio: "Play audio",
  },

  ru: {
    back: "Назад к грамматике",
    learn: "Обучение",
    practice: "Задания",
    recallStage: "Закрепление",
    continuePractice: "Перейти к заданиям",
    continueStudy: "Изучено · Завершить",
    continueRecall: "Перейти к закреплению",
    finish: "Завершить урок",
    reviewCard: "Напишите правильный вариант на английском",
    check: "Проверить",
    retry: "Повторить",
    nextExercise: "Следующее задание",
    prevExercise: "Предыдущее",
    correct: "Правильно",
    incorrect: "Неправильно",
    correctAnswer: "Правильный ответ",
    firstTry: "С первой попытки",
    finishHint: "Выполните все задания для завершения",
    task: "задание",
    answer: "Ответ",
    unknown: "Неизвестный тип задания",
    missing: "Заполните ответ",
    audioLoading: "Загрузка...",
    audioPlaying: "Воспроизведение...",
    audioError: "Не удалось воспроизвести звук",
    reviewAccuracy: "Точность закрепления",
    summaryTitle: "Урок завершён",
    summarySubtitle:
      "Продолжайте регулярно повторять материал для закрепления знаний.",
    restart: "Пройти снова",
    nextReview: "Следующее повторение",
    dueSoon: "Сегодня или завтра",
    unit: "Раздел",
    theoryCards: "Теоретические карточки",
    rules: "Правила",
    examples: "Примеры",
    commonErrors: "Распространённые ошибки",
    spacedRepetition: "Интервальное повторение",
    playAudio: "Воспроизвести аудио",
  },
} satisfies Record<NativeLang, Record<string, string>>;

function cleanSpeechText(value: string): string {
  return value
    .replace(/\(.*?\)/g, "")
    .replace(/[/*_[\]]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function localized(
  field: LocalizedText | string | null | undefined,
  lang: NativeLang
): string {
  if (!field) return "";

  if (typeof field === "string") return field;

  return field[lang] || field.hy || field.ru || field.en || "";
}

function normalizeAnswer(value: string, exact = false): string {
  if (exact) return value.trim();

  return value
    .toLowerCase()
    .replace(/[.,/#!$%^&*;:{}=\-_`~()?'"’]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function RichText({
  value,
  className = "",
}: {
  value: string;
  className?: string;
}) {
  const parts = value.split(/(\*\*.*?\*\*)/g);

  return (
    <span className={className}>
      {parts.map((part, index) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong
              key={index}
              className="font-extrabold text-gray-900 dark:text-white"
            >
              {part.slice(2, -2)}
            </strong>
          );
        }

        return <span key={index}>{part}</span>;
      })}
    </span>
  );
}

function SpokenText({
  value,
  id,
  playAudio,
  nativeLang,
  className = "",
}: {
  value: string;
  id: string;
  playAudio: PlayGrammarAudio;
  nativeLang: NativeLang;
  className?: string;
}) {
  const copy = labels[nativeLang];
  const audioText = cleanSpeechText(value);

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <span className="font-bold">{value}</span>

      {audioText && (
        <button
          type="button"
          onClick={() => playAudio(audioText, id)}
          className="rounded-lg p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-200"
          title={copy.playAudio}
          aria-label={copy.playAudio}
        >
          <img
            src="/images/nuri/nuri_headphones_play.png"
            alt=""
            aria-hidden="true"
            className="h-9 w-9 object-contain"
          />
        </button>
      )}
    </div>
  );
}

function learningStage(
  exercise: GrammarExercise,
  lang: NativeLang
): string {
  const instruction = localized(exercise.instruction, lang);

  if (instruction) return instruction;

  const translations = {
    hy: {
      pick: "Ընտրություն",
      match: "Համապատասխանեցում",
      order: "Շարադասություն",
      text: "Լրացում",
    },
    en: {
      pick: "Multiple choice",
      match: "Matching",
      order: "Word order",
      text: "Fill in",
    },
    ru: {
      pick: "Выбор",
      match: "Сопоставление",
      order: "Порядок слов",
      text: "Заполнение",
    },
  };

  if (exercise.type === "pick") return translations[lang].pick;
  if (exercise.type === "match") return translations[lang].match;
  if (exercise.type === "order") return translations[lang].order;

  return translations[lang].text;
}

export function GrammarUnitPlayer({
  unit,
  nativeLang,
  mode = "full",
  onBack,
  onStudyComplete,
  onFinish,
}: {
  unit: GrammarUnit;
  nativeLang: NativeLang;
  mode?: "full" | "study" | "practice";
  onBack: () => void;
  onStudyComplete: () => void;
  onFinish: (score: number, total: number) => void;
}) {
  const copy = labels[nativeLang];
  const [wavClient, setWavClient] = useState<WavClient | null>(null);
  const speakingLockRef = useRef(false);

  // Use the same audio routing as the main Learn page:
  // Armenian -> WAV.am with Ani, then browser TTS fallback.
  // English/Russian -> language-matched female browser voice.
  useEffect(() => {
    try {
      const client = getWavClient();
      if (client) setWavClient(client);
    } catch (error) {
      console.warn("Grammar WAV client initialization failed", error);
    }
  }, []);

  const playWithFemaleVoice = useCallback((text: string, lang: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (typeof window === "undefined" || !window.speechSynthesis) {
        reject(new Error("Speech synthesis not supported"));
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = lang === "hy" ? 1.5 : lang === "en" ? 1.1 : 1.15;
      utterance.pitch = 1.3;
      utterance.volume = 1;

      const voices = window.speechSynthesis.getVoices();
      const femaleVoiceNames = [
        "Samantha", "Google UK English Female", "Karen", "Zira", "Alice",
        "Victoria", "Emma", "Susan", "Tessa", "Google русский", "Anna",
        "Elena", "Katya", "Marina", "Natalia", "Alena", "Ani",
        "Google Հայերեն", "Armine", "Lusine",
      ];

      let selected: SpeechSynthesisVoice | null = null;
      for (const name of femaleVoiceNames) {
        selected = voices.find(
          (voice) => voice.lang.toLowerCase().startsWith(lang.toLowerCase()) &&
            voice.name.toLowerCase() === name.toLowerCase()
        ) ?? null;
        if (selected) break;
      }
      if (!selected) {
        for (const name of femaleVoiceNames) {
          selected = voices.find(
            (voice) => voice.lang.toLowerCase().startsWith(lang.toLowerCase()) &&
              voice.name.toLowerCase().includes(name.toLowerCase())
          ) ?? null;
          if (selected) break;
        }
      }
      if (!selected) {
        selected = voices.find(
          (voice) => voice.lang.toLowerCase().startsWith(lang.toLowerCase()) &&
            ["female", "samantha", "zira", "karen", "anna"].some((name) =>
              voice.name.toLowerCase().includes(name)
            )
        ) ?? null;
      }

      if (selected) utterance.voice = selected;
      else utterance.pitch = 1.5;

      utterance.onend = () => resolve();
      utterance.onerror = (event) => reject(event);
      window.speechSynthesis.speak(utterance);
    });
  }, []);

  const playGrammarAudio = useCallback(
    async (text: string, id: string) => {
      const cleanText = cleanSpeechText(text);
      if (!cleanText) return;

      // Prevent overlapping playback from rapid repeated clicks.
      if (speakingLockRef.current) {
        if (typeof window !== "undefined") window.speechSynthesis?.cancel();
        speakingLockRef.current = false;
        return;
      }

      speakingLockRef.current = true;
      try {
        const targetLanguage = unit.targetLanguage;
        if (targetLanguage === "hy" && wavClient) {
          try {
            await wavClient.playPrompt(cleanText, `${nativeLang}-${targetLanguage}`, "Ani");
            return;
          } catch (error) {
            console.warn("Grammar WAV playback failed; using browser voice", error);
          }
        }

        await playWithFemaleVoice(cleanText, targetLanguage);
      } catch (error) {
        console.warn(`Grammar audio could not be played (${id})`, error);
      } finally {
        speakingLockRef.current = false;
      }
    },
    [nativeLang, playWithFemaleVoice, unit.targetLanguage, wavClient]
  );

  const [stage, setStage] = useState<Stage>(
    mode === "practice" ? "practice" : "learn"
  );

  const [currentExIndex, setCurrentExIndex] = useState(0);

  useEffect(() => {
    setStage(mode === "practice" ? "practice" : "learn");
    setCurrentExIndex(0);
  }, [unit.id, mode]);

  const [completed, setCompleted] = useState<Record<string, boolean>>({});

  const [firstScores, setFirstScores] = useState<
    Record<string, { correct: number; total: number }>
  >({});

  const [runId, setRunId] = useState(
    () => `${Date.now()}-${Math.random()}`
  );

  const [completionScore, setCompletionScore] = useState<{
    correct: number;
    total: number;
  } | null>(null);

  const [nextReviewDate, setNextReviewDate] = useState<number | null>(null);

  const title = localized(unit.title, nativeLang);

  const doneCount = Object.values(completed).filter(Boolean).length;

  const totalItems = unit.exercises.reduce(
    (sum, exercise) => sum + exercise.items.length,
    0
  );

  const firstTryScore = Object.values(firstScores).reduce(
    (sum, entry) => sum + entry.correct,
    0
  );

  const firstTryTotal = Object.values(firstScores).reduce(
    (sum, entry) => sum + entry.total,
    0
  );

  useEffect(() => {
    const mastery = loadMastery()[`grammar:${unit.id}`];

    if (mastery?.nextReviewDate) {
      setNextReviewDate(mastery.nextReviewDate);
    } else {
      setNextReviewDate(null);
    }
  }, [unit.id]);

  const finishWithScore = (score: number, total: number) => {
    const accuracy =
      total > 0 ? Math.round((score / total) * 100) : 100;

    const intervalDays = accuracy >= 80 ? 3 : 1;

    const nextDate =
      Date.now() + intervalDays * 24 * 60 * 60 * 1000;

    updateMastery(`grammar:${unit.id}`, accuracy / 100);

    setNextReviewDate(nextDate);
    setCompletionScore({ correct: score, total });
    setStage("done");

    onFinish(score, total);
  };

  const handleRestart = () => {
    setCompleted({});
    setFirstScores({});
    setCompletionScore(null);
    setNextReviewDate(null);
    setCurrentExIndex(0);
    setRunId(`${Date.now()}-${Math.random()}`);
    setStage(mode === "practice" ? "practice" : "learn");
  };

  if (stage === "done") {
    const score = completionScore || {
      correct: firstTryScore,
      total: firstTryTotal || totalItems,
    };

    const percent =
      score.total > 0
        ? Math.round((score.correct / score.total) * 100)
        : 100;

    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-12 text-center">
        <GlassCard className="rounded-3xl border border-gray-200 p-8 shadow-xl dark:border-gray-700 sm:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300">
            <CheckCircle2 size={36} />
          </div>

          <h1 className="mt-5 text-2xl font-black text-gray-900 dark:text-white sm:text-3xl">
            {copy.summaryTitle}
          </h1>

          <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
            {copy.summarySubtitle}
          </p>

          <div className="mt-8 grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-gray-100 bg-gray-50/80 p-4 dark:border-gray-800 dark:bg-gray-800/50">
              <p className="text-xs font-bold text-gray-500">
                {copy.firstTry}
              </p>

              <p className="mt-1 text-2xl font-black text-rose-600">
                {score.correct} / {score.total}
              </p>

              <p className="text-xs font-semibold text-gray-400">
                {percent}%
              </p>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-gray-50/80 p-4 dark:border-gray-800 dark:bg-gray-800/50">
              <p className="text-xs font-bold text-gray-500">
                {copy.nextReview}
              </p>

              <p className="mt-1 text-sm font-extrabold text-gray-800 dark:text-gray-100">
                {nextReviewDate
                  ? new Date(nextReviewDate).toLocaleDateString(
                      nativeLang === "hy"
                        ? "hy-AM"
                        : nativeLang === "ru"
                          ? "ru-RU"
                          : "en-US"
                    )
                  : copy.dueSoon}
              </p>

              <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {copy.spacedRepetition}
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-bold text-gray-700 shadow-sm transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
            >
              <RotateCcw size={16} />
              {copy.restart}
            </button>

            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-rose-600/20 transition hover:bg-rose-700"
            >
              {copy.back}
              <ChevronRight size={16} />
            </button>
          </div>
        </GlassCard>
      </div>
    );
  }

  const currentExercise = unit.exercises[currentExIndex];

  const isLastExercise =
    currentExIndex >= unit.exercises.length - 1;

  return (
    <div className="mx-auto w-full max-w-5xl pb-8">
      <div className="mb-5 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-gray-600 transition hover:bg-black/5 dark:text-gray-300 dark:hover:bg-white/10"
        >
          <ArrowLeft size={18} />
          {copy.back}
        </button>

        <span className="rounded-full bg-rose-100 px-3.5 py-1.5 text-xs font-bold text-rose-800 shadow-sm dark:bg-rose-950 dark:text-rose-200">
          {stage === "learn" ? copy.learn : copy.practice}
        </span>
      </div>

      {stage === "learn" ? (
        <LearningView
          unit={unit}
          title={title}
          nativeLang={nativeLang}
          playAudio={playGrammarAudio}
          onContinue={onStudyComplete}
        />
      ) : (
        <section className="space-y-6">
          <div className="rounded-3xl border border-gray-200 bg-white/80 p-5 shadow-sm dark:border-gray-700 dark:bg-gray-900/60 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  {copy.practice}
                </p>

                <h1 className="mt-1 text-2xl font-black text-gray-900 dark:text-white">
                  {title}
                </h1>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                <span className="rounded-2xl bg-rose-50 px-3.5 py-1.5 text-xs font-black text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                  {unit.exercises.length > 0
                    ? `${currentExIndex + 1} / ${unit.exercises.length}`
                    : "0 / 0"}
                </span>

                <span className="rounded-2xl bg-gray-100 px-3.5 py-1.5 text-xs font-bold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                  {doneCount} {copy.task}
                </span>
              </div>
            </div>

            <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-rose-500 via-rose-600 to-amber-500"
                initial={false}
                animate={{
                  width: `${
                    unit.exercises.length > 0
                      ? Math.min(
                          100,
                          ((currentExIndex +
                            (currentExercise &&
                            completed[currentExercise.id]
                              ? 1
                              : 0)) /
                            unit.exercises.length) *
                            100
                        )
                      : 0
                  }%`,
                }}
                transition={{
                  duration: 0.35,
                  ease: "easeOut",
                }}
              />
            </div>

            {unit.exercises.length > 1 && (
              <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
                {unit.exercises.map((exItem, idx) => {

                  const isDone = completed[exItem.id];
                  const isCurrent = idx === currentExIndex;

                  return (
                    <button
                      key={exItem.id}
                      type="button"
                      onClick={() => {
                        setCurrentExIndex(idx);

                        if (typeof window !== "undefined") {
                          window.scrollTo({
                            top: 0,
                            behavior: "smooth",
                          });
                        }
                      }}
                      className={`flex h-7 min-w-7 items-center justify-center rounded-xl px-2.5 text-xs font-black transition ${
                        isCurrent
                          ? "bg-rose-600 text-white shadow-sm ring-2 ring-rose-600/30"
                          : isDone
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-gray-100 text-gray-500 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400"
                      }`}
                      aria-label={`${copy.task} ${idx + 1}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <AnimatePresence mode="wait">
            {currentExercise ? (
              <motion.div
                key={`${currentExercise.id}-${runId}`}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.2 }}
              >
                <ExerciseCard
                  exercise={currentExercise}
                  unitId={unit.id}
                  runId={runId}
                  index={currentExIndex}
                  total={unit.exercises.length}
                  nativeLang={nativeLang}
                  playAudio={playGrammarAudio}
                  isLast={isLastExercise}
                  onChecked={(id, correct, total, isFirst) => {
                    setCompleted((prev) => ({
                      ...prev,
                      [id]: true,
                    }));

                    if (isFirst) {
                      setFirstScores((prev) => ({
                        ...prev,
                        [id]: { correct, total },
                      }));
                    }
                  }}
                  onReset={(id) => {
                    setCompleted((prev) => {
                      const next = { ...prev };
                      delete next[id];
                      return next;
                    });
                  }}
                  onNext={() => {
                    if (currentExIndex < unit.exercises.length - 1) {
                      setCurrentExIndex((prev) => prev + 1);

                      if (typeof window !== "undefined") {
                        window.scrollTo({
                          top: 0,
                          behavior: "smooth",
                        });
                      }
                    } else {
                      finishWithScore(
                        firstTryScore,
                        firstTryTotal || totalItems
                      );
                    }
                  }}
                  onPrev={
                    currentExIndex > 0
                      ? () => {
                          setCurrentExIndex((prev) => prev - 1);

                          if (typeof window !== "undefined") {
                            window.scrollTo({
                              top: 0,
                              behavior: "smooth",
                            });
                          }
                        }
                      : undefined
                  }
                />
              </motion.div>
            ) : (
              <div className="rounded-3xl border border-gray-200 bg-white/80 p-8 text-center dark:border-gray-700 dark:bg-gray-900/60">
                <p className="text-sm font-semibold text-gray-500 dark:text-gray-400">
                  {copy.missing}
                </p>

                <button
                  type="button"
                  onClick={() =>
                    finishWithScore(
                      firstTryScore,
                      firstTryTotal || totalItems
                    )
                  }
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-6 py-2.5 text-xs font-bold text-white"
                >
                  {copy.finish}
                </button>
              </div>
            )}
          </AnimatePresence>
        </section>
      )}
    </div>
  );
}

function LearningView({
  unit,
  title,
  nativeLang,
  playAudio,
  onContinue,
}: {
  unit: GrammarUnit;
  title: string;
  nativeLang: NativeLang;
  playAudio: PlayGrammarAudio;
  onContinue: () => void;
}) {
  const copy = labels[nativeLang];

  return (
    <section className="space-y-6">
      <div className="overflow-hidden rounded-3xl border border-rose-100 bg-gradient-to-br from-rose-50/70 via-white to-amber-50/40 p-6 shadow-sm dark:border-rose-950 dark:from-rose-950/20 dark:via-gray-900 dark:to-amber-950/10 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-rose-600 px-3.5 py-1 text-xs font-black tracking-wide text-white shadow-sm">
            <BookOpen size={13} />
            {copy.unit} {unit.unitNumber}
          </span>

          {/* Nuri learning mascot */}
          <img
            src="/images/nuri/nuri-learning.png"
            alt=""
            aria-hidden="true"
            className="h-16 w-16 shrink-0 object-contain sm:h-20 sm:w-20"
          />
        </div>

        <h1 className="mt-4 text-2xl font-black text-gray-900 dark:text-white sm:text-3xl">
          {title}
        </h1>

        {unit.explanation && (
          <div className="mt-4 rounded-2xl bg-white/70 p-4 backdrop-blur dark:bg-gray-900/60 sm:p-5">
            <RichText
              value={localized(unit.explanation, nativeLang)}
              className="text-base leading-8 text-gray-800 dark:text-gray-100"
            />
          </div>
        )}

        {unit.learningObjectives &&
          unit.learningObjectives.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {unit.learningObjectives.map((item, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 shadow-sm dark:bg-gray-800 dark:text-gray-200"
                >
                  <Check size={13} className="text-rose-600" />
                  {localized(item, nativeLang)}
                </span>
              ))}
            </div>
          )}
      </div>

      {unit.cards && unit.cards.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-sm font-black uppercase tracking-wider text-gray-400">
            {copy.theoryCards}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            {unit.cards.map((card, index) => (
              <motion.article
                key={card.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: Math.min(index * 0.035, 0.25),
                }}
                className="rounded-2xl border border-gray-200 bg-white/80 p-4 shadow-sm dark:border-gray-700 dark:bg-gray-900/60"
              >
                {card.title && (
                  <h3 className="font-bold text-gray-900 dark:text-white">
                    {localized(card.title, nativeLang)}
                  </h3>
                )}

                <RichText
                  value={localized(card.body, nativeLang)}
                  className="text-sm leading-7 text-gray-700 dark:text-gray-200"
                />

                {card.formula && (
                  <p className="mt-3 rounded-xl bg-gray-50 px-3 py-2 text-center font-mono text-sm font-bold text-rose-700 dark:bg-gray-800 dark:text-rose-200">
                    {card.formula}
                  </p>
                )}

                {(card.targetText || card.example) && (
                  <div className="mt-3 flex items-center justify-between rounded-xl bg-rose-50/60 px-3 py-2 text-xs font-bold text-rose-950 dark:bg-rose-950/40 dark:text-rose-200">
                    <SpokenText
                      value={card.targetText || card.example || ""}
                      id={`grammar-${unit.id}-${card.id}-card`}
                      playAudio={playAudio}
                      nativeLang={nativeLang}
                    />
                  </div>
                )}
              </motion.article>
            ))}
          </div>
        </div>
      )}

      {unit.rules && unit.rules.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-black uppercase tracking-wider text-gray-400">
            {copy.rules}
          </h2>

          <div className="space-y-3">
            {unit.rules.map((rule) => (
              <div
                key={rule.id}
                className="rounded-2xl border border-gray-200 bg-white/80 p-4 dark:border-gray-700 dark:bg-gray-900/60 sm:p-5"
              >
                {rule.formula && (
                  <p className="mb-2 font-mono text-xs font-bold text-rose-600 dark:text-rose-400">
                    {rule.formula}
                  </p>
                )}

                <RichText
                  value={localized(rule.statement, nativeLang)}
                  className="text-sm leading-relaxed text-gray-800 dark:text-gray-100"
                />

                {rule.targetText && (
                  <div className="mt-2 text-xs font-semibold text-gray-500">
                    <SpokenText
                      value={rule.targetText}
                      id={`grammar-${unit.id}-${rule.id}-rule`}
                      playAudio={playAudio}
                      nativeLang={nativeLang}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {unit.examples && unit.examples.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-black uppercase tracking-wider text-gray-400">
            {copy.examples}
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            {unit.examples.map((example) => (
              <div
                key={example.id}
                className="rounded-2xl border border-gray-200 bg-white/80 p-4 shadow-sm dark:border-gray-700 dark:bg-gray-900/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-gray-900 dark:text-white">
                    {example.targetText}
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      playAudio(
                        example.targetText,
                        `grammar-${unit.id}-${example.id}-example`
                      )
                    }
                    className="p-1 text-gray-400 hover:text-rose-600"
                    aria-label={copy.playAudio}
                    title={copy.playAudio}
                  >
                    <img
                      src="/images/nuri/nuri_headphones_play.png"
                      alt=""
                      aria-hidden="true"
                      className="h-9 w-9 object-contain"
                    />
                  </button>
                </div>

                {localized(example.translation, nativeLang) && (
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                    {localized(example.translation, nativeLang)}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {unit.commonErrors && unit.commonErrors.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-black uppercase tracking-wider text-rose-500">
            {copy.commonErrors}
          </h2>

          <div className="space-y-3">
            {unit.commonErrors.map((error) => (
              <div
                key={error.id}
                className="rounded-2xl border border-rose-100 bg-rose-50/50 p-4 dark:border-rose-900/40 dark:bg-rose-950/20"
              >
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span className="line-through font-semibold text-rose-600">
                    {error.wrong}
                  </span>

                  <ChevronRight size={14} className="text-gray-400" />

                  <span className="font-bold text-emerald-600">
                    {error.correct}
                  </span>
                </div>

                <p className="mt-1 text-xs leading-relaxed text-gray-600 dark:text-gray-300">
                  {localized(error.explanation, nativeLang)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-end pt-4">
        <button
          type="button"
          onClick={onContinue}
          className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-6 py-3.5 font-bold text-white shadow-md shadow-rose-600/20 transition hover:bg-rose-700"
        >
          {copy.continueStudy}
          <ChevronRight size={18} />
        </button>
      </div>
    </section>
  );
}

function ExerciseCard({
  exercise,
  unitId,
  runId,
  index,
  total,
  nativeLang,
  playAudio,
  isLast,
  onChecked,
  onReset,
  onNext,
  onPrev,
}: {
  exercise: GrammarExercise;
  unitId: string;
  runId: string;
  index: number;
  total: number;
  nativeLang: NativeLang;
  playAudio: PlayGrammarAudio;
  isLast: boolean;
  onChecked: (
    id: string,
    correct: number,
    total: number,
    isFirst: boolean
  ) => void;
  onReset: (id: string) => void;
  onNext?: () => void;
  onPrev?: () => void;
}) {
  const copy = labels[nativeLang];

  const [answers, setAnswers] = useState<
    Record<string, AnswerValue>
  >({});

  const [results, setResults] = useState<ExerciseResult | null>(null);
  const [firstCheckDone, setFirstCheckDone] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  const stage = learningStage(exercise, nativeLang);
  const checked = results !== null;

  useEffect(() => {
    setAnswers({});
    setResults(null);
    setFirstCheckDone(false);
    setStatusMessage("");
  }, [runId, exercise.id]);

  const allAnswered = useMemo(() => {
    if (exercise.type === "pick" || exercise.type === "match") {
      return exercise.items.every(
        (item) => answers[item.id] !== undefined
      );
    }

    if (exercise.type === "order") {
      return exercise.items.every((item) => {
        const value = answers[item.id];

        return (
          Array.isArray(value) &&
          value.length === (item as GrammarOrderItem).words.length
        );
      });
    }

    if (["gap", "write", "fix"].includes(exercise.type)) {
      return exercise.items.every((item) => {
        const value = answers[item.id];

        return (
          typeof value === "string" &&
          value.trim().length > 0
        );
      });
    }

    return false;
  }, [answers, exercise]);

  const handlePickSelect = (
    itemId: string,
    optionIndex: number
  ) => {
    if (checked) return;

    setAnswers((prev) => ({
      ...prev,
      [itemId]: optionIndex,
    }));

    setStatusMessage("");
  };

  const handleMatchSelect = (
    itemId: string,
    selectedKey: string
  ) => {
    if (checked) return;

    setAnswers((prev) => ({
      ...prev,
      [itemId]: selectedKey,
    }));

    setStatusMessage("");
  };

  const handleOrderChange = (
    itemId: string,
    wordIndices: number[]
  ) => {
    if (checked) return;

    setAnswers((prev) => ({
      ...prev,
      [itemId]: wordIndices,
    }));

    setStatusMessage("");
  };

  const handleTextChange = (
    itemId: string,
    value: string
  ) => {
    if (checked) return;

    setAnswers((prev) => ({
      ...prev,
      [itemId]: value,
    }));

    setStatusMessage("");
  };

  const handleCheck = () => {
    if (!allAnswered) {
      setStatusMessage(copy.missing);
      return;
    }

    const newResults: ExerciseResult = {};
    let correctCount = 0;

    exercise.items.forEach((item) => {
      let isCorrect = false;
      let exp = "";
      let answerStr = "";

      if (exercise.type === "pick") {
        const pickItem = item as GrammarPickItem;
        const selected = answers[item.id] as number;

        isCorrect = selected === pickItem.correctIndex;

        answerStr =
          pickItem.options[pickItem.correctIndex] || "";

        const optionFeedback =
          pickItem.feedback?.options?.[selected];

        const chosenFeedback =
          optionFeedback && optionFeedback !== null
            ? optionFeedback
            : pickItem.feedback?.correct;

        exp = localized(chosenFeedback, nativeLang);
      } else if (exercise.type === "match") {
        const matchItem = item as GrammarMatchItem;
        const selected = (answers[item.id] as string) || "";

        isCorrect =
          normalizeAnswer(selected) ===
          normalizeAnswer(matchItem.answer);

        answerStr = matchItem.answer;

        exp = localized(
          matchItem.feedback?.correct,
          nativeLang
        );
      } else if (exercise.type === "order") {
        const orderItem = item as GrammarOrderItem;

        const selected =
          (answers[item.id] as number[]) || [];

        const selectedSentence = selected
          .map((wordIndex) => orderItem.words[wordIndex])
          .join(" ");

        isCorrect = orderItem.accepted.some(
          (accepted) =>
            normalizeAnswer(accepted, exercise.exact) ===
            normalizeAnswer(
              selectedSentence,
              exercise.exact
            )
        );

        answerStr = orderItem.accepted[0] || "";

        exp = localized(
          orderItem.feedback?.correct,
          nativeLang
        );
      } else if (
        ["gap", "write", "fix"].includes(exercise.type)
      ) {
        const textItem = item as GrammarTextItem;

        const entered =
          (answers[item.id] as string) || "";

        const exact =
          textItem.exact ?? exercise.exact ?? false;

        isCorrect = textItem.accepted.some((accepted) =>
          exact
            ? accepted.trim() === entered.trim()
            : normalizeAnswer(accepted) ===
              normalizeAnswer(entered)
        );

        answerStr = textItem.accepted[0] || "";

        const targetedFeedback =
          textItem.feedback?.targeted;


        const targetedEntry = targetedFeedback
          ? Object.entries(targetedFeedback).find(
              ([key]) =>
                normalizeAnswer(key) ===
                normalizeAnswer(entered)
            )
          : undefined;

        const chosenFeedback =
          targetedEntry?.[1] ||
          textItem.feedback?.correct;

        exp = localized(chosenFeedback, nativeLang);
      }

      if (isCorrect) correctCount++;

      newResults[item.id] = {
        correct: isCorrect,
        explanation: exp,
        answer: answerStr,
      };
    });

    setResults(newResults);

    const isFirst = !firstCheckDone;

    setFirstCheckDone(true);

    onChecked(
      exercise.id,
      correctCount,
      exercise.items.length,
      isFirst
    );
  };

  const handleReset = () => {
    setResults(null);
    setStatusMessage("");
    onReset(exercise.id);
  };

  const currentScore = results
    ? Object.values(results).filter((result) => result.correct)
        .length
    : 0;

  return (
    <article className="rounded-3xl border border-gray-200 bg-white/90 p-5 shadow-sm transition dark:border-gray-700 dark:bg-gray-900/70 sm:p-7">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4 dark:border-gray-800">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-rose-100 text-xs font-black text-rose-700 dark:bg-rose-950 dark:text-rose-300">
            {index + 1}
          </span>

          <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
            {stage}
          </span>

          {/* Nuri thinking mascot */}
          <img
            src="/images/nuri/nuri-thinking.png"
            alt=""
            aria-hidden="true"
            className="h-14 w-14 shrink-0 object-contain sm:h-16 sm:w-16"
          />
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-gray-400">
            {exercise.items.length} {copy.task}
          </span>

          {checked && (
            <span
              className={`rounded-full px-3 py-0.5 text-xs font-black ${
                currentScore === exercise.items.length
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                  : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200"
              }`}
            >
              {currentScore} / {exercise.items.length}
            </span>
          )}
        </div>
      </div>

      {exercise.instruction && (
        <p className="mb-5 text-sm font-semibold text-gray-600 dark:text-gray-300">
          {localized(exercise.instruction, nativeLang)}
        </p>
      )}

      <div className="space-y-4">
        {exercise.items.map((item) => {
          const itemResult = results?.[item.id];

          return (
            <div
              key={item.id}
              className={`rounded-2xl border p-4 transition ${
                itemResult
                  ? itemResult.correct
                    ? "border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/20"
                    : "border-rose-200 bg-rose-50/40 dark:border-rose-900/50 dark:bg-rose-950/20"
                  : "border-gray-200 bg-white/70 dark:border-gray-700 dark:bg-gray-800/40"
              }`}
            >
              {exercise.type === "pick" && (
                <PickItemCard
                  item={item as GrammarPickItem}
                  selected={answers[item.id] as number}
                  result={itemResult}
                  disabled={checked}
                  nativeLang={nativeLang}
                  onSelect={(idx) =>
                    handlePickSelect(item.id, idx)
                  }
                />
              )}

              {exercise.type === "match" && (
                <MatchItemCard
                  item={item as GrammarMatchItem}
                  options={exercise.items.map(
                    (i) => (i as GrammarMatchItem).answer
                  )}
                  selected={answers[item.id] as string}
                  result={itemResult}
                  disabled={checked}
                  nativeLang={nativeLang}
                  onSelect={(rightVal) =>
                    handleMatchSelect(item.id, rightVal)
                  }
                />
              )}

              {exercise.type === "order" && (
                <OrderItemCard
                  item={item as GrammarOrderItem}
                  selected={
                    (answers[item.id] as number[]) || []
                  }
                  result={itemResult}
                  disabled={checked}
                  nativeLang={nativeLang}
                  onChange={(indices) =>
                    handleOrderChange(item.id, indices)
                  }
                />
              )}

              {["gap", "write", "fix"].includes(
                exercise.type
              ) && (
                <TextItemCard
                  item={item as GrammarTextItem}
                  value={(answers[item.id] as string) || ""}
                  result={itemResult}
                  disabled={checked}
                  nativeLang={nativeLang}
                  onChange={(val) =>
                    handleTextChange(item.id, val)
                  }
                />
              )}

              {itemResult && (
                <div className="mt-3 border-t border-gray-100 pt-3 text-xs leading-relaxed dark:border-gray-800">
                  <div className="flex items-center gap-1.5 font-bold">
                    {itemResult.correct ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <Check size={14} />
                        {copy.correct}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                        <X size={14} />
                        {copy.incorrect}
                      </span>
                    )}
                  </div>

                  {!itemResult.correct &&
                    itemResult.answer && (
                      <p className="mt-1 font-semibold text-gray-700 dark:text-gray-300">
                        {copy.correctAnswer}:{" "}
                        <span className="text-emerald-600 dark:text-emerald-400">
                          {itemResult.answer}
                        </span>
                      </p>
                    )}

                  {itemResult.explanation && (
                    <p className="mt-1 text-gray-500 dark:text-gray-400">
                      {itemResult.explanation}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {statusMessage && (
        <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          {statusMessage}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-5 dark:border-gray-800">
        <div>
          {onPrev ? (
            <button
              type="button"
              onClick={onPrev}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-bold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              <ArrowLeft size={14} />
              {copy.prevExercise}
            </button>
          ) : (
            <div />
          )}
        </div>

        <div className="flex items-center gap-2">
          {checked ? (
            <>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-bold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                <RotateCcw size={14} />
                {copy.retry}
              </button>

              {onNext && (
                <button
                  type="button"
                  onClick={onNext}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-black text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 active:scale-95"
                >
                  {isLast ? (
                    <>
                      {copy.finish}
                      <CheckCircle2 size={16} />
                    </>
                  ) : (
                    <>
                      {copy.nextExercise}
                      <ChevronRight size={16} />
                    </>
                  )}
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={handleCheck}
              disabled={!allAnswered}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-6 py-2.5 text-xs font-black text-white shadow-md shadow-rose-600/20 transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40 active:scale-95"
            >
              <Check size={16} />
              {copy.check}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function PickItemCard({
  item,
  selected,
  result,
  disabled,
  nativeLang,
  onSelect,
}: {
  item: GrammarPickItem;
  selected?: number;
  result?: ItemResult;
  disabled: boolean;
  nativeLang: NativeLang;
  onSelect: (index: number) => void;
}) {
  return (
    <div>
      <div className="mb-3 flex items-start justify-between gap-3">
        <p className="text-sm font-bold text-gray-900 dark:text-white">
          {localized(item.prompt, nativeLang)}
        </p>

      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {item.options.map((opt, idx) => {
          const isSelected = selected === idx;
          const isCorrect = idx === item.correctIndex;

          let btnStyle =
            "border-gray-200 hover:border-gray-300 dark:border-gray-700";

          if (result) {
            if (isCorrect) {
              btnStyle =
                "border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-100 font-bold";
            } else if (isSelected && !result.correct) {
              btnStyle =
                "border-rose-400 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-100 line-through";
            }
          } else if (isSelected) {
            btnStyle =
              "border-rose-600 bg-rose-50 text-rose-950 dark:border-rose-500 dark:bg-rose-950/50 dark:text-rose-100 font-bold shadow-sm";
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(idx)}
              className={`flex items-center justify-between rounded-xl border p-3 text-left text-sm transition ${btnStyle}`}
            >
              <span>{opt}</span>

              {isSelected && (
                <div className="h-2 w-2 rounded-full bg-rose-600" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function MatchItemCard({
  item,
  selected,
  options,
  result,
  disabled,
  nativeLang,
  onSelect,
}: {
  item: GrammarMatchItem;
  selected?: string;
  options: string[];
  result?: ItemResult;
  disabled: boolean;
  nativeLang: NativeLang;
  onSelect: (val: string) => void;
}) {
  const uniqueOptions = useMemo(
    () => Array.from(new Set(options)),
    [options]
  );

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2">
        <span className="text-sm font-bold text-gray-900 dark:text-white">
          {localized(item.prompt, nativeLang)}
        </span>

      </div>

      <select
        disabled={disabled}
        value={selected || ""}
        onChange={(e) => onSelect(e.target.value)}
        className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-800 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 sm:w-60"
      >
        <option value="" disabled>
          {labels[nativeLang].answer}
        </option>

        {uniqueOptions.map((opt, idx) => (
          <option key={idx} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </div>
  );
}

function OrderItemCard({
  item,
  selected,
  result,
  disabled,
  nativeLang,
  onChange,
}: {
  item: GrammarOrderItem;
  selected: number[];
  result?: ItemResult;
  disabled: boolean;
  nativeLang: NativeLang;
  onChange: (indices: number[]) => void;
}) {
  const remaining = useMemo(() => {
    return item.words
      .map((word, idx) => ({ word, idx }))
      .filter((word) => !selected.includes(word.idx));
  }, [item.words, selected]);

  const addWord = (idx: number) => {
    if (disabled) return;

    onChange([...selected, idx]);
  };

  const removeWord = (idxToRemove: number) => {
    if (disabled) return;

    onChange(
      selected.filter((idx) => idx !== idxToRemove)
    );
  };

  return (
    <div>
      <div className="mb-3 min-h-[46px] rounded-xl border border-dashed border-gray-300 bg-gray-50/70 p-2 dark:border-gray-700 dark:bg-gray-800/40">
        <div className="flex flex-wrap gap-1.5">
          {selected.map((idx) => (
            <button
              key={idx}
              type="button"
              disabled={disabled}
              onClick={() => removeWord(idx)}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700"
            >
              {item.words[idx]}
              <X size={12} />
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {remaining.map(({ word, idx }) => (
          <button
            key={idx}
            type="button"
            disabled={disabled}
            onClick={() => addWord(idx)}
            className="rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-bold text-gray-800 shadow-sm transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
          >
            {word}
          </button>
        ))}
      </div>
    </div>
  );
}

function TextItemCard({
  item,
  value,
  result,
  disabled,
  nativeLang,
  onChange,
}: {
  item: GrammarTextItem;
  value: string;
  result?: ItemResult;
  disabled: boolean;
  nativeLang: NativeLang;
  onChange: (val: string) => void;
}) {
  return (
    <div>
      <div className="mb-2 flex items-start justify-between gap-3">
        <p className="text-sm font-bold text-gray-900 dark:text-white">
          {localized(item.prompt, nativeLang)}
        </p>
      </div>

      <input
        type="text"
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={labels[nativeLang].answer}
        className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm font-semibold text-gray-900 shadow-sm transition focus:border-rose-600 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
      />
    </div>
  );
}
