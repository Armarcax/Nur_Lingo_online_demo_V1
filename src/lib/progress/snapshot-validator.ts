import { LEGACY_PROGRESS_KEYS, type LegacyProgressStore } from "./legacy-keys";
import type { ProgressSnapshotV1, SnapshotDiagnostic, SnapshotValue } from "./snapshot";

export type SnapshotValidationResult =
  | { ok: true; snapshot: ProgressSnapshotV1 }
  | { ok: false; reason: string };

function isSnapshotValue(value: unknown, depth = 0): value is SnapshotValue {
  if (depth > 40) return false;
  if (value === null || typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return value.every((item) => isSnapshotValue(item, depth + 1));
  if (typeof value === "object") {
    return Object.values(value as Record<string, unknown>).every((item) =>
      isSnapshotValue(item, depth + 1)
    );
  }
  return false;
}

/**
 * Validate an imported backup without touching browser storage.
 * Unknown schema versions and unknown store names are rejected rather than
 * partially imported, so a newer backup cannot be silently downgraded.
 */
export function validateProgressSnapshot(input: unknown): SnapshotValidationResult {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, reason: "Snapshot must be an object." };
  }

  const candidate = input as Record<string, unknown>;
  if (candidate.schemaVersion !== 1) {
    return { ok: false, reason: "Unsupported snapshot schema version." };
  }
  if (typeof candidate.exportedAt !== "string" || !Number.isFinite(Date.parse(candidate.exportedAt))) {
    return { ok: false, reason: "Snapshot export date is invalid." };
  }
  if (candidate.source !== "guest-local") {
    return { ok: false, reason: "Snapshot source is not supported." };
  }
  if (!candidate.stores || typeof candidate.stores !== "object" || Array.isArray(candidate.stores)) {
    return { ok: false, reason: "Snapshot stores must be an object." };
  }
  if (!Array.isArray(candidate.diagnostics)) {
    return { ok: false, reason: "Snapshot diagnostics must be an array." };
  }

  const allowedStores = new Set<string>(Object.keys(LEGACY_PROGRESS_KEYS));
  const rawStores = candidate.stores as Record<string, unknown>;
  for (const [store, value] of Object.entries(rawStores)) {
    if (!allowedStores.has(store)) {
      return { ok: false, reason: `Unknown progress store: ${store}.` };
    }
    if (!isSnapshotValue(value)) {
      return { ok: false, reason: `Invalid value in progress store: ${store}.` };
    }
  }

  const diagnostics: SnapshotDiagnostic[] = [];
  const seenDiagnostics = new Set<LegacyProgressStore>();
  for (const item of candidate.diagnostics) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return { ok: false, reason: "Snapshot contains an invalid diagnostic." };
    }
    const diagnostic = item as Record<string, unknown>;
    if (
      typeof diagnostic.key !== "string" ||
      typeof diagnostic.store !== "string" ||
      !allowedStores.has(diagnostic.store) ||
      diagnostic.key !== LEGACY_PROGRESS_KEYS[diagnostic.store as LegacyProgressStore] ||
      seenDiagnostics.has(diagnostic.store as LegacyProgressStore) ||
      !["missing", "read", "raw-string", "read-error"].includes(String(diagnostic.status)) ||
      (diagnostic.message !== undefined && typeof diagnostic.message !== "string")
    ) {
      return { ok: false, reason: "Snapshot contains an invalid diagnostic." };
    }
    seenDiagnostics.add(diagnostic.store as LegacyProgressStore);
    diagnostics.push({
      key: diagnostic.key,
      store: diagnostic.store as LegacyProgressStore,
      status: diagnostic.status as SnapshotDiagnostic["status"],
      ...(typeof diagnostic.message === "string" ? { message: diagnostic.message } : {}),
    });
  }

  return {
    ok: true,
    snapshot: {
      schemaVersion: 1,
      exportedAt: candidate.exportedAt,
      source: "guest-local",
      stores: rawStores as ProgressSnapshotV1["stores"],
      diagnostics,
    },
  };
}
