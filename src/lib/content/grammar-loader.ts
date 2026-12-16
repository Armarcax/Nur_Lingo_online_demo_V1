import type {
  GrammarCard,
  GrammarCommonError,
  GrammarExercise,
  GrammarExample,
  GrammarFeedback,
  GrammarItem,
  GrammarMatchItem,
  GrammarOrderItem,
  GrammarPickItem,
  GrammarRule,
  GrammarTextItem,
  GrammarUnit,
  LocalizedText,
  TargetLanguage,
} from "./grammar-types";

type DataObject = Record<string, unknown>;

/**
 * Default learning directions for each target language.
 */
function defaultDirections(targetLanguage: TargetLanguage): string[] {
  switch (targetLanguage) {
    case "hy":
      return ["en-hy", "ru-hy"];

    case "ru":
      return ["hy-ru", "en-ru"];

    case "en":
    default:
      return ["hy-en", "ru-en"];
  }
}

/**
 * Safely converts unknown values to objects.
 */
function object(value: unknown): DataObject {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as DataObject
    : {};
}

/**
 * Safely extracts text.
 */
function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

/**
 * Safely extracts string arrays.
 */
function strings(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter(
      (entry): entry is string => typeof entry === "string"
    );
  }

  if (typeof value === "string") {
    return [value];
  }

  return [];
}

/**
 * Returns the first non-empty value.
 */
function firstValue(...values: unknown[]): unknown {
  return values.find((value) => {
    if (value === undefined || value === null) return false;
    if (typeof value === "string") return value.trim().length > 0;
    return true;
  });
}

/**
 * Normalizes multilingual text.
 */
function localized(value: unknown): LocalizedText {
  if (typeof value === "string") {
    return {
      hy: value,
      ru: value,
      en: value,
    };
  }

  const raw = object(value);

  return {
    ...(typeof raw.hy === "string" ? { hy: raw.hy } : {}),
    ...(typeof raw.ru === "string" ? { ru: raw.ru } : {}),
    ...(typeof raw.en === "string" ? { en: raw.en } : {}),
  };
}

/**
 * Reads multilingual text stored directly in ru/hy/en fields.
 */
function localizedFields(raw: DataObject): LocalizedText {
  return {
    ...(typeof raw.hy === "string" ? { hy: raw.hy } : {}),
    ...(typeof raw.ru === "string" ? { ru: raw.ru } : {}),
    ...(typeof raw.en === "string" ? { en: raw.en } : {}),
  };
}

/**
 * Supports both string and multilingual prompts.
 */
function promptText(value: unknown): string | LocalizedText {
  if (typeof value === "string") {
    return value;
  }

  const raw = object(value);

  if (
    [raw.hy, raw.ru, raw.en].some(
      (entry) => typeof entry === "string"
    )
  ) {
    return localized(raw);
  }

  return text(value);
}

/**
 * Maps a multilingual array into individual localized objectives.
 *
 * Supports:
 * ["Objective 1", "Objective 2"]
 *
 * and:
 * {
 *   ru: ["Цель 1", "Цель 2"],
 *   hy: ["Նպատակ 1", "Նպատակ 2"],
 *   en: ["Objective 1", "Objective 2"]
 * }
 */
function mapObjectives(value: unknown): LocalizedText[] {
  if (Array.isArray(value)) {
    return value.map(localized);
  }

  const raw = object(value);

  const ru = strings(raw.ru);
  const hy = strings(raw.hy);
  const en = strings(raw.en);

  const count = Math.max(ru.length, hy.length, en.length);

  return Array.from({ length: count }, (_, index) => ({
    ...(hy[index] ? { hy: hy[index] } : {}),
    ...(ru[index] ? { ru: ru[index] } : {}),
    ...(en[index] ? { en: en[index] } : {}),
  }));
}

/**
 * Maps exercise feedback.
 */
function feedback(value: unknown): GrammarFeedback | undefined {
  if (!value || typeof value !== "object") {
    if (typeof value === "string") {
      return {
        correct: localized(value),
      };
    }

    return undefined;
  }

  const raw = object(value);
  const legacyOptions = object(raw.byOption);

  const legacyIndexes = Object.keys(legacyOptions)
    .map(Number)
    .filter(Number.isInteger);

  const options = Array.isArray(raw.options)
    ? raw.options.map((entry) =>
        entry == null ? null : localized(entry)
      )
    : legacyIndexes.length
      ? Array.from(
          { length: Math.max(...legacyIndexes) + 1 },
          (_, index) =>
            legacyOptions[index] == null
              ? null
              : localized(legacyOptions[index])
        )
      : undefined;

  const targetedRaw = object(raw.targeted);

  const targeted = Object.keys(targetedRaw).length
    ? Object.fromEntries(
        Object.entries(targetedRaw).map(([key, entry]) => [
          key,
          typeof entry === "string"
            ? entry
            : localized(entry),
        ])
      )
    : undefined;

  return {
    ...(raw.correct
      ? { correct: localized(raw.correct) }
      : {}),
    ...(options ? { options } : {}),
    ...(targeted ? { targeted } : {}),
  };
}

