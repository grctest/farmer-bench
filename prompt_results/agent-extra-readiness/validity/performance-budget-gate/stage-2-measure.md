# Stage 2 - Measure

Question: on a fixed-seed season, are `PERFORMANCE_BUDGETS` labels exercised?

## What works

`runPerformanceSuite` (`src/farmbench/validity/performance.ts:154-192`) exercises every budget label through `measureBudget`/`measureBudgetAsync`: `catalog_load` (live catalog bundle load), `tick` (one `endPhase`), `observation` (`buildObservation`), `scoring` (`scoreFarmRun`), `dispatch_round` (a `get_observation` tool call through a fresh session) and `provider_day` (a scripted provider day). Each measurement warms up, takes the median of four `performance.now()` samples and runs `checkBudget` (`performance.ts:60-82`, `:85-115`).

The profile suite `runPerformanceProfile` (`performance.ts:400`) measures p95 samples for the baseline labels, including night-close parity across shard counts.

The suites are seed-independent: they use fixed internal seeds (`'performance'`, `'performance-profile'`), so a `--seed 1` season does not alter them.

## What is broken

`runPerformanceSuite` has exactly one caller: `runSelfCheck` (`scripts/validity-gates.ts:357`). It is not called by `--collect`, `--profile`, `--nightly` or any release step (see stage 7).

## Fix

Add `runPerformanceSuite` to the release validity collection and include its `pass` in the published decision.

Runtime: not re-probed.
