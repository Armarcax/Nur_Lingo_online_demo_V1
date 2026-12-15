"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  XCircle,
  ChevronRight,
  RotateCcw,
  BookOpen,
} from "lucide-react";

import type {
  GrammarUnit,
  GrammarExercise,
  GrammarPickItem,
  GrammarTextItem,
  GrammarOrderItem,
  GrammarMatchItem,
  LanguageCode,
  LocalizedText,
} from "@/lib/content/grammar-types";

type AnswerValue = string | number;

interface GrammarPracticePageProps {
  unit: GrammarUnit;
  nativeLang?: LanguageCode;
}

const UI_COPY: Record<LanguageCode, {
  progress: string;
  check: string;
  next: string;
  finish: string;
  restart: string;
  unknown: string;
  completed: string;
  answerPlaceholder: string;
  orderInstruction: string;
  orderPlaceholder: string;
  correct: string;
  incorrect: string;
  correctAnswer: string;
  noExercises: string;
}> = {
  hy: {
    progress: "Առաջընթաց",
    check: "Ստուգել",
    next: "Հաջորդ առաջադրանքը",
    finish: "Ավարտել",
    restart: "Վերսկսել",
    unknown: "Անհայտ առաջադրանքի տեսակ։",
    completed: "🎉 Ապրե՛ս։ Ավարտեցիր այս դասի բոլոր առաջադրանքները։",
    answerPlaceholder: "Պատասխանդ...",
    orderInstruction: "Սեղմիր բառերը՝ նախադասությունը կազմելու համար։",
    orderPlaceholder: "Կազմված նախադասությունը...",
    correct: "Ճիշտ է։",
    incorrect: "Սխալ է։",
    correctAnswer: "Ճիշտ պատասխանը՝",
    noExercises: "Այս դասում դեռ առաջադրանքներ չկան։",
  },
  en: {
    progress: "Progress",
    check: "Check",
    next: "Next exercise",
    finish: "Finish",
    restart: "Restart",
    unknown: "Unknown exercise type.",
    completed: "🎉 Well done! You have completed all the exercises in this lesson.",
    answerPlaceholder: "Your answer...",
    orderInstruction: "Click the words to build the sentence.",
    orderPlaceholder: "Your completed sentence...",
    correct: "Correct.",
    incorrect: "Incorrect.",
    correctAnswer: "Correct answer:",
    noExercises: "There are no exercises in this lesson yet.",
  },
  ru: {
    progress: "Прогресс",
    check: "Проверить",
    next: "Следующее задание",
    finish: "Завершить",
    restart: "Начать заново",
    unknown: "Неизвестный тип задания.",
    completed: "🎉 Молодец! Ты выполнил все задания этого урока.",
    answerPlaceholder: "Твой ответ...",
    orderInstruction: "Нажимай на слова, чтобы составить предложение.",
    orderPlaceholder: "Составленное предложение...",
    correct: "Правильно.",
    incorrect: "Неправильно.",
    correctAnswer: "Правильный ответ:",
    noExercises: "В этом уроке пока нет заданий.",
  },
};

function getLocalizedText(
  value: string | LocalizedText | undefined,
  language: LanguageCode,
  fallbackLanguage: LanguageCode = "en",
): string {
  if (typeof value === "string") return value;
  if (!value) return "";

  return (
    value[language] ||
    value[fallbackLanguage] ||
    value.en ||
    value.hy ||
    value.ru ||
    ""
  );
}

function normalizeAnswer(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase();
}

function isAccepted(
  value: string,
  accepted: string[],
  exact = false,
): boolean {
  const normalized = exact
    ? value.trim()
    : normalizeAnswer(value);

  return accepted.some((answer) => {
    const candidate = exact
      ? answer.trim()
      : normalizeAnswer(answer);

    return candidate === normalized;
  });
}

function getExerciseFeedback(
  item: {
    feedback?: {
      correct?: LocalizedText;
      targeted?: Record<string, LocalizedText | string>;
    };
  },
  language: LanguageCode,
  correct: boolean,
  selectedAnswer?: string,
): string {
  if (correct) {
    return getLocalizedText(item.feedback?.correct, language);
  }

  if (selectedAnswer && item.feedback?.targeted) {
    const targeted = item.feedback.targeted[selectedAnswer];

    if (targeted) {
      return getLocalizedText(targeted, language);
    }
  }

  return "";
}

