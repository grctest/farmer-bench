# Stage 7 — Crop and spray outcome

## Question

Do per-cell values reach crop development/yield and any spray outcome, and does `driftExposure01` have any consumer at all?

## Intended contract (docs)

`lat.md/spatial-realism.md#Field zones` says realism-zone crops develop between planting and harvest using local weather at the same per-phase GDD cadence. `lat.md/weather.md#Field weather` says hail and drift damage feed crop and spray outcomes. `lat.md/crops.md#Crop development` and `#Yield and harvest` describe GDD/stress-driven yield settlement.

## What works

- Realism-zone crops do develop: `src/farmbench/engine/agronomy.ts:1189-1215` calls `src/farmbench/engine/crop-zones.ts#advanceAllZones:1207` with field-level `fieldWeather` values, so a planted zone stand is not inert.
- Spray drift is priced through field-level weather: `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder:578-605` and `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints:230-274` call `src/farmbench/engine/weather.ts#driftSetbackDistanceM:1225` and `#driftDepositionFactor:1192` with `fieldWeather(...).windMs/windDirectionDeg`.
- `cellDelta` produces a genuine per-cell drift mask: probe `s03-cell-symbols.ts` → `DRIFT produced per cell 40 of 1000 max 1.000`.

## What is broken or missing for an AI agent

- **Crop development ignores the grid.** `advanceAllZones` is fed by field-level `fieldWeather` (`agronomy.ts:1198-1204`), not by `qDayByZone` or `field.qDay`. A `src/`-wide grep shows `field.qDay` read only in `src/farmbench/engine/spatial/io.ts:65,119,207` (snapshot/restore/bench) and `src/farmbench/engine/spatial/layers.ts:290` (byte estimate); `qDayForCell` has no caller (F4/F8).
- **`driftExposure01` has zero consumers.** The `src/` grep returns only its declaration (`weather-field.ts:43`), computation (`:128`) and return (`:132`). `#updateDirtyChunks:429-526` never reads it, and the spray paths use only field-level wind. Probe `s03-season.ts`: no `drift` key in `get_grid_status` or observation (F3).
- **The crop carrier mismatch disables the grid quality path entirely.** `s03-crop-close.ts`: after `plant_field` (with or without `zoneId`), `field.cropStand === false` while `zones[0].cropStand.cropId === 'corn'`; `grid-tick.ts#isCroppedField:370-373` therefore treats the field as fallow and night stats report `qDayByZone {}` and `fieldQDay 1` (F1).

## Fix

1. Pass `qDayByZone` (or a cell-derived zone quality multiplier) into `advanceAllZones` and/or `src/farmbench/engine/yield.ts#harvestedYield` so per-cell weather changes a harvest outcome (F4).
2. Feed `delta.driftExposure01` into `src/farmbench/engine/spatial/kernels.ts#sprayDepositCell:200` inside `updateDirtyChunks`, apply the damage to a quality channel, and let the spray ticket path read the per-cell exposure instead of only field wind (F3).
3. Make `isCroppedField` zone-aware and pass the zone stand's `cropId`/`baseTempC` into `updateDirtyChunks` (F1).

## Evidence citations

`src/farmbench/engine/agronomy.ts:1189-1215`; `src/farmbench/engine/crop-operations.ts:578-605`; `src/farmbench/engine/crop-interventions.ts:230-274`; `src/farmbench/engine/weather.ts#driftDepositionFactor:1192`, `#driftSetbackDistanceM:1225`; `src/farmbench/engine/spatial/weather-field.ts:43,128,132`; `src/farmbench/engine/spatial/grid-tick.ts#isCroppedField:370`; `src/farmbench/engine/spatial/io.ts:65,119,207`; probes `s03-cell-symbols.ts`, `s03-crop-close.ts`, `s03-season.ts`. Findings F1/F3/F4 in [findings-and-fixes.md](findings-and-fixes.md).
