# Verification

## What was verified

- Batch rollback: `src/farmbench/runner/dispatcher.ts:1675-1816` (`invokeBatch`, restore, round charging, envelope rewrite).
- Captured/restored seams: `src/farmbench/runner/session-snapshot.ts:11-168`.
- Checkpoint truncation and retained rows: `src/farmbench/persistence/run-store.ts:1042-1124`; ledger/event persistence and read verification `src/farmbench/persistence/snapshot-storage.ts:142-350`.
- Grid world shape and stats: `src/farmbench/engine/spatial/grid-tick.ts:301-318, 1358-1359`.
- Harness fault recording: `src/farmbench/runner/dispatcher.ts:999-1005, 1475-1505, 299`; manifest fields `src/farmbench/season/manifests.ts:30-69`; classification `src/farmbench/runner/failure-classification.ts:38-50`; attempt assembly `src/farmbench/season/attempt.ts:606-616`.
- NAV/hash: `src/farmbench/engine/facade.ts:391-449`; `src/farmbench/core/canonical.ts:16-131`; `src/farmbench/engine/scoring.ts:1320-1385`.
- Invariants: `src/farmbench/engine/state/invariants.ts` via `lat.md/invariants.md#Invariant hub`; read-side `snapshot-storage.ts:328-350`.
- Docs: `lat.md/runner-internals.md#Concurrency and commit helpers`, `lat.md/persistence.md:15-25`, `lat.md/finance.md#Ledger`, `lat.md/state-seams.md`, `lat.md/validity.md`, `lat.md/provenance-integrity.md#Canonical hashing`.

## What was not verified

- No batch was executed and no failure was injected; no test chain or provider was run. **Runtime not re-probed.**
- Whether a real cross-enterprise batch's first call mints and second fails (source shows the mechanism, not a concrete scenario).
- Exact retry behavior against a live SQLite store.
- Whether any handler mutates `FarmState` in place (no such handler was found; the contract forbids it).

## Environment notes

- No EIO or unreadable path was encountered.
- `lat check` was not run: batch rules forbid the full check chain and no `lat.md/` file was edited.
- Fixed setup for a future probe: seed `1`, current ruleset.

## Queries used

- `invokeBatch|snapshotSessionMutable|restoreSessionMutable|harnessErrors|chargeSessionRound` over `src/farmbench/runner`.
- `truncateRunAfter|checkpointRun|persistLedgerAndEvents` over `src/farmbench/persistence`.
- `gridWorld.lastStats|lastStats` over `src/farmbench/engine/spatial`.
- `harnessErrors` over `src/farmbench/season` and `src/farmbench/runner/failure-classification.ts`.
- `SCORED_ATTEMPT_FIELDS|contentHash` over `src/farmbench/season/manifests.ts`.
- `navSnapshot|stateHash` over `src/farmbench/engine/facade.ts`.

## Evidence summary

| Finding | Evidence class | Confirmed by |
| --- | --- | --- |
| F-54-1 harnessErrors leak | source-verified | `dispatcher.ts:299,999-1005,1475-1499`; `session-snapshot.ts:11-160`; `manifests.ts:30-69`; `failure-classification.ts:38-50` |
| F-54-2 retained ledger rows | source-verified | `run-store.ts:1085-1123`; `persistence.md:17` |
| F-54-3 lastStats not restored | source-verified | `grid-tick.ts:301-318,1358-1359`; `session-snapshot.ts:141-147` |
| F-54-4 reference restore cannot detect in-place mutation | source-verified | `session-snapshot.ts:71,106`; `facade.ts:447-449` |
