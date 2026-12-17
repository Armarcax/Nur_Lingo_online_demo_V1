"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  BookText,
  Car,
  ChefHat,
  Languages,
  Library,
  ShieldCheck,
  Sparkles,
  Type,
} from "lucide-react";
import BottomNav from "@/components/BottomNav";
import ThemeToggle from "@/components/ThemeToggle";
import { useI18n } from "@/hooks/useI18n";
import { loadLangConfig, LANG_NAMES, type LangCode } from "@/lib/i18n";

type Tile = {
  href: string;
  icon: typeof BookOpen;
  title: Record<LangCode, string>;
  description: Record<LangCode, string>;
  accent: string;
};

const languageTiles: Tile[] = [
  {
    href: "/learn/alphabet",
    icon: Type,
    title: { hy: "Այբուբեն", en: "Alphabet", ru: "Алфавит" },
    description: {
      hy: "Տառեր, հնչյուններ և գրելու հիմունքներ",
      en: "Letters, sounds, and writing basics",
      ru: "Буквы, звуки и основы письма",
    },
    accent: "from-rose-500 to-orange-400",
  },
  {
    href: "/grammar",
    icon: BookOpen,
    title: { hy: "Քերականություն", en: "Grammar", ru: "Грамматика" },
    description: {
      hy: "Կանոններ, ուսումնական քարտեր և առաջադրանքներ",
      en: "Rules, learning cards, and exercises",
      ru: "Правила, учебные карточки и задания",
    },
    accent: "from-violet-500 to-fuchsia-400",
  },
  {
    href: "/reading",
    icon: BookText,
    title: { hy: "Ընթերցանություն", en: "Reading", ru: "Чтение" },
    description: {
      hy: "Տեքստեր և ընթերցանության վարժություններ",
      en: "Texts and reading practice",
      ru: "Тексты и упражнения на чтение",
    },
    accent: "from-sky-500 to-cyan-400",
  },
];

const everydayTiles: Tile[] = [
  {
    href: "/dictionary",
    icon: Library,
    title: { hy: "Բառարան", en: "Dictionary", ru: "Словарь" },
    description: {
      hy: "Եռալեզու ընդհանուր բառարան՝ բառերով, արտահայտություններով և օրինակներով",
      en: "A trilingual reference dictionary of words, phrases, and examples",
      ru: "Общий трёхъязычный словарь слов, выражений и примеров",
    },
    accent: "from-cyan-500 to-blue-400",
  },
  {
    href: "/user-dictionary",
    icon: Languages,
    title: { hy: "Իմ բառարանը", en: "My dictionary", ru: "Мой словарь" },
    description: {
      hy: "Քո պահած բառերը և անհատական բառապաշարը",
      en: "Your saved words and personal vocabulary",
      ru: "Сохранённые слова и личный словарь",
    },
    accent: "from-pink-500 to-rose-400",
  },
  {
    href: "/curriculum",
    icon: Library,
    title: { hy: "Հիմնական բառարան", en: "Core vocabulary", ru: "Основной словарь" },
    description: {
      hy: "Առօրյա թեմաների բառապաշար՝ համակարգված ուսումնական ծրագրով",
      en: "Structured vocabulary organized around everyday topics",
      ru: "Систематизированная лексика по повседневным темам",
    },
    accent: "from-emerald-500 to-teal-400",
  },
  {
    href: "/world",
    icon: Sparkles,
    title: { hy: "Թեմատիկ առօրյա դասեր", en: "Everyday themed lessons", ru: "Повседневные тематические уроки" },
    description: {
      hy: "Կենցաղային իրավիճակներ, թեմաներ և գործնական առաջադրանքներ",
      en: "Everyday situations, themes, and practical exercises",
      ru: "Бытовые ситуации, темы и практические задания",
    },
    accent: "from-amber-500 to-orange-400",
  },
  {
    href: "/dialogues",
    icon: BookText,
    title: { hy: "Երկխոսություններ", en: "Dialogues", ru: "Диалоги" },
    description: {
      hy: "Առօրյա թեմաներին համապատասխան զրույցներ՝ բառապաշարի և կիրառական օրինակների միջոցով",
      en: "Conversations aligned with everyday topics, vocabulary, and practical examples",
      ru: "Диалоги по повседневным темам с лексикой и практическими примерами",
    },
    accent: "from-orange-500 to-rose-400",
  },
];

