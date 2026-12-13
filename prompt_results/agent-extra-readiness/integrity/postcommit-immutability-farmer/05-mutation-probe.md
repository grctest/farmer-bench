# Stage 5 - Mutation probe

Attempt to rewrite a committed row through any public path and observe whether it is rejected.

## Probe design (static; runtime not re-probed)

Public tool surface: no tool exposes a raw ledger/event write. Every mutation goes through a state transition and the dispatcher hub (`dispatcher.ts:1538-1554`), and `postLedgerEntry` only appends. The available paths that touch persisted rows are:

1. **Re-commit identical state** - `writeSnapshotImpl` dedupes on `(run_id, tick, state_hash)` and reuses the row (`snapshot-storage.ts` write path; `lat.md/persistence.md#Canonical state and persistence`).
2. **Rollback/truncate then replay** - `truncateRunAfter` resets the watermarks (`run-store.ts:1103`) but keeps content-addressed ledger/event rows; re-persistence compares payload hashes and converges.
3. **Divergent replay** - a replay that mints the same posting id with different content is rejected by the `:190-201` check (`P-03`).
4. **Direct SQL** - not a public path; the persona does not hand-edit snapshot files.

Expected result from source: paths 1-3 never rewrite a row; path 3 throws. No public path updates `ledger`/`events` rows in place - the only `UPDATE` statements in persistence target `run_meta` status/watermarks, `inference_request` completion, and migration backfills of `state_snapshot` metadata (`run-store.ts:456,643,983,1103`; `migrations.ts:148`).

## What is missing

- The probe was not executed (overnight rules). No test asserts the rejection message for a divergent replay.

## Verdict

Rejected by construction; runtime not re-probed.
