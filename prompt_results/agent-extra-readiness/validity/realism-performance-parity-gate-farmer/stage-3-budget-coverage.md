# Stage 3 - Budget coverage

Question: do the performance budgets and p95 baselines cover the realism-heavy labelled cases, with unlabelled cases skipped rather than invented?

## What works

`PERFORMANCE_BUDGETS` (`src/farmbench/validity/performance.ts:34-58`) names six hot paths, and `PERFORMANCE_BASELINE.expectedP95Ms` (`performance.ts:592-606`) names seven profile labels including `grid_night_close` - the realism-heavy one - with a `toleranceMultiplier` of 3. `comparePerformanceProfile` skips a sample whose label is absent from the baseline instead of inventing a limit (`performance.ts:635-637`), and `--profile` separately reports label coverage and missing expected labels (`scripts/validity-gates.ts:278-303`).

## What is broken

The realism-heavy coverage is by label only, not by workload. The `grid_night_close` sample calls `nightCloseShardedInline(syntheticNightCloseInput())` (`performance.ts:432-473`), which never creates a run, never enables zones or the grid, and never touches the engine's grid tick. Every other profile sample uses the default catalog/run. There is no profile label or budget for a realism-enabled 365-day run, so a regression caused specifically by activating realism domains is not distinguishable from noise in the generic samples. `comparePerformanceProfileStrict`, which would fail on missing labels, has no caller outside the module (`performance.ts:651-677`; `performanceProfileGate` at `:689-698` is also uncalled).

## Fix

Add a realism-enabled end-to-end profile sample (zones + grid on) with its own baseline p95 and budget, and use the strict comparison in `--collect` so a missing label fails.

Runtime: not re-probed.
