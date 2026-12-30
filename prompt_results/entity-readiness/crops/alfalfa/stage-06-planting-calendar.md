# Stage 6 — Planting calendar: right, too early, too late

**Stage verdict:** Partially functional. The window, slopes, final-planting void factor and
reviewable-override path are live, but the establishment factor is mis-united (F-06), omitted on
the zoned path (F-07), and the soil-temperature gate is zoned-only (F-08).

## Public tools and schema

| Tool / action | Source | Notes |
|---|---|---|
| `plant_field` (`plant`) | `field-work.ts:255` | books the planting order |
| `get_crop_guide` | `observability.ts:1824` | publishes window, `finalPlantingDay: 250` |
| `get_forecast` / `forecastWeather` | weather | field forecast for seedbed dates |

## Closed loop trace

| Element | Symbol / value | Evidence |
|---|---|---|
| Catalog window | Aug 10 – Sep 10; `optimal_window: null` | source-verified |
| Planting slope | `PLANTING_SLOPES.alfalfa = { optimalDay: 237, lossPerDayEarly: 0.001, lossPerDayLate: 0.004, minSoilTempC: 5 }` (`timing-curves.ts:135`) | source-verified |
| Date factor | `plantingDateYieldFactor(timing.crop, plantingJanDay)` in `crop-completion.ts:853` and `crop-zones.ts:517` (Jan-based conversion) | source-verified |
| Calibrated path | `calibratedPlantingYieldFactor` only applies when a calibrated row exists (`calibratedCrop`), otherwise slope path | source-verified |
| Final planting day | `FINAL_PLANTING_DAYS.alfalfa = 250` (`timing-curves.ts:969`, Jan-based ≈ Sep 7) | source-verified |
| Past-final void | `finalPlantingCoverage(...) === 'void_uninsured'` multiplies by `FINAL_PLANTING_VOID_FACTOR = 0.7` (`crop-completion.ts:863`) | source-verified |
| Override | `effectData.finalPlantingOverride` keeps coverage | source-verified |
| Soil temperature gate | `soilTemperatureGate('alfalfa', soilTempC)` = 5°C; enforced in zoned `validateZonePlant` (`crop-zones.ts:381`) only | source-verified |
| Establishment factor | `alfalfaEstablishmentFactor` called in `applyPlantCompletion` with `plantingDay: completedClock.day` (March-based) — compared to Jan-based 250 → unit mismatch (F-06) | source-verified |
| Zoned establishment | `plantZone` does not call `alfalfaEstablishmentFactor` (F-07) | source-verified |
| Replant path | `replantRecommended` requires `hasReplantTriggerForCrop` — false for alfalfa (F-09) | source-verified |
| Prevented planting | `preventedPlantingEncumbranceAcresForCrop` checked in `createHarvestWorkOrder`; calendar reads `FINAL_PLANTING_DAYS` | source-verified |

## Consequences

- **Too early (hot/dry soil):** `plantingDateYieldFactor` (0.001/day early) and
  `alfalfaEstablishmentFactor` water factor (below 0.3 soil water → 0.55–0.85) apply on the
  whole-field path.
- **Too late (misses fall root reserve):** the planting-date slope applies, and past Jan-day 250
  `FINAL_PLANTING_VOID_FACTOR = 0.7` voids insurance. The `alfalfaEstablishmentFactor` `lateFactor`
  is dead because of the run-day/Jan-day mismatch.
- **Below 5 °C seedbed:** zoned planting is blocked; whole-field planting is accepted with a
  `germinationFactor` penalty only.
- **Replant:** no alfalfa replant recommendation, so a crusted stand cannot be rebound via the
  replant order.

## Evidence matrix

| Requirement | Result | Evidence class |
|---|---|---|
| Aug 10 – Sep 10 window published | pass | source-verified |
| No published optimum | pass (slope internal optimum 237 is not a catalog claim) | source-verified |
| `FINAL_PLANTING_DAYS = 250` | pass | source-verified |
| `FINAL_PLANTING_VOID_FACTOR = 0.7` live | pass | source-verified |
| `plantingDateYieldFactor` live | pass | source-verified |
| `calibratedPlantingYieldFactor` path | pass (only when calibrated row exists) | source-verified |
| `soilTemperatureGate` 5 °C live | partial — zoned only (F-08) | source-verified |
| `alfalfaEstablishmentFactor` late risk | **fail (F-06)** | source-verified |
| Zoned establishment | **fail (F-07)** | source-verified |
| Replant work order reachable | **fail (F-09)** | source-verified |
| Insurance prevented planting shares calendar | pass | source-verified |
