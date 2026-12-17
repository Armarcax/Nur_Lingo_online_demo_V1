import { describe, expect, it } from "vitest";
import { LEGACY_PROGRESS_KEYS } from "./legacy-keys";
import { readLegacyProgressSnapshot, type StorageReader } from "./legacy-reader";

function makeStorage(values: Record<string, string>): StorageReader {
  return {
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(values, key)
        ? values[key]
        : null;
    },
  };
}

describe("readLegacyProgressSnapshot", () => {
  it("reads legacy values without modifying browser storage", () => {
    const original = {
      [LEGACY_PROGRESS_KEYS.rewards]: JSON.stringify({ hayq: 12, crowns: { w1_l1: 2 } }),
      [LEGACY_PROGRESS_KEYS.dailyXpDate]: "2026-12-17",
    };
    const storage = makeStorage(original);

    const snapshot = readLegacyProgressSnapshot({
      storage,
      now: () => new Date("2026-12-17T00:00:00.000Z"),
    });

    expect(snapshot.schemaVersion).toBe(1);
    expect(snapshot.stores.rewards).toEqual({ hayq: 12, crowns: { w1_l1: 2 } });
    expect(snapshot.stores.dailyXpDate).toBe("2026-12-17");
    expect(snapshot.diagnostics.find((x) => x.store === "dailyXpDate")?.status).toBe("raw-string");
    expect(original[LEGACY_PROGRESS_KEYS.rewards]).toContain('"hayq":12');
    expect(Object.keys(original)).toHaveLength(2);
  });

  it("reports missing keys without inventing values", () => {
    const snapshot = readLegacyProgressSnapshot({
      storage: makeStorage({}),
    });

    expect(Object.keys(snapshot.stores)).toHaveLength(0);
    expect(snapshot.diagnostics.every((x) => x.status === "missing")).toBe(true);
  });

  it("reports storage read errors and continues reading other keys", () => {
    const storage: StorageReader = {
      getItem(key) {
        if (key === LEGACY_PROGRESS_KEYS.rewards) throw new Error("blocked");
        if (key === LEGACY_PROGRESS_KEYS.dailyXp) return "9";
        return null;
      },
    };

    const snapshot = readLegacyProgressSnapshot({ storage });

    expect(snapshot.diagnostics.find((x) => x.store === "rewards")?.status).toBe("read-error");
    expect(snapshot.stores.dailyXp).toBe(9);
  });

  it("does not require window when storage is injected", () => {
    const snapshot = readLegacyProgressSnapshot({
      storage: makeStorage({ [LEGACY_PROGRESS_KEYS.grammarStudied]: '["g1"]' }),
    });

    expect(snapshot.stores.grammarStudied).toEqual(["g1"]);
  });

  it("includes general dictionary history, favorites, and view preferences", () => {
    const snapshot = readLegacyProgressSnapshot({
      storage: makeStorage({
        nurlingo_dictionary_history: '["word-1","word-2"]',
        nurlingo_favorite_words: '["word-2"]',
        nurlingo_view_preferences: '{"viewMode":"grid"}',
      }),
    });

    expect(snapshot.stores.dictionaryHistory).toEqual(["word-1", "word-2"]);
    expect(snapshot.stores.dictionaryFavorites).toEqual(["word-2"]);
    expect(snapshot.stores.dictionaryViewPreferences).toEqual({ viewMode: "grid" });
  });

  it("preserves onboarding, language-pair, and learning-mode preferences", () => {
    const snapshot = readLegacyProgressSnapshot({
      storage: makeStorage({
        [LEGACY_PROGRESS_KEYS.languagePreference]: "hy",
        [LEGACY_PROGRESS_KEYS.languageConfig]: '{"native":"hy","learning":"en","pair":"hy-en","completed":true}',
        [LEGACY_PROGRESS_KEYS.dailyGoalPreference]: "15",
        [LEGACY_PROGRESS_KEYS.onboardingComplete]: "true",
        [LEGACY_PROGRESS_KEYS.learningMode]: "professional",
      }),
    });

    expect(snapshot.stores.languagePreference).toBe("hy");
    expect(snapshot.stores.languageConfig).toEqual({
      native: "hy",
      learning: "en",
      pair: "hy-en",
      completed: true,
    });
    expect(snapshot.stores.dailyGoalPreference).toBe(15);
    expect(snapshot.stores.onboardingComplete).toBe(true);
    expect(snapshot.stores.learningMode).toBe("professional");
  });

  it("preserves the older split language configuration keys", () => {
    const snapshot = readLegacyProgressSnapshot({
      storage: makeStorage({
        [LEGACY_PROGRESS_KEYS.legacyLanguageConfig]: '{"native":"en","learning":"ru"}',
        [LEGACY_PROGRESS_KEYS.legacyNativeLanguage]: "en",
        [LEGACY_PROGRESS_KEYS.legacyLearningLanguage]: "ru",
        [LEGACY_PROGRESS_KEYS.legacyLanguagePair]: "en-ru",
      }),
    });

    expect(snapshot.stores.legacyLanguageConfig).toEqual({
      native: "en",
      learning: "ru",
    });
    expect(snapshot.stores.legacyNativeLanguage).toBe("en");
    expect(snapshot.stores.legacyLearningLanguage).toBe("ru");
    expect(snapshot.stores.legacyLanguagePair).toBe("en-ru");
  });

  it("preserves dictionary manifest and backup but excludes large audio blobs", () => {
    const snapshot = readLegacyProgressSnapshot({
      storage: makeStorage({
        [LEGACY_PROGRESS_KEYS.personalDictionaryManifest]: '{"entries":{"w1":{"hy":"/audio/hy_user/w1.mp3"}}}',
        [LEGACY_PROGRESS_KEYS.personalDictionaryBackup]: '{"version":1,"words":[{"id":"w1"}]}',
        userAudioRecordings: '{"w1":"data:audio/webm;base64,large-audio"}',
        nur_device_id: "device-local-id",
      }),
    });

    expect(snapshot.stores.personalDictionaryManifest).toEqual({
      entries: { w1: { hy: "/audio/hy_user/w1.mp3" } },
    });
    expect(snapshot.stores.personalDictionaryBackup).toEqual({
      version: 1,
      words: [{ id: "w1" }],
    });
    expect(snapshot.stores).not.toHaveProperty("userAudioRecordings");
    expect(snapshot.stores).not.toHaveProperty("nur_device_id");
  });

});
