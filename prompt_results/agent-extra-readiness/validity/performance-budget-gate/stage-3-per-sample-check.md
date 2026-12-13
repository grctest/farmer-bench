# Stage 3 - Per-sample check

Question: does `checkBudget` compare warmup/median elapsed time against each budget and set `pass`?

## What works

`checkBudget(label, elapsedMs)` (`src/farmbench/validity/performance.ts:60-82`) finds the named budget (throwing on unknown labels), rejects non-finite/negative elapsed time, and returns `{label, elapsedMs, maxMs, pass: elapsedMs <= maxMs}`. `measureBudget`/`measureBudgetAsync` (`performance.ts:85-130`) call it with the median of sampled `performance.now()` timings after a warmup. `summarizeBudgetChecks` (`performance.ts:133-150`) aggregates `pass` and human-readable failures.

## What is broken

Nothing in the per-sample logic. Its consumer coverage is the problem: `checkBudget` is only reached through `runPerformanceSuite`, which only `--self-check` calls (stage 2).

## Fix

None in this function; wire the suite into release.

Runtime: not re-probed.
