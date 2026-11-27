# Stage 6 — Snapshot read

**Design claim.** The prompt asks whether every read entry point calls the migration/assert gate before reading a snapshot.

**Source-verified enforcement point.** The gate is at **handle creation**, not at each read call: `openRunStore` (`run-store.ts:275-316`) calls `migrate` (writable, `:303`) or `assertCurrentSchema` (read-only, `:299`) before returning the store object. Every subsequent read method on that object (`readRun:355`, `readLatestSnapshot:568`, `readSnapshotStates:582`, `readOpeningState:480`, `readLedgerEvidence:571`, `readEventEvidence:574`, `listSnapshots:609`, `readDayLogs`) is a closure over the migrated DB, so no read can occur on an unmigrated or future store through the public API.

**Secondary validation.** `parseSnapshotRow` (`snapshot-storage.ts:328-350`) re-verifies `state_hash` and `assertStateInvariants` on every snapshot row, including `readOpeningStateImpl` (`run-store.ts:887`). `listSnapshotsImpl` (`:1085-1134`) throws on incomplete v7 clock metadata (`year_index`/`day`/`phase`/`state_hash` null, `:1113-1122`), which catches a partially migrated store.

**What works.** All public read entry points are gated; `tests/unit/persistence/run-store.test.ts:295-317` source-specifies that a readonly handle cannot migrate a legacy store; `run-store.test.ts:282-293` covers future rejection.

**What is broken/missing.** `readSchemaVersion` is not called inside `readSnapshotImpl`/`parseSnapshotRow` themselves, so a caller holding a raw `Database` and invoking `snapshot-storage.ts` helpers directly bypasses the gate. These helpers are exported (and re-exported through `public/persistence.ts`), so the bypass is API-reachable. Also, the `state.schemaVersion === 1` invariant (`invariants.ts:105-106`) is a state-envelope check, not a store-version check — it cannot substitute for the gate.

**Fix.** Make the low-level snapshot helpers private, or add an explicit `assertCurrentSchema(db)` call in `parseSnapshotRow`/`readSnapshotImpl` that is skipped only while `migrate` is running.

**Evidence class:** source-verified. No runtime probe run.
