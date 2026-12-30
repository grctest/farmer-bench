# Performance night

## Scope

Does `advanceWorkerPerformanceNight` run in its fixed position after
delegation?

## What the docs promise

`lat.md/finance-night.md#Night and work-order wiring` names
`runNightDomainPasses` as the fixed sequence of roughly twenty Night passes;
`lat.md/machinery-labor.md` (worker performance) documents the rolling score
that coaching, warnings and the foreman autonomy policy read.

## Live code path (`source-verified`)

- `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight`
  (line 270) folds every terminal ticket into each hand's rolling
  `performanceScore` with a `PERFORMANCE_EWMA_WEIGHT` of 0.2, then applies
  pending haul reviews.
- Single live caller: `runNightDomainPasses` (`labor-system.ts:551`) at line
  562, immediately after `rollWorkerReliabilityNight`.
- Night order for a hired-labour farm: `advanceDelegationNight`
  (`labor-system.ts:686`) → per-worker `settleWorkerPay` (1000) →
  `runNightDomainPasses(..., delegationAdvanced=true)` → delegation skipped →
  `rollWorkerReliabilityNight` → `advanceWorkerPerformanceNight` (562).
- Owner-only farms: `runNightDomainPasses` (665) → delegation (560) →
  performance (562).

## Runtime evidence

`probes/probe-fail-closed-review.seed1.ts`, seed 1 dispatcher:

- Before Night: worker seam has no score change (default 0.85).
- After the Night that failed `TASK-0-1-1`:
  `get_worker_performance` returns `performance.score: 0.68`,
  `performance.tier: "steady"`, `incidentCount: 1`, `tasksCompleted: 1`,
  `delegationQuality: 0.3`.
- `0.85 * 0.8 + 0 * 0.2 = 0.68`, which is only possible if the performance pass
  read the `failed` status written by the delegation pass in the same Night.
  That confirms the fixed delegation → performance order at runtime.

## What works

- The performance pass is reachable, runs once per Night, and observes the
  same-Night delegation outcome.
- `lastScoredTaskId` / `compareTaskIds` make the fold idempotent across Nights
  (tests `tests/unit/engine/worker-performance.test.ts:85-95` pin that a second
  pass does not double-score).

## What is broken or missing

- None specific to this stage. The only related defect is F1: the foreman's
  policy projection does not show the ticket that this pass is about to see
  scored.
- Note: the internal order inside `runNightDomainPasses` is plain statement
  order with no assertion, so a future reorder is silent (see F4).

## Fixes

- F4: add an exported ordered pass descriptor (or a named array of pass
  functions) for `runNightDomainPasses` and assert the shipped order in a test,
  so reordering is deliberate.

## Status

- Evidence class: `source-verified` + `runtime-probed (dispatcher)`
- Outcome: works — delegation → performance order confirmed at runtime

