# Stage 2 — Measure

**Question.** Run the performance suite on a fixed-seed season; are `PERFORMANCE_BUDGETS` labels exercised?

## Probe run

`bun run validity:gates -- --self-check --pretty` (exit 0) on the fixed-seed harness. `runSelfCheck` (`scripts/validity-gates.ts:150-194`) calls `await runPerformanceSuite()` at line 173, which measures the hot paths defined in `src/farmbench/validity/performance.ts#runPerformanceSuite` (lines 153-191): catalog load, one `endPhase` tick, observation build, scoring, one dispatcher round, and one scripted provider day. The `--seed 1` dispatcher probe (`runDispatcherNoopYear('1')`) independently advanced `steps=1460` (365 × 4 phases), `navCents=21175513`, `finalHash=c97991bf…f83a1b`.

## Observed `performance` section of self-check

```
performance.pass = true
failures = []
catalog_load     8ms  <= 2000ms
tick             2ms  <=   50ms
observation      1ms  <=   25ms
scoring          1ms  <=   50ms
dispatch_round   1ms  <=  100ms
provider_day    16ms  <= 120000ms
```

All six `PERFORMANCE_BUDGETS` labels (`tick`, `observation`, `dispatch_round`, `provider_day`, `catalog_load`, `scoring` — `performance.ts:33-48`) are exercised. `measureBudget`/`measureBudgetAsync` warm up once and take the median of four timed calls (lines 84-115), so a single noisy sample cannot decide the check.

## What works

- The suite is live and reachable through `--self-check`; it really mutates state inside a bounded window (catalog load, one tick, one provider day) and produces structured `BudgetCheck` rows with `pass`.
- `performance.pass` contributes to the self-check's overall `pass` flag (`scripts/validity-gates.ts:186-192`).

## Broken / missing for an agent

- `runPerformanceSuite` never calls `runPerformanceProfile` or `comparePerformanceProfile`, so the committed baseline (`PERFORMANCE_BASELINE`) is not part of measurement. The two label vocabularies are disjoint: suite labels are `tick/observation/scoring/...`; baseline labels are `scoring_full/phase_commit/archive_write/archive_verify/manifest_write/grid_night_close/provider_day` (`performance.ts:500-513`). A baseline sample such as `phase_commit` has no `PERFORMANCE_BUDGETS` entry, so `checkBudget` cannot evaluate it at all.
- The suite runs on hardcoded internal seeds (`'performance'`, `'performance-scripted'`), not the farmer's `--seed 1` run; there is no per-run performance evidence attached to the agent's season.

## Fix

- In `runPerformanceSuite`, after `summarizeBudgetChecks`, also call `runPerformanceProfile` and `comparePerformanceProfile` and merge both results into `PerformanceSuiteResult` (add `profileCompare` field).
- Use the caller's seed (thread `--seed 1` into `runSelfCheck` → `runPerformanceSuite` → `createRun`) so the measured season is the farmer's season.
- Unify the label namespace, e.g. derive baseline `expectedP95Ms` keys from `PERFORMANCE_BUDGETS` plus explicit persistence/archive labels, so every sampled hot path has both a budget and a baseline tolerance.
