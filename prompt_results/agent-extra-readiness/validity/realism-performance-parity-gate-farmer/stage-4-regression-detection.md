# Stage 4 - Regression detection

Question: does a budget or profile comparison actually flag a regression when realism domains activate?

## What works

For the paths that are measured, yes. `checkBudget` (`src/farmbench/validity/performance.ts:60-82`) fails a sample over its named budget, `runPerformanceSuite` aggregates failures (`performance.ts:154-192`), and `comparePerformanceProfile` fails p95 samples above `expected * 3` and any shard-parity mismatch (`performance.ts:623-648`). `--collect` folds the profile verdict into `publishable` (`scripts/validity-gates.ts:661-667`), so a regression in a measured label blocks the release wrapper.

## What is broken

- The parity comparison that would catch a sharded-path regression is fed a workload that cannot regress on layer alignment (stage 2), so it reports `pass` for a wrong implementation.
- Realism activation is not part of any measured workload (stage 3), so "when realism domains activate" is not a testable dimension of the profile.
- `runPerformanceSuite` (the `PERFORMANCE_BUDGETS` side) is only called from `--self-check`, which release never runs (`scripts/validity-gates.ts:357`; see `../performance-budget-gate/findings-and-fixes.md` H-1).

## Fix

Fix the shard/layer invariant, add a realism-enabled sample, and run the budget suite in the release collection.

Runtime: not re-probed.
