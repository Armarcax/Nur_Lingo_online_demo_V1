import { describe, expect, it } from "vitest";
import { validateProgressSnapshot } from "./snapshot-validator";

const validSnapshot = {
  schemaVersion: 1,
  exportedAt: "2026-12-17T00:00:00.000Z",
  source: "guest-local",
  stores: { rewards: { totalHAYQ: 25 }, dailyXpDate: "2026-12-17" },
  diagnostics: [
    { key: "nur_lingo_seeds_v4", store: "rewards", status: "read" },
    { key: "nur_daily_xp_date", store: "dailyXpDate", status: "raw-string" },
  ],
};

describe("validateProgressSnapshot", () => {
  it("accepts a valid version 1 snapshot without changing values", () => {
    const result = validateProgressSnapshot(validSnapshot);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.snapshot.stores.rewards).toEqual({ totalHAYQ: 25 });
      expect(result.snapshot.stores.dailyXpDate).toBe("2026-12-17");
    }
  });

  it("rejects unsupported versions rather than downgrading them", () => {
    expect(validateProgressSnapshot({ ...validSnapshot, schemaVersion: 2 })).toEqual({
      ok: false,
      reason: "Unsupported snapshot schema version.",
    });
  });

  it("rejects unknown stores to prevent silent partial imports", () => {
    const result = validateProgressSnapshot({
      ...validSnapshot,
      stores: { ...validSnapshot.stores, futureStore: { value: true } },
    });
    expect(result.ok).toBe(false);
  });

  it("rejects non-finite numbers and executable values", () => {
    expect(validateProgressSnapshot({
      ...validSnapshot,
      stores: { rewards: { totalHAYQ: Number.POSITIVE_INFINITY } },
    }).ok).toBe(false);
    expect(validateProgressSnapshot({
      ...validSnapshot,
      stores: { rewards: { value: () => "no" } },
    }).ok).toBe(false);
  });

  it("rejects malformed diagnostics", () => {
    expect(validateProgressSnapshot({
      ...validSnapshot,
      diagnostics: [{ key: "x", store: "not-a-store", status: "read" }],
    }).ok).toBe(false);
  });

  it("rejects diagnostics whose storage key does not belong to the declared store", () => {
    expect(validateProgressSnapshot({
      ...validSnapshot,
      diagnostics: [{ key: "wrong-key", store: "rewards", status: "read" }],
    }).ok).toBe(false);
  });

  it("rejects duplicate diagnostics for the same legacy store", () => {
    expect(validateProgressSnapshot({
      ...validSnapshot,
      diagnostics: [
        ...validSnapshot.diagnostics,
        { key: "nur_lingo_seeds_v4", store: "rewards", status: "missing" },
      ],
    }).ok).toBe(false);
  });
});
