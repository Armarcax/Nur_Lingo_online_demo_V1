// src/components/BottomNav.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useI18n } from "@/hooks/useI18n";
import type { LucideIcon } from "lucide-react";
import {
  Home,
  GraduationCap,
  BookOpen,
  Sparkles,
  Menu,
  X,
  ChevronRight,
  Car,
  ShieldAlert,
  Flower2,
  Languages,
  FileText,
  Headphones,
  Users,
  LayoutGrid,
  Activity,
} from "lucide-react";

interface NavTab {
  href: string;
  labelKey: string;
  fallbackLabel: string;
  icon: LucideIcon;
}

interface DrawerItem {
  href: string;
  labelKey: string;
  fallbackLabel: string;
  descriptionKey: string;
  fallbackDescription: string;
  icon: LucideIcon;
  badgeKey?: string;
  fallbackBadge?: string;
  color: string;
}

interface DrawerGroup {
  titleKey: string;
  fallbackTitle: string;
  items: DrawerItem[];
}

interface BottomNavProps {
  showProfile?: boolean;
}

// Pages where only Home + More are shown (reduced mode).
const REDUCED_NAV_PATHS = [
  "/world/qaghaqpashtpanutyun",
  "/drive-test",
  "/grammar",
  "/reading",
  "/learn/alphabet",
];

function isReducedNav(pathname: string | null): boolean {
  if (!pathname) return false;
  return REDUCED_NAV_PATHS.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/")
  );
}

