# Weather coupling

## Scope

Do field weather and downwind drift shift which cells receive the local spray, and does a hail day
change the observed outcome?

## What works

- **Hail swaths are per-cell and real.** `hailSwathForDay` + `cellDelta`
  (`src/farmbench/engine/spatial/weather-field.ts`) produce a seeded cross-field band. Probe 6
  (seed 1, day 200, `hailProbability: 1`): `activeSwath = {centreU: 0.672, halfWidthU: 0.183,
  peak: 0.509}`; per-cell `hailSwath01` is `0` at col 0/40/199 and `0.0377` at col 100, `0.1431` at
  col 160; with `hailProbability: 0` every cell is `0`.
- **The grid tick consumes the swath.** `grid-tick.ts` computes `swath`, calls `cellDelta` /
  `cellWeatherInputs` per cell, marks all chunks dirty on an active `hail` event
  (`grid-tick.ts:1825`), and folds `delta.hailSwath01` into `physicalQuality`.
- **Wind-driven drift is priced in the spray kernel.** `sprayDriftTransport` returns
  `driftLossFactor` from wind; probe 6: `windMs: 1 → 0.0`, `windMs: 10 → driftLossFactor 0.583,
  downwindDepositLPerAcre 1.458` (warning `spray_stop:wind_above_8_ms_drift_risk`). Passing
  `windMs: 10` to `applySprayToZones` drops the logged deposit from `2.5 → 1.043 L/ac`.
- **The raster deposit is wind-reduced on the zone-commit delta path.**
  `grid-tick.ts#applyZoneCommitDeltas` scales `delta.sprayDeposit` by
  `1 - sprayDriftTransport({windMs}).driftLossFactor` using `local.windMs`, and `driftSetbackDistanceM`
  / `driftDepositionFactor` feed the whole-field spray path (`crop-operations.ts:1064/1075`) and label
  checks.

## What is broken or missing

- **The live zone commit never passes wind.** `crop-zone-commit.ts:1897` calls
  `applySprayToZones` with only `{fieldId, workOrderId, productId, rateLPerAcre, targetZoneIds,
  yearIndex, day, workedFraction}` — no `windMs`, no `calibrationErrorPct`, no `driftLossFactor`.
  Zone-level `sprayDamage`, `sprayRateByProduct` and `weedSeedbank` therefore see no drift, while the
  raster deposit that `sprayDepositCell` later turns into `damage01` *is* wind-reduced. The two halves
  of the same pass can disagree.
- **No per-cell weather is observable.** No tool publishes cell weather, `hailSwath01` or
  `driftExposure01`; `get_field_status` exposes only field-level `driftGeometry` and weather.
  `get_grid_status` shows moisture but not temperature/precip/hail (`grid.ts#liveGridSummary`). So the
  "does a hail day change the observed outcome" question can only be answered from internal state.
- **`cellDelta.driftExposure01` returned 0 on all sampled cells** (probe 6), so the drift-exposure
  multiplier in `sprayDepositCell` is a no-op for the sampled geometry/day; drift enters only via
  `sprayDriftTransport`.
- **Stale doc:** `lat.md/spatial-internals.md` says `sprayDepositCell` is advisory-only with no live
  caller, but `grid-tick.ts:1153` calls it for the live per-cell damage path.

## Evidence

- `runtime-probed`: `probes/probe-06-weather-coupling.seed1.ts` / `.out`
- `source-verified`: `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay`,
  `#cellDelta`, `#cellWeatherInputs`; `src/farmbench/engine/spatial/grid-tick.ts:947,1024,1151,1705,1830`;
  `src/farmbench/engine/spatial-nutrients-spray-health.ts#sprayDriftTransport`,
  `#applySprayToZones`; `src/farmbench/engine/crop-zone-commit.ts:1897`
- `doc-verified`: `lat.md/weather.md#Field weather`,
  `lat.md/spatial-internals.md#Cell kernels`

## Outcome

**Partially ready.** Hail and wind are genuine per-cell inputs on the raster path, but the live zone
spray commit omits wind and no tool exposes the resulting per-cell weather effects.

**Post-implementation (2026-12-31): fixed.** The live zone spray commit resolves local weather
(`sprayDecisionWeather`), passes `windMs` and the wind-adjusted setback into `applySprayToZones`,
and the `sprayDepositCell` doc now names the live grid-tick caller — probe 6 + tests.

