# Stage 6 — Tamper evidence

## Question

Does an altered row fail integrity verification rather than being silently accepted?

## Intended contract (docs)

`lat.md/provenance-integrity.md#Provenance and integrity:3-5` says "Every publication claim can be re-derived from bytes, so tampering and silent drift fail checks." `lat.md/persistence-formats.md#Persisted JSON:19-23` says persisted payloads are parsed and validated before use. `lat.md/validity.md` treats integrity as evidence-driven, never heuristic.

## What works

- **Snapshot rows are tamper-evident.** `persistence.ts` rewrote a committed `state_snapshot.state_json`; both `readLatestSnapshot` and `readSnapshotStates` threw `PersistedDataError` with code `STATE_HASH_MISMATCH`. `parseSnapshotRow:249-256` recomputes the canonical SHA-256 and compares to the stored `state_hash`. The failure blocks the read — it is not a log line. See stage 3.
- **Opening state is covered too.** `readOpeningStateImpl:867-879` calls `parseSnapshotRow`, so `scoreRunAtStop:405-418` cannot score from a tampered opening snapshot.
- **Full-season valid rows verify.** `replay-check.ts: frameHashesMatch:true` across 8 retained frames ending at tick 1460.

## What is broken or missing for an AI agent

- **Ledger row tamper is silently accepted — Critical.** `persistence.ts` executed `UPDATE ledger SET payload_json='{"tampered":true}'` on committed `POST-000001` and then observed `afterLedgerTamper = {readRunThrew:null, replayThrew:null, isPersistedDataError:false}`. `readRun` reads only `state_snapshot`; `readSnapshotStates` verifies only `state_json`/`state_hash`. The tampered normalized row is never read or hashed by any public method.
- **Event row tamper is silently accepted.** `events-guard.ts` did the same to a committed `events.payload_json` and observed `afterEventRowTamper = {readRunThrew:null, replayThrew:null}`.
- **No hash column to verify against.** `migrations.ts:31-46` stores only `payload_json` for both tables; `events-guard.ts: eventTableHasHashColumn:false` and the ledger insert statement at `snapshot-storage.ts:155` confirm it. Even a future reader would have no stored digest to compare.
- **`verify-run` does not close the gap.** `cli/commands/verify-run.ts#runVerifyRun:22-47` calls `store.readRun`, `assertStateInvariants`, `verifyRunManifest`, and `verifyRunArchiveManifest` — none of which reads the `ledger` or `events` tables. A store with a tampered posting row still reports `{ok:true, archiveVerified:true}`.
- **No agent-observable tamper signal.** There is no tool returning a verification result, and no notice is emitted when `parseSnapshotRow` throws (the exception propagates to the caller only).

## Fix

1. Add `row_hash` to `ledger` and `events` (new migration, backfill) and a `verifyCommittedRows(db, runId)` helper in `snapshot-storage.ts` that throws `PersistedDataError('ROW_HASH_MISMATCH', …)` on any mismatch.
2. Call that helper from every public read (`run-store.ts#readRun`, `#readSnapshotStates`, `#readLatestSnapshot`, `#readOpeningState`) and from `verify-run.ts#runVerifyRun` before the manifest/archive checks; include `rowsVerified:true` in its output.
3. Surface the verification result through `get_snapshot_integrity` (stage 1) and emit a high-severity notice on failure so an agent sees tamper evidence rather than an unexplained exception.
4. Add regression tests using the exact probe mutations: ledger payload flip, event payload flip, and snapshot `state_json` flip must all throw.

## Evidence citations

`src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow:242-258`; `src/farmbench/persistence/run-store.ts#readRun:352-385`, `#readSnapshotStates:573-598`, `#readOpeningStateImpl:867-879`; `src/farmbench/persistence/migrations.ts:31-46`; `src/farmbench/cli/commands/verify-run.ts#runVerifyRun:22-47`; probes `persistence.ts` (`afterLedgerTamper`, `afterSnapshotTamper`) and `events-guard.ts`.