/**
 * Finds the index of a correct answer inside options.
 */
function findCorrectIndex(
  answer: unknown,
  options: string[]
): number {
  if (typeof answer === "number") {
    return Number.isInteger(answer) &&
      answer >= 0 &&
      answer < options.length
      ? answer
      : -1;
  }

  if (typeof answer !== "string") {
    return -1;
  }

  const normalizedAnswer = answer.trim().toLowerCase();

  return options.findIndex(
    (option) =>
      option.trim().toLowerCase() === normalizedAnswer
  );
}

/**
 * Maps an individual exercise item.
 */
function mapItem(
  value: unknown,
  type: string,
  index: number
): GrammarItem | null {
  const raw = object(value);

  const id = text(raw.id, `item-${index + 1}`);

  const itemFeedback = feedback(
    firstValue(raw.feedback, raw.explanation)
  );

  const prompt = promptText(
    firstValue(
      raw.stem,
      raw.prompt,
      raw.question,
      raw.s,
      raw.p
    )
  );

  if (type === "pick") {
    const options = strings(
      raw.options ?? raw.o ?? raw.opts
    );

    const correctIndex =
      typeof raw.correctIndex === "number"
        ? raw.correctIndex
        : typeof raw.a === "number"
          ? raw.a
          : findCorrectIndex(raw.answer, options);

    if (
      !options.length ||
      correctIndex < 0 ||
      correctIndex >= options.length
    ) {
      return null;
    }

    const item: GrammarPickItem = {
      id,
      prompt,
      options,
      correctIndex,
      feedback: itemFeedback,
    };

    return item;
  }

  if (type === "match") {
    const answer = text(raw.answer);

    if (!answer) {
      return null;
    }

    const item: GrammarMatchItem = {
      id,
      prompt,
      answer,
      feedback: itemFeedback,
    };

    return item;
  }

  if (type === "order") {
    const words = strings(raw.words ?? raw.w);
    const accepted = strings(raw.accepted ?? raw.a);

    if (!words.length || !accepted.length) {
      return null;
    }

    const item: GrammarOrderItem = {
      id,
      words,
      accepted,
      feedback: itemFeedback,
    };

    return item;
  }

  if (["gap", "write", "fix"].includes(type)) {
    const accepted = strings(
      raw.accepted ?? raw.a ?? raw.answer
    );

    if (!accepted.length) {
      return null;
    }

    const item: GrammarTextItem = {
      id,
      prompt,
      accepted,
      exact:
        typeof raw.exact === "boolean"
          ? raw.exact
          : undefined,
      feedback: itemFeedback,
    };

    return item;
  }

  return null;
}

/**
 * Maps an exercise.
 *
 * Supports both modern items[] and legacy question/options/answer formats.
 */
function mapExercise(
  value: unknown,
  index: number
): GrammarExercise | null {
  const raw = object(value);

  const rawType = text(raw.type).toLowerCase();

  const supported = [
    "pick",
    "gap",
    "write",
    "order",
    "fix",
    "match",
  ].includes(rawType);

  let itemsRaw = Array.isArray(raw.items)
    ? raw.items
    : [];

  /**
   * Legacy format:
   *
   * {
   *   type: "pick",
   *   question: "...",
   *   options: ["A", "B"],
   *   answer: "A"
   * }
   *
   * Convert the exercise itself into one item.
   */
  if (
    itemsRaw.length === 0 &&
    supported &&
    (
      raw.question !== undefined ||
      raw.prompt !== undefined ||
      raw.options !== undefined
    )
  ) {
    itemsRaw = [
      {
        id: `${text(raw.id, `task-${index + 1}`)}-item-1`,
        question: firstValue(raw.question, raw.prompt),
        prompt: raw.prompt,
        options: raw.options,
        answer: raw.answer,
        correctIndex: raw.correctIndex,
        accepted: raw.accepted,
        words: raw.words,
        feedback: firstValue(raw.feedback, raw.explanation),
        exact: raw.exact,
      },
    ];
  }

  const items = itemsRaw
    .map((item, itemIndex) =>
      mapItem(item, rawType, itemIndex)
    )
    .filter(
      (item): item is GrammarItem => item !== null
    );

  if (!items.length && supported) {
    return null;
  }

  return {
    id: text(raw.id, `task-${index + 1}`),

    type: supported
      ? rawType as GrammarExercise["type"]
      : "unsupported",

    order:
      typeof raw.order === "number"
        ? raw.order
        : index + 1,

    difficulty:
      typeof raw.difficulty === "number" ||
      typeof raw.difficulty === "string"
        ? raw.difficulty
        : undefined,

    cardIds: strings(raw.cardIds),

    shuffleOptions: raw.shuffleOptions === true,

    exact: raw.exact === true,

    instruction: localized(
      firstValue(
        raw.instructions,
        raw.instruction,
        raw.question
      )
    ),

    example: text(raw.example),

    box: strings(raw.box),

    options: strings(raw.options),

    unusedOptionFeedback: raw.unusedOptionFeedback
      ? localized(raw.unusedOptionFeedback)
      : undefined,

    items,
  };
}

