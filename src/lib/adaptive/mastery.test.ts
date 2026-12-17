import { afterEach, describe, expect, it, vi } from "vitest";
import { getDueWords, loadMastery, updateMastery } from "./mastery";

const STORAGE_KEY = "nur_mastery";
const BACKUP_KEY = "nur_mastery_corrupt_backup_v1";

function setBrowserStorage(values: Record<string, string> = {}) {
  const data = new Map(Object.entries(values));
  const getItem = vi.fn((key: string) => data.get(key) ?? null);
  const setItem = vi.fn((key: string, value: string) => { data.set(key, value); });
  const removeItem = vi.fn((key: string) => { data.delete(key); });
  vi.stubGlobal("window", {});
  vi.stubGlobal("localStorage", { getItem, setItem, removeItem });
  return { data, getItem, setItem, removeItem };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("mastery storage compatibility", () => {
  it("loads valid legacy mastery entries unchanged", () => {
    const entry = {
      wordId: "word-1",
      level: 2,
      nextReviewDate: 123456,
      lastScore: 0.8,
      intervalDays: 2,
    };
    setBrowserStorage({ [STORAGE_KEY]: JSON.stringify({ "word-1": entry }) });

    expect(loadMastery()).toEqual({ "word-1": entry });
  });

  it("backs up malformed JSON instead of throwing", () => {
    const raw = "{broken-json";
    const storage = setBrowserStorage({ [STORAGE_KEY]: raw });

    expect(loadMastery()).toEqual({});
    expect(storage.data.get(BACKUP_KEY)).toBe(raw);
    expect(storage.data.get(STORAGE_KEY)).toBe(raw);
  });

  it("keeps valid entries and backs up a store containing invalid entries", () => {
    const valid = {
      wordId: "word-1",
      level: 1,
      nextReviewDate: 123,
      lastScore: 0.9,
      intervalDays: 1,
    };
    const raw = JSON.stringify({ "word-1": valid, "word-2": { level: "bad" } });
    const storage = setBrowserStorage({ [STORAGE_KEY]: raw });

    expect(loadMastery()).toEqual({ "word-1": valid });
    expect(storage.data.get(BACKUP_KEY)).toBe(raw);
  });

  it("ignores invalid scores and clamps accepted scores to the supported range", () => {
    const storage = setBrowserStorage();
    updateMastery("word-1", Number.NaN);
    expect(storage.data.has(STORAGE_KEY)).toBe(false);

    updateMastery("word-1", 1.5);
    const saved = JSON.parse(storage.data.get(STORAGE_KEY) || "{}");
    expect(saved["word-1"].lastScore).toBe(1);
    expect(saved["word-1"].level).toBe(1);
  });

  it("returns due words only from valid stored entries", () => {
    const entry = {
      wordId: "due-word",
      level: 1,
      nextReviewDate: 1,
      lastScore: 0.5,
      intervalDays: 0,
    };
    setBrowserStorage({ [STORAGE_KEY]: JSON.stringify({ "due-word": entry }) });

    expect(getDueWords()).toEqual(["due-word"]);
  });
});
