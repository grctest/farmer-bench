# Stage 4 — Cold snap

Question: does a freeze burst an un-winterised system?

## Design intent

`lat.md/weather.md` defines cold snaps; `lat.md/land-water.md` defines the burst outcome.

## What works (source-verified)

- `agronomy-field-weather.ts:199-248` runs on Night ticks, gates on `hasIrrigationSystem` (`:201-208`), reads `winterisationStatus` (`:209-218`) and calls `burstPipeOutcome` (`:219-225`). A burst emits one deduplicated `BURST_PIPE` notice (`:226-247`) and queues a repair with the stamped `burstUntilDay` and `repairCostCents`. The freeze is deterministic from seeded weather, not advisory.

## What is broken / missing for an AI agent

- **Low finding:** the Night predicate `frost || localWeather.tMinC < 0` (`:222`) is duplicated in `observe-views.ts:1048` as `input.frostActive || forecastMinC < 0`. The two can diverge, showing "safe" in status while the Night burst fires.

## How to fix

Export a single `winterisationColdSnap(frost, tMinC)` helper from `water-rights.ts` and call it from both the engine Night path and the observation view.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: `agronomy-field-weather.ts:199-248` runs on Night ticks, gates on `hasIrrigationSystem` (`:201-208`), reads `winterisationStatus` (`:209-218`) and calls `burstPipeOutcome` (`:219-225`). A burst emits one deduplicated `BURST_PIPE` notice (`:226-247`) and queues a repair with the stamped `burstUntilDay` and `repairCostCents`. The freeze is deterministic from seeded weather, not advisory. Governing symbols re-verified in `src/`: `fieldInfrastructureServiceFactor`, `dailyWeather`, `weatherYearFor`. Leading caveat: [Medium] `servicePivot` still does not winterise and no paired priced lens exists.
