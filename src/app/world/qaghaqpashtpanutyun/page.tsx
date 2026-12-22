// src/app/world/qaghaqpashtpanutyun/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Shield,
  BookOpen,
  ClipboardList,
  ArrowRight,
  GraduationCap,
} from "lucide-react";

import ThemeToggle from "@/components/ThemeToggle";
import { SnakePath, type SnakeNode } from "@/components/SnakePath";
import { PageShell, StatPill } from "@/components/layout";
import BottomNav from "@/components/BottomNav";

import {
  CP,
  UI,
  LANG_META,
  loadContentLang,
  saveContentLang,
  loadScores,
  type Lang,
  type Scores,
} from "@/lib/content/modules/civil-protection";

/** Map a score record to a 0..3 crown level. */
function scoreToCrown(s?: { best: number; total: number }): number {
  if (!s || !s.total) return 0;

  const pct = s.best / s.total;

  if (pct >= 0.8) return 3;
  if (pct >= 0.5) return 2;
  if (pct > 0) return 1;

  return 0;
}

const ENTRY_TEXT = {
  hy: {
    courseTitle: "Ուսումնական դասընթաց",
    courseDescription:
      "33 ամբողջական դաս՝ քաղաքացիական պաշտպանության գիտելիքների և անվտանգության մշակույթի համար։",
    courseMeta: "33 դաս · 249 հարց · 80% անցողիկ շեմ",
    courseButton: "Սկսել ուսումը",
    quizTitle: "Հարցաշար",
    quizDescription:
      "Գործող հարցաշար՝ քաղաքացիական պաշտպանության գիտելիքների ստուգման համար։",
    quizMeta: "198 հարց · Գործող առաջընթաց և HAYQ պարգևներ",
    quizButton: "Բացել հարցաշարը",
  },
  en: {
    courseTitle: "Learning Course",
    courseDescription:
      "33 complete lessons about civil protection and safety awareness.",
    courseMeta: "33 lessons · 249 questions · 80% passing score",
    courseButton: "Start learning",
    quizTitle: "Question Bank",
    quizDescription:
      "The existing question bank for testing civil protection knowledge.",
    quizMeta: "198 questions · Existing progress and HAYQ rewards",
    quizButton: "Open question bank",
  },
  ru: {
    courseTitle: "Учебный курс",
    courseDescription:
      "33 полноценных урока по гражданской защите и культуре безопасности.",
    courseMeta: "33 урока · 249 вопросов · проходной балл 80%",
    courseButton: "Начать обучение",
    quizTitle: "Банк вопросов",
    quizDescription:
      "Действующий банк вопросов для проверки знаний по гражданской защите.",
    quizMeta: "198 вопросов · Существующий прогресс и награды HAYQ",
    quizButton: "Открыть банк вопросов",
  },
};

