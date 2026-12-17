import type { LegacyProgressStore } from "./legacy-keys";

export type SnapshotValue =
  | null
  | boolean
  | number
  | string
  | SnapshotValue[]
  | { [key: string]: SnapshotValue };

export interface ProgressSnapshotV1 {
  schemaVersion: 1;
  exportedAt: string;
  source: "guest-local";
  stores: Partial<Record<LegacyProgressStore, SnapshotValue>>;
  diagnostics: SnapshotDiagnostic[];
}

export interface SnapshotDiagnostic {
  key: string;
  store: LegacyProgressStore;
  status: "missing" | "read" | "raw-string" | "read-error";
  message?: string;
}
