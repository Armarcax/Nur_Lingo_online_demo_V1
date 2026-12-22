// src/app/languages/page.tsx
"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import {
  ArrowLeft, BookOpen, Type, BookText, Sprout, Library, BookMarked, Sparkles,
} from "lucide-react";
import { useNuri } from "@/hooks/useNuri";
import { loadLangConfig, LangCode } from "@/lib/i18n/index";
import ThemeToggle from "@/components/ThemeToggle";

const COPY = {
  hy: {
    title: "Լեզուներ",
    subtitle: "Խորացրու իմացությունդ",
    back: "Գլխավոր",
    sections: [
      { title: "Այբբենարան", info: "Տառեր և արտասանություն", href: "/learn/alphabet" },
      { title: "Քերականություն", info: "Լեզվի կանոններ", href: "/grammar" },
      { title: "Ընթերցանություն", info: "Կարդա և սովորիր", href: "/reading" },
      { title: "Առօրյա շփում", info: "Դիալոգներ և ուսումնական ծրագիր", href: "/world" },
      { title: "Հիմնական բառարան", info: "Ընդհանուր բառապաշար", href: "/dictionary" },
      { title: "Իմ բառարանը", info: "Քո անձնական բառերը", href: "/user-dictionary" },
    ],
  },
  en: {
    title: "Languages",
    subtitle: "Deepen your knowledge",
    back: "Home",
    sections: [
      { title: "Alphabet", info: "Letters and pronunciation", href: "/learn/alphabet" },
      { title: "Grammar", info: "Language rules", href: "/grammar" },
      { title: "Reading", info: "Read and learn", href: "/reading" },
      { title: "Daily Communication", info: "Dialogues and curriculum", href: "/world" },
      { title: "Main Dictionary", info: "General vocabulary", href: "/dictionary" },
      { title: "My Dictionary", info: "Your personal words", href: "/user-dictionary" },
    ],
  },
  ru: {
    title: "Языки",
    subtitle: "Углубляй знания",
    back: "Главная",
    sections: [
      { title: "Алфавит", info: "Буквы и произношение", href: "/learn/alphabet" },
      { title: "Грамматика", info: "Правила языка", href: "/grammar" },
      { title: "Чтение", info: "Читай и учись", href: "/reading" },
      { title: "Ежедневное общение", info: "Диалоги и программа", href: "/world" },
      { title: "Основной словарь", info: "Общая лексика", href: "/dictionary" },
      { title: "Мой словарь", info: "Твои личные слова", href: "/user-dictionary" },
    ],
  },
} as const;

const ICONS = [Type, BookOpen, BookText, Sprout, Library, BookMarked];
const GRADIENTS = [
  "from-purple-600 via-fuchsia-500 to-pink-400",
  "from-rose-600 to-amber-500",
  "from-blue-600 via-blue-500 to-cyan-400",
  "from-emerald-600 via-green-500 to-lime-400",
  "from-indigo-600 via-blue-500 to-sky-400",
  "from-teal-600 via-emerald-500 to-green-400",
];

export default function LanguagesPage() {
  const { setPage } = useNuri();
  const [lang, setLang] = useState<LangCode>("en");

  useEffect(() => {
    try { setPage("languages" as never); } catch {}
    try {
      const config = loadLangConfig();
      setLang((config?.interfaceLang || config?.native || "en") as LangCode);
    } catch {}
  }, [setPage]);

  const copy = COPY[lang] || COPY.en;

  return (
    <div className="min-h-screen bg-transparent text-gray-900 dark:text-white pb-24">
      <div className="relative z-10 flex flex-col">

        {/* HEADER */}
        <nav className="flex items-center justify-between px-4 md:px-8 py-4 border-b border-white/20 dark:border-white/5 bg-white/40 dark:bg-gray-900/50 backdrop-blur-sm sticky top-0 z-30 shadow-sm">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/40 dark:bg-gray-900/50 backdrop-blur-sm border border-white/20 dark:border-white/5 hover:border-white/30 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors shadow-sm"
            >
              <ArrowLeft size={18} />
              <span className="text-sm font-bold">{copy.back}</span>
            </Link>
            <span className="font-black tracking-tighter text-xl uppercase italic text-gray-900 dark:text-white">
              NUR Lingo
            </span>
          </div>
        </nav>

        {/* HERO */}
        <div className="px-6 pt-10 pb-6 max-w-4xl mx-auto text-center">
          <motion.h1
            className="text-5xl md:text-7xl font-black leading-none mb-3 tracking-tighter italic mt-4"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            {copy.title}
          </motion.h1>
          <p className="text-gray-500 dark:text-gray-400 font-bold uppercase tracking-[0.3em] text-xs flex items-center justify-center gap-2">
            <Sparkles size={12} className="text-yellow-500" />
            {copy.subtitle}
            <Sparkles size={12} className="text-yellow-500" />
          </p>

          {/* Nuri mascot — centered under the title, inline in flow */}
          <div className="flex justify-center mt-4">
            <img
              src="/images/nuri/nuri-relax.png"
              alt=""
              aria-hidden="true"
              className="h-32 w-32 sm:h-40 sm:w-40 md:h-48 md:w-48"
            />
          </div>
        </div>

        {/* 6 SUBSECTIONS */}
        <div className="max-w-5xl mx-auto px-4 pb-12 w-full">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {copy.sections.map((s, i) => {
              const Icon = ICONS[i];
              return (
                <Link key={s.href} href={s.href} className="w-full">
                  <motion.div
                    whileHover={{ scale: 1.03, y: -3 }}
                    whileTap={{ scale: 0.97 }}
                    className={`relative w-full p-1 rounded-3xl bg-gradient-to-br ${GRADIENTS[i]} shadow-[0_8px_30px_rgba(0,0,0,0.25)] cursor-pointer group h-full`}
                  >
                    <div className="relative bg-gray-900/95 backdrop-blur-xl rounded-[22px] px-4 py-6 flex flex-col items-center justify-center overflow-hidden h-full text-center">
                      <motion.div
                        animate={{ y: [0, -4, 0] }}
                        transition={{ repeat: Infinity, duration: 3 + i * 0.3, ease: "easeInOut" }}
                        className="w-14 h-14 rounded-full bg-gradient-to-tr from-white/20 to-white/5 flex items-center justify-center shadow-[0_0_20px_rgba(255,255,255,0.15)] mb-3"
                      >
                        <Icon size={26} className="text-white drop-shadow-md" />
                      </motion.div>
                      <h3 className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-300 tracking-wide">
                        {s.title}
                      </h3>
                      <p className="text-[11px] text-gray-400 font-medium mt-1">{s.info}</p>
                    </div>
                  </motion.div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}