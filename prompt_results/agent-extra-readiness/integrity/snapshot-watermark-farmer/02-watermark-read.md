# Stage 2 — Watermark read

## Question

Does `readWatermarks` return the authoritative committed cursor, and is it the source replay trusts?

## Intended contract (docs)

`lat.md/persistence-formats.md#Snapshot storage module` says `readWatermarks` and `writeWatermarks` "manage append cursors" and that `persistLedgerAndEvents` "appends only records newer than the per-run watermark and rejects any post-commit edit to a ledger posting or event." `lat.md/provenance-integrity.md#Snapshot integrity` says snapshots store a state hash re-verified on every read; `lat.md/persistence.md#Run store` calls the store "the durable audit trail."

## What works

- `readWatermarks(db, runId)` reads `run_meta.posting_watermark` / `event_watermark` directly (`src/farmbench/persistence/snapshot-storage.ts#readWatermarks:103-118`), defaulting to 0 when the `run_meta` row is missing. It is the only reader of those two columns in `src/`.
- Across the persisted 365-day `--seed 1` run, the value read after each commit matched state exactly: final `wm = {postingCount:393, eventCount:3}` and `state.ledger.postings.length = 393`, `state.events.length = 3` (`wmEqualsStateCounts: true`). In the 8-phase probe, every successful `end_phase` left `wm.postingCount === postingLen` (1→2→3→7→8→9).
- Legacy safety is honest: `persistLedgerAndEvents:141` gates on `readSchemaVersion(db) >= 5`, using a full scan (watermarks 0) before migration v5 added the columns.
- Readback integrity is real: `parseSnapshotRow({state_json, state_hash:'deadbeef'})` threw `STATE_HASH_MISMATCH`.

## What is broken or missing for an AI agent

- **`readWatermarks` has exactly one live caller, and replay is not it.** `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents:143` is the sole call site (grep over `src/`). `openReplayCursor` → `readSnapshotStates` (`src/farmbench/persistence/run-store.ts#readSnapshotStates:573-598`) reads `state_snapshot.state_json` ordered by row id, with no watermark in the query. So `readWatermarks` is authoritative only for *what gets inserted into the `ledger`/`events` tables*, not for what replay returns.
- **Those tables have no production reader.** In `src/`, the only `SELECT ... FROM ledger` / `FROM events` statements are the equality guards at `snapshot-storage.ts:158,164` inside `persistLedgerAndEvents` itself. `--seed 1` probe: after `DELETE FROM ledger` and `DELETE FROM events`, replay still returned 7 frames and 7 postings (`replayUnchangedAfterDeletingLedgerEvents: true`). The cursor guards data that tests read but no runtime consumer uses.
- An agent has no tool to call this function (stage 1), so "authoritative" is only true for code holding a raw `Database`.

## Fix

1. Decide one authority: either make replay read the normalized `ledger`/`events` tables bounded by `readWatermarks` (with `SELECT ... ORDER BY` plus explicit gap/duplicate assertions) and route `frameLedgerView` / `frameEventsView` through it, or delete the write-only tables and cursors and amend `lat.md/persistence-formats.md#Snapshot storage module` to state that `state_snapshot.state_json` is the sole replay source.
2. Whichever is chosen, expose the cursor through the `get_replay_status` tool from stage 1 so an agent can observe it.
3. Keep the `STATE_HASH_MISMATCH` path and add a regression asserting replay fails when its declared source is missing rows, not only when a single row's hash is wrong.

## Evidence citations

`src/farmbench/persistence/snapshot-storage.ts#readWatermarks:103`, `#persistLedgerAndEvents:134-198`, `#writeWatermarks:121`, `#parseSnapshotRow:242-258`; `src/farmbench/persistence/run-store.ts#readSnapshotStates:573-598`; `src/farmbench/runner/replay-cursor.ts#openReplayCursor:64`. `--seed 1` probes: `probe-core.out.json` (`parseSnapshotRowTamper`, per-step `wm`), `probe-rollback.out.json` (`inertTables`), `probe-year.out.json` (`wmEqualsStateCounts`). `lat.md/persistence-formats.md#Snapshot storage module`, `lat.md/provenance-integrity.md#Snapshot integrity`.
