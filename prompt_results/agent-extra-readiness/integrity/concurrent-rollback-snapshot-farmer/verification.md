# Verification - concurrent rollback snapshot

## What was verified

- The snapshot seam list and its exact key set (`src/farmbench/runner/session-snapshot.ts:11-35`; `tests/unit/zz-todo-v3-contracts.test.ts:224-255`).
- Monotonic failure/lock restore and reflection revision restore (`src/farmbench/runner/session-snapshot.ts:116-134`).
- Deep-cloned grid and cleared roll-up cache (`src/farmbench/runner/session-snapshot.ts:37-63`, `:141-147`; `tests/unit/runner/invoke-batch-rollback.test.ts:61-102`).
- FIFO, abort-safe semaphore (`src/farmbench/runner/semaphore.ts`; `tests/unit/runner/semaphore.test.ts`).
- Run-scoped durable truncation (`src/farmbench/persistence/run-store.ts:1077-1104`).
- Length-only transcript restore vs. the trimming writers (`src/farmbench/runner/session-snapshot.ts:136-140`, `src/farmbench/runner/dispatcher-transcript.ts:105-114`, `src/farmbench/runner/session-commit.ts:108-116`).

## What was not verified

- No two-session contention probe; no transcript-trim rollback probe; no fixed-seed 365-day run; no `bun test`; no check chain; no provider; no lat CLI. Runtime **not re-probed**.
- The cross-session truncation is latent in the shipped one-run-per-attempt orchestration; it was not observed at runtime.

## Queries used

- `grep "MAX_TRANSCRIPT_ENTRIES|splice|shift\\(|transcript.length|slice\\(-MAX"` over `src/farmbench/runner` (`*.ts`)
- `grep "truncateRunAfter|checkpointRun"` over `src/farmbench/persistence` (`*.ts`)
- `grep "restoreSessionMutable|snapshotSessionMutable|cloneGridStore"` over `tests` (`*.ts`)
- glob `tests/**/*snapshot*`, `tests/**/*rollback*`, `tests/**/*semaphore*`, `tests/**/*session-commit*`
- `grep "interface GridFieldEntry|zoneIndexCache|thermalUnweighted"` over `src/farmbench/engine/spatial`

## Evidence summary

| Finding | Severity | Evidence |
| --- | --- | --- |
| F15-1 cross-session truncation | High | source-verified |
| F15-2 transcript length-only restore | Medium | source-verified |
| F15-3 stale contending watermark | Low | source-verified |

## Fixed setup

seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
