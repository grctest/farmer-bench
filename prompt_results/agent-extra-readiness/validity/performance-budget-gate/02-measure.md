# Stage 2 - Measure

**Question:** run the performance suite on a fixed-seed season; are `PERFORMANCE_BUDGETS` labels exercised?

Operator constraint: no test suite or season simulation was run. Evidence below is a static trace; the suite's structure is fully readable in `src/farmbench/validity/performance.ts`.

## What the docs promise

`lat.md/validity.md` § *Calibration and performance*:

> `runPerformanceSuite` and `summarizeBudgetChecks` run and report the budget suite.

and it lists six concrete limits: 50 ms for a 12-system tick, 25 ms for an observation, 100 ms per dispatcher round, 2,000 ms for a catalog load, 50 ms to score a run, 120,000 ms for a full provider day.

## Trace

`src/farmbench/validity/performance.ts#runPerformanceSuite` (lines 160-198):

| Label | Measurement | Seed |
| --- | --- | --- |
| `catalog_load` | `measureBudgetAsync('catalog_load', () => loadCatalogBundle())` | process catalog cache |
| `tick` | `measureBudgetAsync('tick', async () => endPhase(baseRun))` | `'performance'` |
| `observation` | `measureBudget('observation', () => buildObservation(run.state))` | `'performance'` |
| `scoring` | `measureBudget('scoring', () => scoreFarmRun(run.state, run.state))` | `'performance'` |
| `dispatch_round` | `measureBudgetAsync('dispatch_round', ...)` with `createSession(baseRun)` + `invokeTool(session, 'get_observation')` | `'performance'` |
| `provider_day` | `measureBudgetAsync('provider_day', ...)` with `runProviderDay(session, new ScriptedProvider([]), ...)` | `'performance'` |

All six `PERFORMANCE_BUDGETS` labels are exercised exactly once. The run is a fresh opening farm, not a season: the `tick` label ticks the same opening run object once per sample (`baseRun` is never reassigned), so it measures a single opening `endPhase`, not 1,460 ticks.

Live caller chain: `runPerformanceSuite` -> `scripts/validity-gates.ts#runSelfCheck` (line 371) -> `scripts/validity-gates.ts#main` (`--self-check`, line 109). There is no other production caller (`rg` finds only the script and `tests/unit/validity/recompute.test.ts`).

## What works

- Every budget label has a real measurement function; none is a hard-coded boolean.
- `summarizeBudgetChecks` aggregates `pass` and human-readable `failures` (`"<label>: <elapsed>ms > <max>ms"`).
- The suite uses a fixed seed, so its numbers are reproducible on the same machine.

## What is broken/missing

**M-1 (Medium): the `catalog_load` budget is vacuous.** `measureBudgetAsync` performs one warmup call and one extra untimed call before the timed samples (`performance.ts#measureBudgetAsync`, lines 113-121). `loadCatalogBundle` is process-cached (`src/farmbench/catalog/loader.ts#loadCatalogBundle`, cache documented in `lat.md/catalog.md` § *Catalog cache*), so the warmup populates the cache and all four timed samples measure a cache hit. The 2,000 ms budget therefore cannot fail unless the cache itself is broken; it does not measure a full catalog load.

**M-4 (Medium): no season-scale measurement.** The `tick` sample is one opening phase, `provider_day` uses an empty `ScriptedProvider([])` (no tool calls, no model), and `dispatch_round` times one `get_observation` read plus session creation. The agent's real 365-day workload - 1,460 grid ticks, thousands of tool calls - is never measured by the validity suite. The only full-year measurement is `scripts/bench/tick-bench.ts --year`, which is a separate bench and is not in the release path.

**L-8 (Low): budget and baseline use different statistics.** `checkBudget` sees the median of four samples (`medianElapsed`), while `comparePerformanceProfile` sees p95. A heavy-tailed tick can pass the 50 ms median budget while its p95 is thousands of milliseconds; the two verdicts are not comparable.

## Fix

- M-1: measure a cold load, e.g. `loadCatalogBundle({ fresh: true })`, or drop the `catalog_load` label from the suite and keep it in the loader's own bench.
- M-4: add a bounded fixed-seed multi-day (or full-year) driver sample to the profile, and use a scripted provider that issues at least one tool round for `provider_day`.
- L-8: budget on p95 (or publish both median and p95) so the budget check uses the same statistic as the baseline.
