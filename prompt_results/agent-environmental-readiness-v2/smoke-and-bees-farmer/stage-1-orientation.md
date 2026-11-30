# Stage 1 — Orientation (smoke-and-bees farmer)

**Purpose.** Can the agent see smoke days, work-window flags and any forage restriction at the hives?

## What works

`observedWorkWindow` / `workWindowAlerts` (`work-windows.ts:237-282`) publish `smokeIndex`, `lightningWindow`, `restartDelayHours` and high-severity smoke alerts with `enablingTool: 'manage_work_windows'`. `projectWeatherView` publishes `workWindow` statuses and smoke index (`observe-views.ts:1243-1260`). `ApiaryObservation` publishes `smokeTaintPct`, `forageIndex` (with smoke) and `sitingHazardFactor` (`observe.ts:1005-1046`; `observe-views.ts:2032-2034,2072-2085`). `apiaryAlerts` reports taint with a cool-storage enabling tool (`bees.ts:781-789`). `source-verified`; `lat.md/weather.md#Work windows` and `lat.md/events-markets.md#Events`.

## What is broken / missing

**OPEN F40-02 (MEDIUM) — `get_apiary_quality` omits smoke taint.** `foundation.ts:609-663` has no `smokeTaintPct`, though `ApiaryObservation` carries it and taint drives grade (`apiary-quality.ts:141-158`). An agent using the primary quality tool cannot read the taint it is meant to manage. `source-verified`.

**OPEN F40-03 (MEDIUM) — stale moisture/purity in food-safety grade read.** `observe.ts:558-572` reads `view.moisturePct`/`view.floralPurityPct` via unsafe cast; persisted names are `honeyMoisturePct`/`honeyFloralPurityPct` (`bees.ts:197-198`). Refinement: `view.smokeTaintPct` **is** a real `ApiaryState` field (`bees.ts:214`), so that read is correct — two of three reads are stale, not three. `source-verified`.

## How to fix

- Add `smokeTaintPct` to the `apiaryQuality` row in `foundation.ts:634-662`.
- In `observe.ts:558-572`, read `honeyMoisturePct`/`honeyFloralPurityPct` directly; keep `smokeTaintPct`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: Smoke flags/work window alerts visible; quality tool omits taint. Governing symbols re-verified in `src/`: `driftExposureForPlacement`, `DROUGHT_DEARTH_SEVERITY`, `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`. Leading caveat: [Medium] `get_apiary_quality` still omits `smokeTaintPct` and honey uses a separate grade label from grain.
