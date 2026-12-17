import { LEGACY_PROGRESS_KEYS, type LegacyProgressStore } from "./legacy-keys";
import type {
  ProgressSnapshotV1,
  SnapshotDiagnostic,
  SnapshotValue,
} from "./snapshot";

export interface StorageReader {
  getItem(key: string): string | null;
}

export interface SnapshotOptions {
  storage?: StorageReader;
  now?: () => Date;
}

/**
 * Read-only extraction of legacy local progress.
 *
 * This function never writes, removes, renames, or normalizes source keys.
 * Values that are valid JSON are parsed; non-JSON values (for example an
 * ISO date saved as a bare string) are retained verbatim as strings.
 */
export function readLegacyProgressSnapshot(
  options: SnapshotOptions = {}
): ProgressSnapshotV1 {
  let storage = options.storage;
  const now = options.now ?? (() => new Date());

  const stores: ProgressSnapshotV1["stores"] = {};
  const diagnostics: SnapshotDiagnostic[] = [];

  if (!storage && typeof window !== "undefined") {
    try {
      storage = window.localStorage;
    } catch {
      // Some browser privacy modes can throw while exposing localStorage.
      storage = undefined;
    }
  }

  if (!storage) {
    for (const [store, key] of Object.entries(LEGACY_PROGRESS_KEYS) as [
      LegacyProgressStore,
      string,
    ][]) {
      diagnostics.push({
        key,
        store,
        status: "read-error",
        message: "Browser storage is unavailable in this environment.",
      });
    }
    return {
      schemaVersion: 1,
      exportedAt: now().toISOString(),
      source: "guest-local",
      stores,
      diagnostics,
    };
  }

  for (const [store, key] of Object.entries(LEGACY_PROGRESS_KEYS) as [
    LegacyProgressStore,
    string,
  ][]) {
    let raw: string | null;

    try {
      raw = storage.getItem(key);
    } catch (error) {
      diagnostics.push({
        key,
        store,
        status: "read-error",
        message: error instanceof Error ? error.message : "Storage read failed.",
      });
      continue;
    }

    if (raw === null) {
      diagnostics.push({ key, store, status: "missing" });
      continue;
    }

    try {
      stores[store] = JSON.parse(raw) as SnapshotValue;
      diagnostics.push({ key, store, status: "read" });
    } catch {
      // Keep non-JSON values intact instead of dropping a user's saved data.
      stores[store] = raw;
      diagnostics.push({
        key,
        store,
        status: "raw-string",
        message: "Value is not JSON; retained verbatim.",
      });
    }
  }

  return {
    schemaVersion: 1,
    exportedAt: now().toISOString(),
    source: "guest-local",
    stores,
    diagnostics,
  };
}
