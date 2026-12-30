# Stage 2 — Pressure and infection model

**Stage verdict: Fully functional** (seeded and bounded). One numeric mismatch between the seasonal threshold and the daily forecast is recorded in stage 9 / SCL-06.
Evidence: source-verified plus source-derived arithmetic.

## Formulas in current source

- `pestDegreeDaysForDay(baseTempC, upperTempC, tMinC, tMaxC)` — `src/farmbench/engine/pests.ts:882-904`. Clamps both temperatures into `[base, upper]` and returns `max(0, (low + high) / 2 - base)`; throws on non-finite or `upper <= base`. For `dry_bean_sclerotinia`: base 10, upper 28.
- `leafWetnessHours({ precipMm, tMinC, tMaxC, humidityPct? })` — `pests.ts:910-935`.
  - `rainHours = min(24, precipMm * 2.5)`
  - `dewHours = min(10, max(0, 12 - tMinC) * (humidityPct ?? neutral)/100 * 1.5)`
  - returns `max(rainHours, dewHours)` clamped to `[0, 24]`.
  The prompt's wording matches the source; note the source takes the **max** of rain and dew, not their sum.
- `pestDegreeDayShare(profile, degreeDays)` — `pests.ts:938-949`: `clamp(degreeDays / max(1, degreeDayThreshold))`, so for this profile it saturates at 380 accumulated GDD.
- `diseaseInfectionPressure({ profile, degreeDays, leafWetnessHours, canopySusceptibility?, inoculum? })` — `pests.ts:1002-1035`.
  - `thermal = pestDegreeDayShare(profile, degreeDays)`
  - `wetness = clamp((leafWetnessHours - 0.5 * leafWetnessThresholdHours) / leafWetnessThresholdHours)` (threshold 12 -> starts at 6 h, saturated at 18 h)
  - `canopy = clamp(canopySusceptibility ?? 1)`
  - `inoculum = clamp(inoculum ?? 0)`
  - result `clamp(thermal * wetness * canopy * (0.6 + 0.4 * inoculum), 0, 1)`.
- `sclerotiniaDiseasePressure` — `pests.ts:683-705`: clamps the persisted infection pressure to `[0, 1]` and multiplies by `clamp(leafWetnessHours / 12)` (or 1 when wetness is absent), clamped again. This is the value settlement and observation publish.

## Live call graph

1. `agronomy.ts#pestPressureComponents` (`agronomy.ts:928+`) runs per field per tick: base `{ weeds: 0.1, insects: 0.08, disease: 0.05 }` through `advancePestPressure` (`pests.ts:87`) with seeded growth (`seed + fieldId + cropId` hash plus `pestWeatherGrowthFactor`). Result is clamped basis points.
2. `crop-zones.ts#cropWeatherStress` (`crop-zones.ts:2000`, body `2065-2100`) computes `leafWetnessHours` from the day's weather and calls `diseaseInfectionPressure` with:
   - `degreeDays = stand.gddAccrued` (season-accumulated, not daily)
   - `canopySusceptibility = CANOPY_SUSCEPTIBILITY_BY_STAGE[stand.stage] ?? 0.65`
   - `inoculum = min(1, count(fieldHistory records with same cropId) / 3)`
   - a `0.3` multiplier when a recent fungicide is active (`sprayControlRecently(..., 'disease')`).
   The candidate profile is selected with `{ stage: stand.stage }`, so an out-of-stage stand yields `infectionPressure = 0`.
3. `agronomy.ts:1694-1790` folds `infectionPressure` into `profileForCropState`'s disease component and into `fieldPestQuality`, `fieldPestSuppression` and `pestProfileIdsForPressure`. It then writes `{ infectionPressure, leafWetnessHours }` into `CropStandTelemetry` only when `infectionPressure > 0` (`agronomy.ts:2013-2015`) through `withStandTelemetry` (`crop-zones.ts:1949-1960`).

## Seeded and bounded check (source-derived arithmetic)

Using the exported pure functions with the fixed experiment record (`dailyWeather('1', day)` over days 135-365, `gddForDay(10, tMin, tMax, 30)`):

- total thermal GDD available from May 15 to Oct 20 (days 135-293) is **1,060** for seed 1, **1,038** for seed 2, **1,063** for seed 3.
- `leafWetnessHours` is always in `[0, 24]`; `diseaseInfectionPressure` is always in `[0, 1]` by construction.
- `advancePestPressure` clamps to `PEST_PRESSURE_BASIS_POINTS` / `PEST_PRESSURE_CAP_BASIS_POINTS` and is deterministic for the same seed/day/field (hash of `seed:fieldId:cropId` plus `pestWeatherGrowthFactor`).

These calculations are source-derived arithmetic, not a dispatcher run. The phenology consequence is recorded as SCL-01 in stage 11.

## Evidence matrix

| Gate | Claim | Source symbol | Class | Result |
|---|---|---|---|---|
| Seeded | Same seed/day/field gives the same pressure | `pestPressureComponents` (`agronomy.ts:928`) | source-verified | pass |
| Bounded | infection and disease pressure stay in `[0,1]` | `pests.ts:1031-1034`, `pests.ts:700-705` | source-verified | pass |
| Weather (rain) | `min(24, precip*2.5)` | `pests.ts:930` | source-verified | pass |
| Weather (dew) | `min(10, max(0,12-tMin)*humidity*1.5)` | `pests.ts:932-934` | source-verified | pass |
| Stage gate | only `flowering`/`grain_fill` accrue | `crop-zones.ts:2065-2078` | source-verified | pass |
| Inoculum | same-crop field history bounded to 1 | `crop-zones.ts:2088-2093` | source-verified | pass |
| Persistence | infection + wetness reached the stand | `agronomy.ts:2013-2015`, `crop-zones.ts:1949` | source-verified | pass |
