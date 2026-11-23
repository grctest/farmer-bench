# Stage 2 — Version read

## Question

Does `readSchemaVersion` return the authoritative `PRAGMA user_version` on every path, and is it consulted wherever a snapshot is read or committed?

## Intended contract (docs)

`lat.md/persistence-formats.md#Snapshot storage module` (line 47): `[[src/farmbench/persistence/snapshot-storage.ts#readSchemaVersion]]` "gates the legacy full scan before migration v5 added watermarks." `lat.md/persistence-formats.md#Migrations module` (line 41): `openRunStore` "applies missing versions transactionally and records the schema version." The section-4 lens asks whether every snapshot read and commit consults `readSchemaVersion` before touching rows.

## What works

- `readSchemaVersion` is a direct `PRAGMA user_version` read: `src/farmbench/persistence/snapshot-storage.ts#readSchemaVersion:25-29` prepares `PRAGMA user_version` through `statementsFor(db)` and returns `row.user_version`. The statement cache (`src/farmbench/persistence/statement-cache.ts#StatementCache.get:26-32`) caches the *statement*, not the value — each `.get()` re-executes the pragma.
- The probe confirmed it is authoritative even after out-of-band mutation: `probe-read-bypass.ts` opened a store at 9, wrote `PRAGMA user_version = 999` through `store.db`, and `readSchemaVersion` returned `999`; then wrote `1` and it returned `1`.
- It has real live callers: `persistLedgerAndEvents` (`snapshot-storage.ts:141`), `migrate` (`run-store.ts:800`), and `assertCurrentSchema` (`run-store.ts:838`).

## What is broken or missing for an AI agent

- **The read paths never call it.** Grep shows the only three in-tree callers above. `readRun` (`run-store.ts:352-385`), `readLatestSnapshot` (`:565-567`), `readSnapshotImpl` (`snapshot-storage.ts:269-285`), `parseSnapshotRow` (`:242-258`), `readSnapshotStates` (`:573-598`) and `scoreRunAtStop` (`:387-458`) contain no `readSchemaVersion` / `assertCurrentSchema` call. They rely entirely on `openRunStore` having gated once at construction.
- **The commit paths never call it either.** `commitPhase` (`:488-511`) → `commitPhaseImpl` (`:1128-1157`) → `writeSnapshotImpl` → `persistLedgerAndEvents` only reads the version for the *watermark* decision; it does not reject an unsupported version. `probe-read-bypass.ts` showed `commitPhase` succeeding at user_version `999` and at `1` on an already-open store.
- **The gate is therefore open-time only, and the escape hatch is public.** `RunStore.db` is part of the interface (`run-store.ts:113`), so any caller can mutate `user_version` through `store.db` and the store keeps reading/committing. Observed: at `999` → `readWhileFuture: "read succeeded"`, `commitWhileFuture: "commit succeeded"`; at `1` → `readWhileLegacy: "read succeeded"`, `commitWhileLegacy: "commit succeeded"`.

## Fix

1. Add `assertSupportedSchema(db)` at the top of every read and write entry point (`readRun`, `readLatestSnapshot`, `readSnapshotStates`, `listSnapshots`, `readOpeningState`, `scoreRunAtStop`, `commitPhase`, `writeSnapshot`, `appendTranscriptEntries`) using the same `readSchemaVersion(db)` vs `MIGRATIONS` tail comparison as `assertCurrentSchema`.
2. Keep a validated version on the `RunStore` handle and re-check it per operation instead of exposing a mutable raw `Database`; if `db` must stay public, reject on a version mismatch at the start of each method.
3. Import and call `assertCurrentSchema` for reads as well as read-only opens, and export it so tests can assert the per-operation gate directly.

## Evidence citations

`src/farmbench/persistence/snapshot-storage.ts#readSchemaVersion:25-29`, `#readSnapshotImpl:269-285`, `#parseSnapshotRow:242-258`; `src/farmbench/persistence/run-store.ts#readRun:352-385`, `#commitPhase:488-511`, `#commitPhaseImpl:1128-1157`, `RunStore.db:113`; `src/farmbench/persistence/statement-cache.ts#StatementCache.get:26-32`; `--seed 1` probe fields `versionAtOpen`, `versionAfterFutureWrite`, `readWhileFuture`, `commitWhileFuture`, `versionAfterLegacyWrite`, `readWhileLegacy`, `commitWhileLegacy`.