/**
 * Maps a grammar unit.
 *
 * Supports:
 * - unitNumber / lessonNumber
 * - explanation / description
 * - learningObjectives / objectives
 * - cefr / cefrLevel
 */
function mapUnit(
  value: unknown,
  targetLanguage: TargetLanguage
): GrammarUnit | null {
  const raw = object(value);

  const unitNumber =
    typeof raw.unitNumber === "number"
      ? raw.unitNumber
      : typeof raw.lessonNumber === "number"
        ? raw.lessonNumber
        : null;

  if (
    typeof raw.id !== "string" ||
    unitNumber === null
  ) {
    return null;
  }

  /**
   * Cards
   *
   * Modern:
   * title / body / kind
   *
   * Legacy:
   * front / back / type
   */
  const cards = (
    Array.isArray(raw.cards) ? raw.cards : []
  )
    .map((entry, index): GrammarCard | null => {
      const card = object(entry);

      if (typeof card.id !== "string") {
        return null;
      }

      return {
        id: card.id,

        kind: text(
          firstValue(card.kind, card.type),
          "rule"
        ),

        order:
          typeof card.order === "number"
            ? card.order
            : index + 1,

        title: localized(
          firstValue(card.title, card.front)
        ),

        body: localized(
          firstValue(card.body, card.back)
        ),

        formula:
          text(card.formula) || undefined,

        targetText:
          text(card.targetText) || undefined,

        example:
          text(card.example) || undefined,
      };
    })
    .filter(
      (entry): entry is GrammarCard => entry !== null
    )
    .sort(
      (a, b) => (a.order ?? 0) - (b.order ?? 0)
    );

  /**
   * Rules
   *
   * Supports:
   * statement
   * title + explanation
   * title + ru/hy/en
   */
  const rules = (
    Array.isArray(raw.rules) ? raw.rules : []
  ).map((entry, index): GrammarRule => {
    const rule = object(entry);

    const statement = firstValue(
      rule.statement,
      rule.explanation,
      localizedFields(rule)
    );

    return {
      id: text(rule.id, `rule-${index + 1}`),

      formula:
        text(rule.formula) || undefined,

      statement: localized(statement),

      targetText:
        text(rule.targetText) || undefined,
    };
  });

  /**
   * Examples
   *
   * Supports:
   * targetText + translation
   * ru + hy + en
   */
  const examples = (
    Array.isArray(raw.examples) ? raw.examples : []
  ).map((entry, index): GrammarExample => {
    const example = object(entry);

    const translations = localizedFields(example);

    const targetText = text(
      firstValue(
        example.targetText,
        translations[targetLanguage],
        example.ru,
        example.hy,
        example.en
      )
    );

    const translation: LocalizedText = {
      ...(translations.hy && targetLanguage !== "hy"
        ? { hy: translations.hy }
        : {}),
      ...(translations.ru && targetLanguage !== "ru"
        ? { ru: translations.ru }
        : {}),
      ...(translations.en && targetLanguage !== "en"
        ? { en: translations.en }
        : {}),
    };

    const explicitTranslation = localized(example.translation);

    return {
      id: text(
        example.id,
        `example-${index + 1}`
      ),

      targetText,

      translation: {
        ...translation,
        ...explicitTranslation,
      },
    };
  });

  /**
   * Common errors
   */
  const commonErrors = (
    Array.isArray(raw.commonErrors)
      ? raw.commonErrors
      : []
  ).map((entry, index): GrammarCommonError => {
    const error = object(entry);

    return {
      id: text(
        error.id,
        `error-${index + 1}`
      ),

      wrong: text(error.wrong),

      correct: text(error.correct),

      explanation: localized(error.explanation),
    };
  });

  /**
   * Exercises / Tasks
   */
  const exerciseSource = Array.isArray(raw.exercises)
    ? raw.exercises
    : raw.tasks;

  const exercises = (
    Array.isArray(exerciseSource)
      ? exerciseSource
      : []
  )
    .map((entry, index) =>
      mapExercise(entry, index)
    )
    .filter(
      (entry): entry is GrammarExercise => entry !== null
    )
    .sort(
      (a, b) => (a.order ?? 0) - (b.order ?? 0)
    );

  /**
   * Learning objectives
   */
  const objectives = mapObjectives(
    firstValue(
      raw.learningObjectives,
      raw.objectives
    )
  );

  /**
   * Review cards
   *
   * Modern:
   * prompt / answer
   *
   * Legacy:
   * front / back
   */
  const reviewCards = (
    Array.isArray(raw.reviewCards) ? raw.reviewCards : []
  ).map((entry, index) => {
    const review = object(entry);

    return {
      id: text(
        review.id,
        `review-${index + 1}`
      ),

      type: text(review.type, "recall"),

      prompt: localized(
        firstValue(review.prompt, review.front)
      ),

      answer: text(
        firstValue(review.answer, review.back)
      ),
    };
  });

  /**
   * Supported learning directions
   */
  const directions = strings(
    raw.supportedDirections
  );

  /**
   * Explanation / Description
   */
  const explanation = localized(
    firstValue(
      raw.explanation,
      raw.description
    )
  );

  /**
   * CEFR
   */
  const cefr = text(
    firstValue(raw.cefr, raw.cefrLevel)
  );

  return {
    id: raw.id,

    bookId:
      text(raw.bookId) || undefined,

    targetLanguage,

    supportedDirections: directions.length
      ? directions
      : defaultDirections(targetLanguage),

    cefr: cefr || null,

    level: raw.level
      ? localized(raw.level)
      : undefined,

    sectionId:
      text(raw.sectionId) || undefined,

    section: raw.section
      ? localized(raw.section)
      : undefined,

    unitNumber,

    title: localized(raw.title),

    explanation,

    learningObjectives: objectives,

    rules,

    examples,

    commonErrors,

    cards,

    exercises,

    reviewCards,

    needsReview: raw.needsReview === true,
  };
}

