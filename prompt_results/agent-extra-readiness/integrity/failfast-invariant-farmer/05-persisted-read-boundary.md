# Stage 5 - Persisted read boundary

Does a reloaded snapshot get checked before the agent can act on it?

## What works

- Every snapshot read goes through `parseSnapshotRow` (`src/farmbench/persistence/snapshot-storage.ts:328-350`): `parsePersistedState` decodes and shape-checks, the canonical hash is recomputed and compared with the stored digest (`STATE_HASH_MISMATCH`), and then `assertStateInvariants(state)` runs, wrapping any failure as `PersistedDataError('INVALID_PERSISTED_DATA')` (`:343-348`).
- Live readers all use it: `readLatestSnapshotImpl`/`readSnapshotImpl` (`:353-377`), `readRun` (`run-store.ts:381`), scoring's opening/terminal reads (`run-store.ts:415-416`), and `readOpeningStateImpl` (`run-store.ts:929`).
- `restoreRun` re-validates restored state in the facade (`facade.ts:260-288`, hub at `:278`) after catalog-hash matching and `assertNoCatalogReferences`, and clones with `structuredClone` so the restored run cannot alias the caller's snapshot.
- The CLI `verify-run` command validates a loaded run again (`src/farmbench/cli/commands/verify-run.ts:28`), and the run manifest verifier returns `false` on a hub failure instead of trusting a stale manifest (`run-manifest.ts:77-94`).
- `parsePersistedState` checks the load-bearing shape (clock, cash, ledger postings, parcels, machinery, inventories) and raises `PersistedDataError` (`lat.md/error-model.md#Validation boundaries`).

## What is missing / residual risk

- The direct `parsePersistedState` calls in `run-store.ts:958,987,1009` intentionally skip the hub: they are schema-migration backfills (v8 opening backfill, v5 hash backfill, normalized-record backfill) that run inside the store's own migration transaction before any agent can act on the state. They write derived rows only, not a run the agent can play. No finding, but worth keeping in mind if a future migration ever becomes a read path.
- The persisted hash detects tampering only when a `state_hash` exists; a legacy null hash is accepted after recomputation (`snapshot-storage.ts:336-342`). Legacy rows are backfilled by migration v5 (`run-store.ts:971-995`).

## Verdict

Functional. A reloaded snapshot is hash-checked and hub-checked before use.