export default function BottomNav({ showProfile = false }: BottomNavProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useI18n();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const wasDrawerOpenRef = useRef(false);

  // Անվտանգ թարգմանություն՝ fallback տարբերակով
  const safeT = (key: string, fallback: string): string => {
    const val = t(key);
    return !val || val === key ? fallback : val;
  };

  // Փակել Drawer-ը էջափոխության ժամանակ
  useEffect(() => {
    setIsDrawerOpen(false);
  }, [pathname]);

  // Drawer-ի ստեղնաշարային և ֆոկուսի կառավարում
  useEffect(() => {
    if (!isDrawerOpen) {
      if (wasDrawerOpenRef.current) {
        menuButtonRef.current?.focus();
      }

      wasDrawerOpenRef.current = false;
      return;
    }

    wasDrawerOpenRef.current = true;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 100);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setIsDrawerOpen(false);
        return;
      }

      if (e.key !== "Tab") return;

      const drawer = drawerRef.current;
      if (!drawer) return;

      const focusableElements = drawer.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (!firstElement || !lastElement) {
        e.preventDefault();
        drawer.focus();
        return;
      }

      if (e.shiftKey) {
        if (
          document.activeElement === firstElement ||
          !drawer.contains(document.activeElement)
        ) {
          e.preventDefault();
          lastElement.focus();
        }
      } else {
        if (
          document.activeElement === lastElement ||
          !drawer.contains(document.activeElement)
        ) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isDrawerOpen]);

  // 4 հիմնական կոճակները ներքևի վահանակում
  const primaryTabs: NavTab[] = [
    {
      href: "/",
      labelKey: "BottomNav_home",
      fallbackLabel: "Գլխավոր",
      icon: Home,
    },
    pathname?.startsWith("/world")
      ? {
          href: "/curriculum",
          labelKey: "BottomNav_curriculum",
          fallbackLabel: "Ծրագիր",
          icon: LayoutGrid,
        }
      : {
          href: "/learn",
          labelKey: "BottomNav_learn",
          fallbackLabel: "Դասեր",
          icon: GraduationCap,
        },
    {
      href: "/dictionary",
      labelKey: "BottomNav_dict",
      fallbackLabel: "Բառարան",
      icon: BookOpen,
    },
    {
      href: "/dialogues",
      labelKey: "BottomNav_dial_",
      fallbackLabel: "Զրույց",
      icon: Sparkles,
    },
  ];

  // Reduced mode: only Home
  const reducedNav = isReducedNav(pathname);
  const visibleTabs: NavTab[] = reducedNav
    ? primaryTabs.filter((tab) => tab.href === "/")
    : primaryTabs;

  // Բոլոր բաժինները՝ խմբավորված Drawer-ի մեջ
  const drawerGroups: DrawerGroup[] = [
    {
      titleKey: "BottomNav_group_learning",
      fallbackTitle: "Ուսուցում",
      items: [
        {
          href: "/curriculum",
          labelKey: "BottomNav_curriculum",
          fallbackLabel: "Ուսումնական ծրագիր",
          descriptionKey: "BottomNav_curriculum_desc",
          fallbackDescription: "Թեմաների ամբողջական կառուցվածք",
          icon: LayoutGrid,
          color: "from-blue-500 to-indigo-500",
        },
        {
          href: "/grammar",
          labelKey: "BottomNav_grammar",
          fallbackLabel: "Քերականություն",
          descriptionKey: "BottomNav_grammar_desc",
          fallbackDescription: "Անգլերենի քերականական դասեր և վարժություններ",
          icon: BookOpen,
          color: "from-red-500 to-amber-500",
        },
        {
          href: "/learn/alphabet",
          labelKey: "BottomNav_alphabet",
          fallbackLabel: "Այբուբեն",
          descriptionKey: "BottomNav_alphabet_desc",
          fallbackDescription: "Տառեր, հնչյուններ և գրելաձևեր",
          icon: Languages,
          color: "from-emerald-500 to-teal-500",
        },
        {
          href: "/reading",
          labelKey: "BottomNav_reading",
          fallbackLabel: "Ընթերցանություն",
          descriptionKey: "BottomNav_reading_desc",
          fallbackDescription: "Տեքստեր և ընթերցանության հմտություններ",
          icon: FileText,
          color: "from-purple-500 to-pink-500",
        },
      ],
    },
    {
      titleKey: "BottomNav_group_vocabulary",
      fallbackTitle: "Բառապաշար և հմտություններ",
      items: [
        {
          href: "/user-dictionary",
          labelKey: "BottomNav_user_dictionary",
          fallbackLabel: "Իմ բառարանը",
          descriptionKey: "BottomNav_user_dictionary_desc",
          fallbackDescription: "Անհատական պահված բառեր և կրկնություն",
          icon: Users,
          color: "from-teal-500 to-cyan-500",
        },
        {
          href: "/vocab-audio",
          labelKey: "BottomNav_vocab_audio",
          fallbackLabel: "Բառապաշար աուդիոյով",
          descriptionKey: "BottomNav_vocab_audio_desc",
          fallbackDescription: "Արտասանություն և ունկնդրում",
          icon: Headphones,
          color: "from-rose-500 to-red-500",
        },
      ],
    },
    {
      titleKey: "BottomNav_group_worlds",
      fallbackTitle: "Հատուկ բաժիններ",
      items: [
        {
          href: "/world",
          labelKey: "BottomNav_world",
          fallbackLabel: "Լեզվի աշխարհ",
          descriptionKey: "BottomNav_world_desc",
          fallbackDescription: "Ուսուցման աշխարհների ընդհանուր քարտեզ",
          icon: Languages,
          color: "from-blue-600 to-cyan-500",
        },
        {
          href: "/world/qaghaqpashtpanutyun",
          labelKey: "BottomNav_civil_defense",
          fallbackLabel: "Քաղաքացիական պաշտպանություն",
          descriptionKey: "BottomNav_civil_defense_desc",
          fallbackDescription: "Արտակարգ իրավիճակներ և ուսումնական թեստեր",
          icon: ShieldAlert,
          badgeKey: "BottomNav_badge_special",
          fallbackBadge: "Հատուկ",
          color: "from-red-600 to-orange-600",
        },
        {
          href: "/drive-test",
          labelKey: "BottomNav_drive_test",
          fallbackLabel: "Վարորդական թեստեր",
          descriptionKey: "BottomNav_drive_test_desc",
          fallbackDescription: "Ճանապարհային երթևեկության կանոններ և թեստեր",
          icon: Car,
          badgeKey: "BottomNav_badge_tests",
          fallbackBadge: "Թեստեր",
          color: "from-amber-600 to-yellow-500",
        },
        {
          href: "/garden",
          labelKey: "BottomNav_garden",
          fallbackLabel: "NUR Այգի",
          descriptionKey: "BottomNav_garden_desc",
          fallbackDescription: "Գիտելիքի ծառեր և խաղայնացում",
          icon: Flower2,
          badgeKey: "BottomNav_badge_hayq",
          fallbackBadge: "HAYQ",
          color: "from-emerald-600 to-green-500",
        },
      ],
    },
    {
      titleKey: "BottomNav_group_tools",
      fallbackTitle: "Գործիքներ",
      items: [
        {
          href: "/diagnose",
          labelKey: "BottomNav_diagnose",
          fallbackLabel: "Համակարգի ախտորոշում",
          descriptionKey: "BottomNav_diagnose_desc",
          fallbackDescription: "Աուդիոյի, տվյալների և ցանցի ստուգում",
          icon: Activity,
          color: "from-slate-600 to-gray-500",
        },
      ],
    },
  ];

  // Ակտիվ էջի որոշում
  const isActive = (href: string) => {
    if (!pathname) return false;
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(href + "/");
  };

  // Արդյոք ակտիվ է «Ավելին» բաժինը
  const isMoreActive = () => {
    if (!pathname) return false;

    const isPrimary = primaryTabs.some(
      (tab) =>
        tab.href === pathname ||
        (tab.href !== "/" && pathname.startsWith(tab.href + "/"))
    );

    return !isPrimary;
  };

  // Նավիգացիա
  const handleNavigate = (href: string) => {
    setIsDrawerOpen(false);
    router.push(href);
  };

  return (
    <>
      {/* ՆԵՐՔԵՎԻ ՆԱՎԻԳԱՑԻԱ */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 pointer-events-none"
        aria-label="Main navigation"
      >
        <div className="relative mx-3 mb-3 md:mx-auto md:max-w-xl pointer-events-auto">
          <div className="rounded-2xl px-2 py-2 shadow-2xl border border-white/20 dark:border-white/10 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl">
            <div className="flex items-center justify-around gap-1">
              {visibleTabs.map((tab) => {
                const active = isActive(tab.href);
                const Icon = tab.icon;
                const label = safeT(tab.labelKey, tab.fallbackLabel);

                return (
                  <button
                    key={tab.href}
                    type="button"
                    onClick={() => handleNavigate(tab.href)}
                    className={`relative flex-1 flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all duration-200 min-w-0 min-h-[48px] ${
                      active
                        ? "bg-red-500/10 dark:bg-red-500/20 text-red-600 dark:text-red-400"
                        : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5"
                    }`}
                    aria-label={label}
                    aria-current={active ? "page" : undefined}
                  >
                    <motion.div
                      animate={{
                        scale: active ? 1.1 : 1,
                        y: active ? -1 : 0,
                      }}
                      transition={{
                        type: "spring",
                        stiffness: 400,
                        damping: 25,
                      }}
                    >
                      <Icon size={20} strokeWidth={active ? 2.5 : 2} />
                    </motion.div>

                    <span
                      className={`text-[10px] font-bold tracking-tight mt-0.5 whitespace-nowrap truncate max-w-full ${
                        active
                          ? "text-red-600 dark:text-red-400"
                          : "text-gray-500 dark:text-gray-400"
                      }`}
                    >
                      {label}
                    </span>

                    {active && (
                      <motion.div
                        layoutId="activeBottomIndicator"
                        className="absolute bottom-1 w-1 h-1 rounded-full bg-red-600 dark:bg-red-400"
                      />
                    )}
                  </button>
                );
              })}

              {/* ՄԵՆՅՈՒ / ԱՎԵԼԻՆ */}
              <button
                type="button"
                ref={menuButtonRef}
                aria-expanded={isDrawerOpen}
                aria-controls="nur-navigation-drawer"
                onClick={() => setIsDrawerOpen(true)}
                className={`relative flex-1 flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all duration-200 min-w-0 min-h-[48px] ${
                  isDrawerOpen || isMoreActive()
                    ? "bg-red-500/10 dark:bg-red-500/20 text-red-600 dark:text-red-400"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5"
                }`}
                aria-label={safeT("BottomNav_menu", "Մենյու")}
              >
                <motion.div
                  animate={{
                    scale: isDrawerOpen || isMoreActive() ? 1.1 : 1,
                    y: isDrawerOpen || isMoreActive() ? -1 : 0,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 400,
                    damping: 25,
                  }}
                >
                  <Menu
                    size={20}
                    strokeWidth={isDrawerOpen || isMoreActive() ? 2.5 : 2}
                  />
                </motion.div>

                <span
                  className={`text-[10px] font-bold tracking-tight mt-0.5 whitespace-nowrap truncate max-w-full ${
                    isDrawerOpen || isMoreActive()
                      ? "text-red-600 dark:text-red-400"
                      : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  {safeT("BottomNav_more", "Ավելին")}
                </span>

                {(isDrawerOpen || isMoreActive()) && (
                  <div className="absolute bottom-1 w-1 h-1 rounded-full bg-red-600 dark:bg-red-400" />
                )}
              </button>
            </div>
          </div>

          {/* Glow Effect */}
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-3/4 h-6 bg-gradient-to-r from-red-500/20 via-red-400/20 to-red-500/20 dark:from-red-500/10 dark:via-red-400/10 dark:to-red-500/10 blur-2xl pointer-events-none -z-10" />
        </div>
      </nav>

      {/* FULL NAVIGATION DRAWER */}
      <AnimatePresence>
        {isDrawerOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDrawerOpen(false)}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              aria-hidden="true"
            />

            {/* Drawer Panel */}
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{
                type: "spring",
                damping: 28,
                stiffness: 280,
              }}
              className="relative w-full max-w-md h-full bg-white/95 dark:bg-gray-950/95 backdrop-blur-2xl shadow-2xl border-l border-white/20 dark:border-white/10 flex flex-col z-10"
              role="dialog"
              aria-modal="true"
              aria-labelledby="nur-drawer-title"
              ref={drawerRef}
              id="nur-navigation-drawer"
              tabIndex={-1}
            >
              {/* Header */}
              <div className="p-4 sm:p-5 border-b border-gray-200/80 dark:border-gray-800/80 flex items-center justify-between">
                <div>
                  <h2
                    id="nur-drawer-title"
                    className="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2"
                  >
                    <span className="text-red-500 font-extrabold">NUR</span>{" "}
                    Lingo
                  </h2>

                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {safeT(
                      "BottomNav_drawer_subtitle",
                      "Հարթակի բոլոր բաժինները"
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  ref={closeButtonRef}
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-2 rounded-xl text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                  aria-label={safeT("BottomNav_close", "Փակել")}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6">
                {drawerGroups.map((group) => (
                  <div
                    key={group.titleKey}
                    className="space-y-2.5"
                  >
                    <h3 className="text-xs font-black uppercase tracking-wider text-gray-400 dark:text-gray-500 px-1">
                      {safeT(group.titleKey, group.fallbackTitle)}
                    </h3>

                    <div className="space-y-1.5">
                      {group.items.map((item) => {
                        const active = isActive(item.href);
                        const Icon = item.icon;

                        return (
                          <button
                            key={item.href}
                            type="button"
                            onClick={() => handleNavigate(item.href)}
                            className={`w-full group flex items-center gap-3.5 p-3 rounded-2xl transition-all duration-200 text-left ${
                              active
                                ? "bg-red-500/10 dark:bg-red-500/20 border border-red-500/30"
                                : "bg-white/40 dark:bg-white/5 border border-white/40 dark:border-white/5 hover:bg-white/70 dark:hover:bg-white/10 hover:border-gray-300 dark:hover:border-gray-700"
                            }`}
                            aria-current={active ? "page" : undefined}
                          >
                            <div
                              className={`w-10 h-10 rounded-xl bg-gradient-to-br ${item.color} flex items-center justify-center text-white shadow-md flex-shrink-0 group-hover:scale-105 transition-transform`}
                            >
                              <Icon size={20} />
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`text-sm font-bold truncate ${
                                    active
                                      ? "text-red-600 dark:text-red-400"
                                      : "text-gray-900 dark:text-white"
                                  }`}
                                >
                                  {safeT(item.labelKey, item.fallbackLabel)}
                                </span>

                                {item.badgeKey && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-500/10 dark:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/20">
                                    {safeT(
                                      item.badgeKey,
                                      item.fallbackBadge || ""
                                    )}
                                  </span>
                                )}
                              </div>

                              <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
                                {safeT(
                                  item.descriptionKey,
                                  item.fallbackDescription
                                )}
                              </p>
                            </div>

                            <ChevronRight
                              size={16}
                              className={`text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-200 group-hover:translate-x-0.5 transition-all flex-shrink-0 ${
                                active ? "text-red-500" : ""
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Footer */}
              <div className="p-4 border-t border-gray-200/80 dark:border-gray-800/80 bg-gray-50/50 dark:bg-gray-900/50">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>NUR Lingo v3.3</span>
                  <span className="font-semibold text-red-500">Hayq AI</span>
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

export function BottomNavWithSafeArea(props: BottomNavProps) {
  return (
    <div className="pb-20 md:pb-0">
      <BottomNav {...props} />
    </div>
  );
}