export default function GrammarPracticePage({
  unit,
  nativeLang = "hy",
}: GrammarPracticePageProps) {
  const copy = UI_COPY[nativeLang];

  const exercises = unit.exercises ?? [];
  const totalExercises = exercises.length;

  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [showResults, setShowResults] = useState(false);
  const [completed, setCompleted] = useState(false);

  const currentExercise = exercises[currentExerciseIndex];

  const title = getLocalizedText(unit.title, nativeLang);
  const explanation = getLocalizedText(unit.explanation, nativeLang);

  const progress = useMemo(() => {
    if (!totalExercises) return 0;

    return (
      ((currentExerciseIndex + (showResults || completed ? 1 : 0)) /
        totalExercises) *
      100
    );
  }, [
    currentExerciseIndex,
    showResults,
    completed,
    totalExercises,
  ]);

  const handleAnswerChange = (
    itemIndex: number,
    value: AnswerValue,
  ) => {
    if (!currentExercise || showResults) return;

    const key = `${currentExercise.id}-${itemIndex}`;

    setAnswers((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const handleCheck = () => {
    if (!currentExercise) return;
    setShowResults(true);
  };

  const handleNext = () => {
    if (currentExerciseIndex < totalExercises - 1) {
      setCurrentExerciseIndex((previous) => previous + 1);
      setShowResults(false);
      return;
    }

    setCompleted(true);
  };

  const handleReset = () => {
    setAnswers({});
    setShowResults(false);
    setCompleted(false);
    setCurrentExerciseIndex(0);
  };

  if (!totalExercises) {
    return (
      <div className="max-w-4xl mx-auto p-4 md:p-8">
        <p className="text-gray-600 dark:text-gray-400">
          {copy.noExercises}
        </p>
      </div>
    );
  }

  if (completed) {
    return (
      <div className="max-w-4xl mx-auto p-4 md:p-8">
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 p-8 text-center">
          <CheckCircle2
            size={48}
            className="mx-auto mb-4 text-emerald-600"
          />

          <h2 className="text-2xl font-black mb-4">
            {copy.completed}
          </h2>

          <p className="text-gray-600 dark:text-gray-400 mb-6">
            {Math.round(progress)}%
          </p>

          <button
            onClick={handleReset}
            className="px-6 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-colors inline-flex items-center gap-2"
          >
            <RotateCcw size={18} />
            {copy.restart}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <BookOpen className="text-blue-600" size={28} />

          <h1 className="text-2xl md:text-3xl font-black">
            {title}
          </h1>

          {unit.cefr && (
            <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-bold rounded-full">
              {unit.cefr}
            </span>
          )}
        </div>

        <p className="text-gray-600 dark:text-gray-400 mb-4">
          {explanation}
        </p>

        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
          <motion.div
            className="bg-blue-600 h-2.5 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>

        <div className="flex justify-between text-sm text-gray-500 mt-1">
          <span>{copy.progress}</span>
          <span>{Math.round(progress)}%</span>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {currentExercise && (
          <motion.div
            key={currentExercise.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <ExerciseRenderer
              exercise={currentExercise}
              nativeLang={nativeLang}
              answers={answers}
              showResults={showResults}
              onAnswerChange={handleAnswerChange}
              copy={copy}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-8 flex gap-4">
        {!showResults ? (
          <button
            onClick={handleCheck}
            className="px-8 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-colors"
          >
            {copy.check}
          </button>
        ) : (
          <button
            onClick={handleNext}
            className="px-8 py-3 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition-colors flex items-center gap-2"
          >
            {currentExerciseIndex < totalExercises - 1
              ? copy.next
              : copy.finish}

            <ChevronRight size={18} />
          </button>
        )}

        <button
          onClick={handleReset}
          className="px-6 py-3 bg-gray-200 dark:bg-gray-700 font-bold rounded-xl hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors flex items-center gap-2"
        >
          <RotateCcw size={18} />
          {copy.restart}
        </button>
      </div>
    </div>
  );
}

type PickGrammarExercise = Omit<GrammarExercise, "type" | "items"> & {
  type: "pick";
  items: GrammarPickItem[];
};

type TextGrammarExercise = Omit<GrammarExercise, "type" | "items"> & {
  type: "gap" | "write" | "fix";
  items: GrammarTextItem[];
};

type OrderGrammarExercise = Omit<GrammarExercise, "type" | "items"> & {
  type: "order";
  items: GrammarOrderItem[];
};

type MatchGrammarExercise = Omit<GrammarExercise, "type" | "items"> & {
  type: "match";
  items: GrammarMatchItem[];
};

interface ExerciseRendererProps {
  exercise: GrammarExercise;
  nativeLang: LanguageCode;
  answers: Record<string, AnswerValue>;
  showResults: boolean;
  onAnswerChange: (index: number, value: AnswerValue) => void;
  copy: typeof UI_COPY.hy;
}

function ExerciseRenderer({
  exercise,
  nativeLang,
  answers,
  showResults,
  onAnswerChange,
  copy,
}: ExerciseRendererProps) {
  const instruction = getLocalizedText(
    exercise.instruction,
    nativeLang,
  );

  switch (exercise.type) {
    case "pick":
      return (
        <PickExercise
          exercise={exercise as PickGrammarExercise}
          instruction={instruction}
          answers={answers}
          showResults={showResults}
          onAnswerChange={onAnswerChange}
          nativeLang={nativeLang}
          copy={copy}
        />
      );

    case "gap":
    case "write":
    case "fix":
      return (
        <TextExercise
          exercise={exercise as TextGrammarExercise}
          instruction={instruction}
          answers={answers}
          showResults={showResults}
          onAnswerChange={onAnswerChange}
          nativeLang={nativeLang}
          copy={copy}
        />
      );

    case "order":
      return (
        <OrderExercise
          exercise={exercise as OrderGrammarExercise}
          instruction={instruction}
          answers={answers}
          showResults={showResults}
          onAnswerChange={onAnswerChange}
          nativeLang={nativeLang}
          copy={copy}
        />
      );

    case "match":
      return (
        <MatchExercise
          exercise={exercise as MatchGrammarExercise}
          instruction={instruction}
          answers={answers}
          showResults={showResults}
          onAnswerChange={onAnswerChange}
          nativeLang={nativeLang}
          copy={copy}
        />
      );

    default:
      return <p>{copy.unknown}</p>;
  }
}

interface ExerciseComponentProps {
  instruction: string;
  answers: Record<string, AnswerValue>;
  showResults: boolean;
  onAnswerChange: (index: number, value: AnswerValue) => void;
  nativeLang: LanguageCode;
  copy: typeof UI_COPY.hy;
}

interface PickExerciseProps extends ExerciseComponentProps {
  exercise: PickGrammarExercise;
}

function PickExercise({
  exercise,
  instruction,
  answers,
  showResults,
  onAnswerChange,
  nativeLang,
  copy,
}: PickExerciseProps) {
  return (
    <div>
      <p className="text-lg font-bold mb-4">
        {instruction}
      </p>

      <div className="space-y-6">
        {exercise.items.map((item: GrammarPickItem, idx) => {
          const selected = answers[`${exercise.id}-${idx}`];
          const isCorrect = showResults &&
            selected === item.correctIndex;

          const isWrong = showResults &&
            selected !== undefined &&
            selected !== item.correctIndex;

          return (
            <div
              key={item.id}
              className="p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700"
            >
              <p className="text-base mb-3">
                {getLocalizedText(item.prompt, nativeLang)}
              </p>

              <div className="flex flex-wrap gap-2">
                {item.options.map((option, optIdx) => {
                  const isSelected = selected === optIdx;
                  let bgClass =
                    "bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600";

                  if (isSelected) {
                    bgClass =
                      "bg-blue-100 dark:bg-blue-900 border-blue-500";
                  }

                  if (showResults && isSelected && isCorrect) {
                    bgClass =
                      "bg-emerald-100 dark:bg-emerald-900 border-emerald-500";
                  }

                  if (showResults && isSelected && isWrong) {
                    bgClass =
                      "bg-rose-100 dark:bg-rose-900 border-rose-500";
                  }

                  if (
                    showResults &&
                    !isSelected &&
                    optIdx === item.correctIndex
                  ) {
                    bgClass =
                      "bg-emerald-50 dark:bg-emerald-900/30 border-emerald-300";
                  }

                  return (
                    <button
                      key={optIdx}
                      onClick={() =>
                        !showResults && onAnswerChange(idx, optIdx)
                      }
                      disabled={showResults}
                      className={`px-4 py-2 rounded-lg border-2 font-medium transition-all ${bgClass}`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>

              {showResults && (
                <div className="mt-2 text-sm">
                  {isCorrect && (
                    <span className="text-emerald-600 flex items-center gap-1">
                      <CheckCircle2 size={16} />
                      {copy.correct}
                    </span>
                  )}

                  {isWrong && (
                    <span className="text-rose-600 flex items-center gap-1">
                      <XCircle size={16} />
                      {copy.incorrect}
                      {getExerciseFeedback(
                        item,
                        nativeLang,
                        false,
                        String(selected),
                      )}
                    </span>
                  )}

                  {isCorrect && getExerciseFeedback(
                    item,
                    nativeLang,
                    true,
                  ) && (
                    <p className="mt-1">
                      {getExerciseFeedback(item, nativeLang, true)}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface TextExerciseProps extends ExerciseComponentProps {
  exercise: TextGrammarExercise;
}

function TextExercise({
  exercise,
  instruction,
  answers,
  showResults,
  onAnswerChange,
  nativeLang,
  copy,
}: TextExerciseProps) {
  return (
    <div>
      <p className="text-lg font-bold mb-4">
        {instruction}
      </p>

      <div className="space-y-4">
        {exercise.items.map((item: GrammarTextItem, idx) => {
          const value =
            (answers[`${exercise.id}-${idx}`] as string) || "";

          const isCorrect = showResults &&
            isAccepted(value, item.accepted, item.exact ?? exercise.exact);

          const isWrong = showResults && value.trim() !== "" && !isCorrect;

          return (
            <div
              key={item.id}
              className="p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700"
            >
              <p className="text-base mb-2">
                {getLocalizedText(item.prompt, nativeLang)}
              </p>

              <input
                type="text"
                value={value}
                onChange={(event) =>
                  onAnswerChange(idx, event.target.value)
                }
                disabled={showResults}
                className={`w-full p-2 border-2 rounded-lg bg-gray-50 dark:bg-gray-900 focus:outline-none ${
                  isCorrect
                    ? "border-emerald-500"
                    : isWrong
                      ? "border-rose-500"
                      : "border-gray-300 dark:border-gray-600"
                }`}
                placeholder={copy.answerPlaceholder}
              />

              {showResults && (
                <div className="mt-1 text-sm">
                  {isCorrect && (
                    <span className="text-emerald-600 flex items-center gap-1">
                      <CheckCircle2 size={16} />
                      {copy.correct}
                    </span>
                  )}

                  {isWrong && (
                    <span className="text-rose-600 flex items-center gap-1">
                      <XCircle size={16} />
                      {copy.incorrect} {copy.correctAnswer}{" "}
                      {item.accepted.join(" / ")}
                    </span>
                  )}

                  {isCorrect && getExerciseFeedback(
                    item,
                    nativeLang,
                    true,
                  ) && (
                    <p className="mt-1">
                      {getExerciseFeedback(item, nativeLang, true)}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface OrderExerciseProps extends ExerciseComponentProps {
  exercise: OrderGrammarExercise;
}

function OrderExercise({
  exercise,
  instruction,
  answers,
  showResults,
  onAnswerChange,
  copy,
}: OrderExerciseProps) {
  return (
    <div>
      <p className="text-lg font-bold mb-4">
        {instruction || copy.orderInstruction}
      </p>

      <div className="space-y-4">
        {exercise.items.map((item: GrammarOrderItem, idx) => {
          const value =
            (answers[`${exercise.id}-${idx}`] as string) || "";

          const isCorrect = showResults &&
            isAccepted(value, item.accepted);

          return (
            <div
              key={item.id}
              className="p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700"
            >
              <p className="text-base mb-2">
                {copy.orderInstruction}
              </p>

              <div className="flex flex-wrap gap-2 mb-2">
                {item.words.map((word, wordIdx) => {
                  const selectedWords = value
                    .split(" ")
                    .filter(Boolean);

                  const usedCount = selectedWords.filter(
                    (selectedWord) => selectedWord === word,
                  ).length;

                  const totalCount = item.words
                    .slice(0, wordIdx)
                    .filter((previousWord) => previousWord === word)
                    .length;

                  const alreadyUsed = usedCount > totalCount;

                  return (
                    <button
                      key={`${word}-${wordIdx}`}
                      onClick={() => {
                        if (showResults || alreadyUsed) return;

                        onAnswerChange(
                          idx,
                          `${value} ${word}`.trim(),
                        );
                      }}
                      disabled={showResults || alreadyUsed}
                      className="px-3 py-1 bg-gray-100 dark:bg-gray-700 rounded-full text-sm disabled:opacity-40"
                    >
                      {word}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={value}
                  readOnly
                  placeholder={copy.orderPlaceholder}
                  className={`w-full p-2 border-2 rounded-lg bg-gray-50 dark:bg-gray-900 ${
                    isCorrect
                      ? "border-emerald-500"
                      : showResults
                        ? "border-rose-500"
                        : "border-gray-300"
                  }`}
                />

                {!showResults && value && (
                  <button
                    type="button"
                    onClick={() => onAnswerChange(idx, "")}
                    className="px-3 rounded-lg bg-gray-200 dark:bg-gray-700"
                    aria-label={copy.restart}
                  >
                    <RotateCcw size={18} />
                  </button>
                )}
              </div>

              {showResults && (
                <div className="mt-1 text-sm">
                  {isCorrect ? (
                    <span className="text-emerald-600">
                      {copy.correct}
                    </span>
                  ) : (
                    <span className="text-rose-600">
                      {copy.incorrect} {copy.correctAnswer}{" "}
                      {item.accepted.join(" / ")}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface MatchExerciseProps extends ExerciseComponentProps {
  exercise: MatchGrammarExercise;
}

function MatchExercise({
  exercise,
  instruction,
  answers,
  showResults,
  onAnswerChange,
  nativeLang,
  copy,
}: MatchExerciseProps) {
  return (
    <div>
      <p className="text-lg font-bold mb-4">
        {instruction}
      </p>

      <div className="space-y-4">
        {exercise.items.map((item: GrammarMatchItem, idx) => {
          const value =
            (answers[`${exercise.id}-${idx}`] as string) || "";

          const isCorrect = showResults &&
            normalizeAnswer(value) === normalizeAnswer(item.answer);

          const isWrong = showResults && !isCorrect;

          return (
            <div
              key={item.id}
              className="p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700"
            >
              <p className="text-base mb-2">
                {getLocalizedText(item.prompt, nativeLang)}
              </p>

              <input
                type="text"
                value={value}
                onChange={(event) =>
                  onAnswerChange(idx, event.target.value)
                }
                disabled={showResults}
                placeholder={copy.answerPlaceholder}
                className={`w-full p-2 border-2 rounded-lg bg-gray-50 dark:bg-gray-900 focus:outline-none ${
                  isCorrect
                    ? "border-emerald-500"
                    : isWrong
                      ? "border-rose-500"
                      : "border-gray-300 dark:border-gray-600"
                }`}
              />

              {showResults && (
                <div className="mt-1 text-sm">
                  {isCorrect ? (
                    <span className="text-emerald-600 flex items-center gap-1">
                      <CheckCircle2 size={16} />
                      {copy.correct}
                    </span>
                  ) : (
                    <span className="text-rose-600 flex items-center gap-1">
                      <XCircle size={16} />
                      {copy.incorrect} {copy.correctAnswer}{" "}
                      {item.answer}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
