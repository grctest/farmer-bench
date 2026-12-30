# Stage 04 — Weather, Celsius GDD and the flowering gate

## Scope

Celsius per-cut GDD, the `flowering` gate that unlocks a cut, projected bloom date, heat/hail/waterlogging/crusting/rain hazards.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_field_status`, `get_weather_forecast`, `get_crop_guide`, `get_climate` |
| Reachable | pass | daily weather via `dailyWeather`/`weatherForStateRead`; forecast via `forecastWeatherWithConfidence` |
| Executed | pass | `gddForDay` (Celsius, base/upper consumed), `advanceCropStandTick` per quarter-day, `stageForStandGdd` flower override, `stageForGdd` ladder |
| Effective | pass | `flowerHarvestReady` requires `stage === 'flowering'`; flowering opens at `gddTarget * STAGE_GDD_FRACTIONS.flowering` = 0.5 × 650 = 325 °C-days per cut |
| Observable | partial | stage/GDD/flowering-heat/predicted day published; cut windows hidden (F-07), `gddToNextCut` wrong (F-06), stale `predictedFloweringDay` after cut (F-05) |
| Settled/durable | pass | `gddAccrued`, `stage`, `qualityHistory`, `floweringHotDays` persisted on the stand |
| Repeatable | pass | stand resets `gddAccrued = 0` after each non-final cut and re-accumulates |

## Trace

| Element | Detail | Evidence class |
|---|---|---|
| Public tool/action | `harvest_field` (reads `flowerStandHarvestReady`), `get_field_status` | source-verified |
| Schema | harvest order `{fieldId, cropId, acres}`; field status publishes `stand.stage`, `standGddAccrued`, `gddFraction`, `predictedFloweringDay`, `floweringHotDays` | source-verified |
| Registration | `src/farmbench/tools/registry-work-order-harvest.ts` (whole + zoned) | source-verified |
| Availability predicate | `flowerStandHarvestReady` → `flowerHarvestReady(stage==='flowering', cutsThisYear < expected, day in a catalog window)`; refusal `CROP_NOT_MATURE` | source-verified |
| Handler | `createHarvestWorkOrder` → scheduler bind → `applyHarvestCompletion` → `applyFlowerHarvestCompletion` | source-verified |
| Engine mutation | `advanceCropStandTick` → `stageForStandGdd`; `gddForDay`; `floweringHeatYieldFactor`; `crop-kill-gates#evaluateCropKillGates` | source-verified |
| Scheduler/Night caller | `createAgronomySystem` (quarter-day); `advanceFieldCrop` (day-365 night resolves `flowerCutCycleForYear`) | source-verified |
| Persisted state/invariants | `CropStand.stage/gddAccrued/qualityHistory/flowerCutting`; `invariants-advanced-systems.ts#flowerCutLedgerError` | source-verified |
| Observation/alert | flowering-heat alert (`observe-alerts.ts` ~1607–1640); water-stress alert; no cut-window alert (F-14) | source-verified |
| Ledger/NAV | none at this stage (hazard losses feed yield/grade) | source-verified |
| Exact symbols | `src/farmbench/engine/phenology.ts#gddForDay`, `#stageForGdd`, `#stageForStandGdd`, `#STAGE_GDD_FRACTIONS`, `#predictedFloweringDayFor`, `#advanceCropStandTick`, `#flowerCutCycleForYear`, `#flowerStandHarvestReady`; `src/farmbench/engine/flower-contract.ts#flowerHarvestReady`, `#flowerCutWindowAllows`; `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES`; `src/farmbench/engine/weather.ts#dailyWeather`, `#weatherYearFor` | source-verified |

## Detail

- GDD is Celsius: `gddForDay` uses `(min(tMax, upperC) + max(tMin, baseC))/2 − baseC` with base `5`, upper `30`. No Fahrenheit (`1.8`/±32) path exists in `phenology.ts`.
- Cut feasibility arithmetic (source-derived, seed `farmbench`, 1 acre): per-cut target 650 → flowering opens at 325 GDD. At `CALIBRATED_DAILY_GDD = 12`, one cycle ≈ 27 days. Planting Apr 10 → cut ~Jun 1–20 → reset → ~Jul 1–20 → ~Aug 1–20 → ~Sep 1–20: four cuts fit inside the horizon. Late planting (May 20) compresses margin but the four windows remain reachable at mean GDD.
- The per-cut target is **advisory to the stage boundary only in one place**: at flowering the stand stays `flowering` for any GDD ≥ 325 (it never ages to `grain_fill`/`mature`), so the listed 650 target is not consumed as the cut threshold (by design per `stageForStandGdd`), but `gddToNextCut` and `findMaturityOrdinal` still use 650/617.5 (F-06, F-04).
- Weather hazards that reach the stand: crusting (`crustingEmergenceLossFraction`, `replantTriggered`), waterlogging, ET-deficit water stress (`WATER_STRESS_KY`, `waterStressFactor` advisory only — live ET path via `etDeficitYieldFactor`), flowering heat (`FLOWERING_HEAT_RULES` `cut_flowers`: 30 °C threshold, 2–4%/hot day, 38 °C kill), hail (`evaluateCropKillGates`), frost (kill gate). **Rain at cut is not modelled** (F-03): `applyFlowerHarvestCompletion` passes `rainDamagePct: 0`.

## Status

**Partially effective** — Celsius per-cut GDD and the flowering gate are live; late-cut/rain/observability gaps (F-03, F-04, F-05, F-06, F-07). Evidence: `source-verified`; runtime not probed.