const practicalTiles: Tile[] = [
  {
    href: "/drive-test",
    icon: Car,
    title: { hy: "Վարորդական իրավունք", en: "Driving knowledge", ru: "Правила дорожного движения" },
    description: {
      hy: "Ճանապարհային կանոններ, նշաններ և թեստեր",
      en: "Road rules, signs, and practice tests",
      ru: "Правила дорожного движения, знаки и тесты",
    },
    accent: "from-amber-500 to-yellow-400",
  },
  {
    href: "/world/qaghaqpashtpanutyun",
    icon: ShieldCheck,
    title: { hy: "Քաղաքացիական պաշտպանություն", en: "Civil protection", ru: "Гражданская защита" },
    description: {
      hy: "Անվտանգության գիտելիքներ և ուսումնական նյութեր",
      en: "Safety knowledge and learning materials",
      ru: "Знания по безопасности и учебные материалы",
    },
    accent: "from-red-500 to-orange-400",
  },
];

const copy = {
  hy: {
    eyebrow: "NUR LINGO • ՈՒՍՈՒՑՄԱՆ ՀԱՐԹԱԿ",
    title: "Ընտրիր քո ուսուցման աշխարհը",
    subtitle: "Երկու ուղղություն՝ մեկ միասնական հարթակում։ Շարունակիր լեզուներ սովորել կամ զարգացրու գործնական գիտելիքներդ։",
    languages: "Լեզուներ",
    languagesDesc: "Սովորիր լեզու՝ բառապաշարի, քերականության, ընթերցանության և առօրյա հաղորդակցության միջոցով։",
    everyday: "Առօրյա հաղորդակցություն",
    everydayDesc: "Մեկ ամբողջական բաժին՝ թեմատիկ դասերով, երկխոսություններով, ընդհանուր ու թեմատիկ բառարաններով և անձնական բառապաշարով։",
    practical: "Գործնական գիտելիքներ",
    practicalDesc: "Սովորիր կիրառական թեմաներ՝ հստակ բաժիններով և առաջադրանքներով։",
    pair: "Քո լեզվական զույգը",
    native: "Մայրենի",
    learning: "Սովորում ես",
    soon: "Շուտով",
    kitchen: "Կախարդական խոհանոց",
    kitchenDesc: "Բաղադրատոմսեր, բաղադրիչներ, քայլեր և խոհանոցային բառապաշար՝ երեք լեզվով։",
    open: "Բացել բաժինը",
  },
  en: {
    eyebrow: "NUR LINGO • LEARNING PLATFORM",
    title: "Choose your learning world",
    subtitle: "Two paths in one platform. Continue learning languages or build practical knowledge.",
    languages: "Languages",
    languagesDesc: "Learn through vocabulary, grammar, reading, and everyday communication.",
    everyday: "Everyday communication",
    everydayDesc: "One connected section with themed lessons, matching dialogues, a general and a themed dictionary, and personal vocabulary.",
    practical: "Practical knowledge",
    practicalDesc: "Explore useful real-world topics through focused sections and activities.",
    pair: "Your language pair",
    native: "Native",
    learning: "Learning",
    soon: "Coming soon",
    kitchen: "Magic Kitchen",
    kitchenDesc: "Recipes, ingredients, steps, and kitchen vocabulary in three languages.",
    open: "Open section",
  },
  ru: {
    eyebrow: "NUR LINGO • ОБУЧАЮЩАЯ ПЛАТФОРМА",
    title: "Выбери свой мир обучения",
    subtitle: "Два направления на одной платформе. Изучай языки или развивай практические знания.",
    languages: "Языки",
    languagesDesc: "Изучай язык через лексику, грамматику, чтение и повседневное общение.",
    everyday: "Повседневное общение",
    everydayDesc: "Единый раздел с тематическими уроками, диалогами, общим и тематическим словарями и личной лексикой.",
    practical: "Практические знания",
    practicalDesc: "Изучай полезные темы в отдельных разделах с заданиями.",
    pair: "Твоя языковая пара",
    native: "Родной",
    learning: "Изучаешь",
    soon: "Скоро",
    kitchen: "Волшебная кухня",
    kitchenDesc: "Рецепты, ингредиенты, этапы и кухонная лексика на трёх языках.",
    open: "Открыть раздел",
  },
};

