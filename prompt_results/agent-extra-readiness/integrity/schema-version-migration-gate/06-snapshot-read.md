# Stage 6 — Snapshot read

Does every read entry point call the migration/assert gate first?

**What works (`source-verified`).** Normal reads go through `openRunStore`, which migrates/asserts before returning a handle (`run-store.ts:299-304`), and through `readSnapshotImpl` → `parseSnapshotRow`, which re-verifies hash + invariants (`snapshot-storage.ts:361-377,328-350`).

**What is broken/missing (`source-verified`).** `parseSnapshotRow`/`readSnapshotImpl` (`snapshot-storage.ts:328-377`) do not call `readSchemaVersion` or `assertCurrentSchema`; they are exported and re-exported via `src/farmbench/public/persistence.ts`. A caller holding a raw `Database` can read a legacy/future store without the gate. See F3.

**Fix.** Make these helpers module-private or add `assertCurrentSchema(db)` at entry (skippable during migration). See F3 in `findings-and-fixes.md`.
