# Stage 3: Commit phase

Whether `commitSessionPhase` advances the cursor exactly once per successful commit.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | runner-internal | called by the dispatcher |
| Reachable | Yes | every phase with persistence |
| Executed | source-verified (no probe) | |
| Effective | Yes | one transaction per commit |
| Observable | Indirect | `session.lastCommitted` checkpoint |
| Settled/durable | Yes | `db.transaction` |
| Repeatable | Yes | retries dedupe |

## Trace

- `commitSessionPhase` calls `store.commitPhase(...)` with the transcript slice (`runner/session-commit.ts:84-108`).
- `commitPhaseImpl` runs one `db.transaction` around day-log append, optional snapshot (and thus watermark write), transcript append and prune (`run-store.ts:1178-1210`).
- `appendDayLogImpl` dedupes an identical retry by `(day, phase, tick, payload_json)` (`run-store.ts:1213-1237`).
- `mergeCommittedCheckpoint` takes the max of checkpoint ids (`session-commit.ts:61-75`).

## What works

A successful commit advances the watermark once, atomically with its rows; a failed transaction rolls back both. This stage is fully functional.

## What is broken or missing

In nightly snapshot mode the cursor only advances on snapshot-writing commits, not every phase (F-07-6).

## Fix

Document or change the cadence; do not claim per-phase advancement in nightly mode.