export default function LearningWorldsPage() {
  const { locale } = useI18n();
  const lang: LangCode = locale === "en" || locale === "ru" ? locale : "hy";
  const t = copy[lang];
  const [pair, setPair] = useState<{ native: LangCode; learning: LangCode } | null>(null);

  useEffect(() => {
    const config = loadLangConfig();
    if (config) {
      setPair({ native: config.native, learning: config.learning });
    }
  }, []);

  return (
    <main className="min-h-screen px-4 pb-28 pt-6 text-slate-900 dark:text-white sm:px-6">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex items-start justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-black tracking-[0.2em] text-red-500">{t.eyebrow}</p>
            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{t.title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">{t.subtitle}</p>
          </div>
          <ThemeToggle />
        </header>

        {pair && (
          <div className="mb-7 inline-flex flex-wrap items-center gap-2 rounded-2xl border border-white/20 bg-white/50 px-4 py-3 text-sm shadow-sm backdrop-blur dark:bg-slate-900/50">
            <span className="font-bold text-slate-500 dark:text-slate-400">{t.pair}:</span>
            <span>{t.native}: <strong>{LANG_NAMES[pair.native][lang]}</strong></span>
            <span className="text-slate-400">→</span>
            <span>{t.learning}: <strong>{LANG_NAMES[pair.learning][lang]}</strong></span>
          </div>
        )}

        <section className="mb-10">
          <div className="mb-5">
            <h2 className="text-2xl font-black">{t.languages}</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t.languagesDesc}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {languageTiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <Link key={tile.href} href={tile.href} className="group rounded-3xl border border-white/30 bg-white/65 p-5 shadow-lg backdrop-blur transition hover:-translate-y-1 hover:shadow-xl dark:border-white/10 dark:bg-slate-900/65">
                  <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${tile.accent} text-white shadow-lg`}>
                    <Icon size={23} />
                  </div>
                  <h3 className="text-lg font-extrabold">{tile.title[lang]}</h3>
                  <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600 dark:text-slate-300">{tile.description[lang]}</p>
                  <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-red-600 dark:text-red-400">
                    {t.open}<ArrowRight size={16} className="transition group-hover:translate-x-1" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="mb-10">
          <div className="mb-5">
            <h2 className="text-2xl font-black">{t.everyday}</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t.everydayDesc}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {everydayTiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <Link key={tile.href} href={tile.href} className="group rounded-3xl border border-white/30 bg-white/65 p-5 shadow-lg backdrop-blur transition hover:-translate-y-1 hover:shadow-xl dark:border-white/10 dark:bg-slate-900/65">
                  <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${tile.accent} text-white shadow-lg`}>
                    <Icon size={23} />
                  </div>
                  <h3 className="text-lg font-extrabold">{tile.title[lang]}</h3>
                  <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600 dark:text-slate-300">{tile.description[lang]}</p>
                  <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-red-600 dark:text-red-400">
                    {t.open}<ArrowRight size={16} className="transition group-hover:translate-x-1" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        <section>
          <div className="mb-5">
            <h2 className="text-2xl font-black">{t.practical}</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t.practicalDesc}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {practicalTiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <Link key={tile.href} href={tile.href} className="group rounded-3xl border border-white/30 bg-white/65 p-5 shadow-lg backdrop-blur transition hover:-translate-y-1 hover:shadow-xl dark:border-white/10 dark:bg-slate-900/65">
                  <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${tile.accent} text-white shadow-lg`}>
                    <Icon size={23} />
                  </div>
                  <h3 className="text-lg font-extrabold">{tile.title[lang]}</h3>
                  <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600 dark:text-slate-300">{tile.description[lang]}</p>
                  <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-red-600 dark:text-red-400">
                    {t.open}<ArrowRight size={16} className="transition group-hover:translate-x-1" />
                  </span>
                </Link>
              );
            })}
            <article className="rounded-3xl border border-dashed border-amber-400/60 bg-amber-50/60 p-5 dark:bg-amber-950/20">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg">
                <ChefHat size={23} />
              </div>
              <div className="mb-2 flex items-center gap-2">
                <h3 className="text-lg font-extrabold">{t.kitchen}</h3>
                <span className="rounded-full bg-amber-500/15 px-2 py-1 text-[10px] font-black uppercase tracking-wide text-amber-700 dark:text-amber-300">{t.soon}</span>
              </div>
              <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">{t.kitchenDesc}</p>
            </article>
          </div>
        </section>
      </div>
      <BottomNav />
    </main>
  );
}
