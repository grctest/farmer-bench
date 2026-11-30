# Stage 3 — Forage restriction (smoke-and-bees farmer)

**Purpose.** Does a smoke work-window flag reduce bee flight / `forageIndex` in the simulation?

## What works

`createApiarySystem` reads `state.extendedSystems.workWindow.today.smokeIndex` (or 80 when `wildfire_smoke` is active and no seam exists) (`bees.ts:924-928`), and passes it into `forageIndex` at the daily tick (`:1095-1103`) and contract settlement (`:1522-1530`). `forageIndex` multiplies by `smokeForageFactor(smokeIndex)` (`apiary-quality.ts:394`), which is 1 up to `SMOKE_FORAGE_ONSET_INDEX=35` and declines linearly to 0 at 100 (`:57-70`). Runtime probe: `smokeForageFactor(60) ≈ 0.615`, `(80) ≈ 0.308`. `forageWeather` then scales honey gain via `updateColony` (`bees.ts:330-343,1128`). Observation advisories publish smoke in `forageIndex` (`observe-views.ts:2080-2082`). `source-verified` + `runtime-probed`.

## What is broken / missing

No open finding. The smoke→flight→nectar link is live, not a dead end.

## How to fix

No fix required.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: Smoke reaches `forageIndex` and nectar. Works. Governing symbols re-verified in `src/`: `driftExposureForPlacement`, `DROUGHT_DEARTH_SEVERITY`, `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`. Leading caveat: [Medium] `get_apiary_quality` still omits `smokeTaintPct` and honey uses a separate grade label from grain.
