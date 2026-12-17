import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getMistakes,
  getSessionProgress,
  loadAttemptTracker,
  loadSession,
  type LessonSession,
} from "./session";

function installStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  };
  vi.stubGlobal("window", {});
  vi.stubGlobal("localStorage", storage);
  return { storage, values };
}

afterEach(() => vi.unstubAllGlobals());

const validSession: LessonSession = {
  lessonId: "w1_l1",
  pair: "hy-en",
  stepIndex: 2,
  totalSteps: 5,
  hayqEarned: 10,
  correctCount: 2,
  startedAt: Date.now() - 1_000,
  updatedAt: Date.now(),
};

describe("lesson session storage compatibility", () => {
  it("loads a valid session without changing its language pair or progress", () => {
    installStorage({ nur_lesson_session_v1: JSON.stringify(validSession) });
    expect(loadSession()).toEqual(validSession);
  });

  it("rejects malformed sessions but preserves their original storage value", () => {
    const raw = JSON.stringify({ ...validSession, pair: "hy-fr", stepIndex: 99 });
    const { values } = installStorage({ nur_lesson_session_v1: raw });
    expect(loadSession()).toBeNull();
    expect(values.get("nur_lesson_session_v1")).toBe(raw);
  });

  it("keeps the 24-hour expiry limited to the temporary active session", () => {
    const expired = { ...validSession, updatedAt: Date.now() - 25 * 60 * 60 * 1000 };
    const { values } = installStorage({ nur_lesson_session_v1: JSON.stringify(expired) });
    expect(loadSession()).toBeNull();
    expect(values.has("nur_lesson_session_v1")).toBe(false);
  });

  it("clamps progress to the valid percentage range", () => {
    expect(getSessionProgress({ ...validSession, stepIndex: 9 })).toBe(100);
    expect(getSessionProgress({ ...validSession, stepIndex: -1 })).toBe(0);
    expect(getSessionProgress({ ...validSession, totalSteps: 0 })).toBe(0);
  });

  it("filters malformed mistake records without throwing", () => {
    installStorage({
      nur_lesson_mistakes_v1: JSON.stringify({
        w1_l1: [
          { exerciseId: "e1", exercise: { id: "e1", type: "translate", prompt: { hy: "բարև" } }, attempts: 1, revealed: false },
          { exerciseId: "e2", exercise: null, attempts: 1, revealed: false },
          { exerciseId: "e3", exercise: { id: "different", type: "translate", prompt: {} }, attempts: 1, revealed: false },
        ],
      }),
    });
    expect(getMistakes("w1_l1")).toHaveLength(1);
    expect(getMistakes("w1_l1")[0].exerciseId).toBe("e1");
  });

  it("loads only valid attempt tracker entries", () => {
    installStorage({
      nur_lesson_attempts_v1: JSON.stringify({
        q1: { attempts: 2, maxAttempts: 4, lastAttemptAt: 123 },
        q2: { attempts: -1, maxAttempts: 4 },
        q3: { attempts: 1, maxAttempts: 0 },
      }),
    });
    expect(loadAttemptTracker()).toEqual({
      q1: { attempts: 2, maxAttempts: 4, lastAttemptAt: 123 },
    });
  });
});