/**
 * Normalizes all units.
 */
function normalizeUnits(
  raw: unknown,
  targetLanguage: TargetLanguage
): GrammarUnit[] {
  const data = Array.isArray(raw)
    ? raw
    : Array.isArray(object(raw).units)
      ? object(raw).units as unknown[]
      : [raw];

  const selected = new Map<string, GrammarUnit>();
  const duplicates = new Set<string>();

  for (const entry of data) {
    const unit = mapUnit(entry, targetLanguage);

    if (!unit) {
      continue;
    }

    if (selected.has(unit.id)) {
      duplicates.add(unit.id);
    }

    selected.set(unit.id, unit);
  }

  if (
    duplicates.size &&
    process.env.NODE_ENV !== "production"
  ) {
    console.warn(
      "Duplicate grammar unit IDs found; using the last record for each ID:",
      [...duplicates]
    );
  }

  return [...selected.values()];
}

/**
 * Loads grammar data according to the selected learning language.
 *
 * English:  grammer-en.json
 * Armenian: grammer-hy.json
 * Russian:  grammer-ru.json
 */
export async function loadGrammarUnits(
  targetLanguage: TargetLanguage = "en"
): Promise<GrammarUnit[]> {
  try {
    let mod;

    switch (targetLanguage) {
      case "hy":
        mod = await import(
          "@/lib/content/grammer-hy.json"
        );
        break;

      case "ru":
        mod = await import(
          "@/lib/content/grammer-ru.json"
        );
        break;

      case "en":
      default:
        mod = await import(
          "@/lib/content/grammer-en.json"
        );
        break;
    }

    const raw = mod.default ?? mod;

    const units = normalizeUnits(
      raw,
      targetLanguage
    );

    if (process.env.NODE_ENV !== "production") {
      console.info(
        `[Grammar] Loaded ${units.length} ${targetLanguage.toUpperCase()} units`
      );
    }

    return units;
  } catch (error) {
    console.error(
      `[Grammar] Failed to load ${targetLanguage} grammar:`,
      error
    );

    return [];
  }
}

/**
 * Returns exercises belonging to a grammar unit.
 */
export function getUnitExercises(
  unit: GrammarUnit
): GrammarExercise[] {
  return unit.exercises;
}
