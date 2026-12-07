# Stage 5 - Evidence

Does a fixed-seed probe show restored state equal to pre-batch state except for intentional monotonic counters, with no lost or duplicated transcript lines?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Single-session rollback spec | Yes | `tests/unit/runner/invoke-batch-rollback.test.ts:17-59` | committed-artifact |
| Grid rollback spec | Yes | `tests/unit/runner/invoke-batch-rollback.test.ts:61-102` | committed-artifact |
| Snapshot key contract | Yes | `tests/unit/zz-todo-v3-contracts.test.ts:224-255` | committed-artifact |
| Two-session contention spec | **No** | none found | - |
| Transcript-content-under-trim spec | **No** | none found | - |
| Fixed-seed 365-day probe | Not run | runtime not authorized | - |

## Per-stage trace

- **Tool/schema**: `invokeBatch`.
- **Registration/availability**: real dispatcher.
- **Handler**: the specs use a real `RunStore` on a temp SQLite file and a real session (`tests/unit/runner/invoke-batch-rollback.test.ts:18-35`).
- **Engine mutation**: a good call followed by a failing call rolls the batch back.
- **Scheduler/Night caller**: n/a.
- **Persisted state/invariants**: the spec asserts day-log and snapshot counts return to their pre-batch values (`:53-54`).
- **Observation/alert**: n/a.
- **Ledger/NAV**: not asserted.
- **Source symbol**: `tests/unit/runner/invoke-batch-rollback.test.ts`.
- **Evidence class**: committed-artifact.

## What works

The committed specs prove single-session rollback restores clock ticks, transcript length, day logs, snapshots and a usable grid.

## What is broken or missing

- No spec covers **two contending sessions** on one run, which is exactly the lens: the shared-store truncation in F15-1 would not be caught.
- No spec covers a rollback after the transcript was trimmed at `MAX_TRANSCRIPT_ENTRIES` (F15-2).
- No fixed-seed full-year probe (runtime not authorized).

## Fix

See the regression scenarios in F15-1 and F15-2.