export default function CivilProtectionPage() {
  const router = useRouter();

  const [lang, setLang] = useState<Lang>("hy");
  const [scores, setScores] = useState<Scores>({});

  useEffect(() => {
    setLang(loadContentLang());
    setScores(loadScores());
  }, []);

  const ui = UI[lang];
  const entry = ENTRY_TEXT[lang];

  const allLessons = useMemo(
    () => CP.topics.flatMap((topic) => topic.lessons),
    []
  );

  const doneCount = allLessons.filter((lesson) => scores[lesson.id]).length;

  const percent = allLessons.length
    ? Math.round((doneCount / allLessons.length) * 100)
    : 0;

  const changeLang = (nextLang: Lang) => {
    setLang(nextLang);
    saveContentLang(nextLang);
  };

  return (
    <PageShell
      title={ui.pageTitle}
      subtitle={`${CP.stats.lessons} ${ui.lessonWord} · ${CP.stats.questions} ${ui.questionWord}`}
      icon={<Shield size={20} />}
      backHref="/"
      maxWidth="4xl"
      actions={
        <>
          <div className="flex items-center gap-1">
            {LANG_META.map((meta) => (
              <button
                key={meta.code}
                onClick={() => changeLang(meta.code)}
                aria-pressed={lang === meta.code}
                title={meta.code}
                className={`w-8 h-8 rounded-lg text-base transition-all ${
                  lang === meta.code
                    ? "bg-red-500/10 border border-red-500/40 ring-1 ring-red-500/20"
                    : "border border-white/20 dark:border-white/5 hover:bg-white/20 dark:hover:bg-white/5"
                }`}
              >
                {meta.flag}
              </button>
            ))}
          </div>

          <StatPill
            value={`${doneCount}/${allLessons.length}`}
            color="emerald"
          />

          
        </>
      }
    >
      {/* Civil defense mascot - Nurrik */}
      <div className="pointer-events-none fixed right-2 top-32 z-30 sm:right-6">
        <img
          src="/images/nuri/nuri_safety.png"
          alt=""
          aria-hidden="true"
          className="h-16 w-16 object-contain animate-float sm:h-20 sm:w-20"
        />
      </div>
      {/* Armenian flag stripe */}
      <div className="h-1.5 flag-stripe rounded-full mb-5" />

      {/* Existing progress */}
      <div className="mb-4">
        <div className="flex justify-between text-xs mb-1 text-gray-500 dark:text-gray-400">
          <span>{ui.progress}</span>
          <span>
            {doneCount}/{allLessons.length} · {percent}%
          </span>
        </div>

        <div className="h-2 rounded-full overflow-hidden bg-gray-200 dark:bg-gray-700">
          <motion.div
            className="h-full rounded-full"
            style={{
              background: "linear-gradient(90deg,#D90012,#F2A800)",
            }}
            initial={{ width: 0 }}
            animate={{ width: `${percent}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          />
        </div>
      </div>

      {/* Disclaimer */}
      <p
        className="text-xs p-3 rounded-xl mb-6 text-gray-600 dark:text-gray-400"
        style={{
          background: "rgba(217,0,18,0.08)",
          border: "1px solid rgba(217,0,18,0.2)",
        }}
      >
        ⚠️ {ui.disclaimer}
      </p>

      {/* Two independent learning systems */}
      <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* New 33-lesson course */}
        <motion.button
          type="button"
          onClick={() => router.push("/world/qaghaqpashtpanutyun/course")}
          whileHover={{ y: -3 }}
          whileTap={{ scale: 0.98 }}
          className="group relative overflow-hidden rounded-3xl border border-red-200/70 bg-gradient-to-br from-red-50 via-white to-orange-50 p-5 text-left shadow-sm transition-shadow hover:shadow-lg dark:border-red-900/50 dark:from-red-950/40 dark:via-gray-900 dark:to-orange-950/20"
        >
          <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-red-500/5 transition-transform group-hover:scale-125" />

          <div className="relative">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#D90012] to-[#F2A800] text-white shadow-md">
              <GraduationCap size={25} />
            </div>

            <h2 className="mb-2 text-lg font-extrabold text-gray-900 dark:text-white">
              {entry.courseTitle}
            </h2>

            <p className="mb-4 min-h-[60px] text-sm leading-relaxed text-gray-600 dark:text-gray-300">
              {entry.courseDescription}
            </p>

            <div className="mb-4 rounded-xl bg-red-100/70 px-3 py-2 text-xs font-semibold text-red-800 dark:bg-red-950/50 dark:text-red-200">
              <BookOpen className="mr-1 inline h-4 w-4" />
              {entry.courseMeta}
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-red-700 dark:text-red-300">
                {entry.courseButton}
              </span>

              <ArrowRight className="h-5 w-5 text-red-600 transition-transform group-hover:translate-x-1" />
            </div>
          </div>
        </motion.button>

        {/* Existing 198-question bank */}
        <motion.button
          type="button"
          onClick={() =>
            document
              .getElementById("existing-question-bank")
              ?.scrollIntoView({ behavior: "smooth", block: "start" })
          }
          whileHover={{ y: -3 }}
          whileTap={{ scale: 0.98 }}
          className="group relative overflow-hidden rounded-3xl border border-blue-200/70 bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-5 text-left shadow-sm transition-shadow hover:shadow-lg dark:border-blue-900/50 dark:from-blue-950/40 dark:via-gray-900 dark:to-indigo-950/20"
        >
          <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-blue-500/5 transition-transform group-hover:scale-125" />

          <div className="relative">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md">
              <ClipboardList size={25} />
            </div>

            <h2 className="mb-2 text-lg font-extrabold text-gray-900 dark:text-white">
              {entry.quizTitle}
            </h2>

            <p className="mb-4 min-h-[60px] text-sm leading-relaxed text-gray-600 dark:text-gray-300">
              {entry.quizDescription}
            </p>

            <div className="mb-4 rounded-xl bg-blue-100/70 px-3 py-2 text-xs font-semibold text-blue-800 dark:bg-blue-950/50 dark:text-blue-200">
              <ClipboardList className="mr-1 inline h-4 w-4" />
              {entry.quizMeta}
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-blue-700 dark:text-blue-300">
                {entry.quizButton}
              </span>

              <ArrowRight className="h-5 w-5 text-blue-600 transition-transform group-hover:translate-x-1" />
            </div>
          </div>
        </motion.button>
      </section>

      {/* Existing 198-question system — preserved */}
      <div id="existing-question-bank" className="scroll-mt-24 space-y-8">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-blue-600" />

          <h2 className="text-lg font-extrabold text-gray-900 dark:text-white">
            {entry.quizTitle}
          </h2>
        </div>

        <div className="space-y-8">
          {CP.topics.map((topic) => {
            const nodes: SnakeNode[] = topic.lessons.map((lesson) => {
              const score = scores[lesson.id];

              return {
                id: lesson.id,
                title: lesson.title,
                icon: topic.icon,
                crownLevel: scoreToCrown(score),
                subtitle: score
                  ? `${score.best}/${score.total}`
                  : `${lesson.questionIds.length} ${ui.questionWord}`,
                onClick: () =>
                  router.push(
                    `/world/qaghaqpashtpanutyun/${lesson.id}`
                  ),
              };
            });

            return (
              <motion.section
                key={topic.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="relative overflow-hidden rounded-3xl border border-white/20 bg-white/40 p-5 shadow-[0_4px_16px_rgba(0,0,0,0.04)] dark:border-white/10 dark:bg-white/5 dark:shadow-[0_4px_16px_rgba(0,0,0,0.2)]"
              >
                <header className="mb-6 flex items-center gap-2">
                  <span className="text-2xl">{topic.icon}</span>

                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    {topic.title[lang]}
                  </h3>

                  <span className="ml-auto text-xs font-normal text-gray-500 dark:text-gray-400">
                    {topic.questionCount}
                  </span>
                </header>

                <SnakePath
                  nodes={nodes}
                  native={lang as "en" | "hy" | "ru"}
                  colorFrom={topic.color}
                  colorTo="#F2A800"
                />
              </motion.section>
            );
          })}
        </div>
      </div>
      <BottomNav />
    </PageShell>
  );
}