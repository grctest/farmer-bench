# Stage 6 — Planting calendar: right, too early, too late

## Verdict: Fully functional (source-verified)

The May 1–Jun 15 window, May 10–30 optimum, day-165 final planting, the
slope-based late-spring curve, the 8 °C soil gate, the 0.7 void-uninsured
penalty, the replant work order and the day-165 RMA calendar are all live.
`calibratedPlantingYieldFactor` is not used for sunflower (the slope table is
the authority) — documented as F-11.

## Evidence matrix

| Gate | Public surface | Handler / engine mutation | Night/tick caller | Persisted truth | Observation / alert | Settlement / scoring | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|
| Planting window | `plant_field`, `get_crop_guide` | `withinPlantingWindow`, catalog May 1–Jun 15 | order creation | `crop.planting.window` | guide window | — | `catalog/crops.ts#withinPlantingWindow` | source-verified |
| Optimum May 10–30 | `get_crop_guide` | `PLANTING_SLOPES.sunflower.optimalDay = 140` (May 20) | completion | `plantingJanDay` | guide optimal window | `plantingDateYieldFactor` | `engine/timing-curves.ts#PLANTING_SLOPES` | source-verified |
| Season slope | `plant_field` | `plantingDateYieldFactor` 0.002 early / 0.005 late | `applyPlantCompletion`, `plantZone` | `plantingFitness` | — | yield potential | `engine/timing-curves.ts#plantingDateYieldFactor` | source-verified |
| Calibrated tiers | — | `calibratedPlantingCropForCrop` returns null for sunflower | — | — | — | uses slope path | `engine/timing-curves.ts#calibratedPlantingYieldFactor` | source-verified |
| Soil temperature | `plant_field` | `soilTemperatureGate` 8 °C; cold-seedbed warning; `germinationFactor` | completion | `field.soil.temperatureC` | `cold_seedbed` warning | seed quality / stand | `engine/timing-curves.ts#soilTemperatureGate` | source-verified |
| Final planting day | `plant_field` | `FINAL_PLANTING_DAYS.sunflower = 165`; `finalPlantingCoverage` | completion | `plantingJanDay` | `past_final_planting` warning | `FINAL_PLANTING_VOID_FACTOR = 0.7` | `engine/timing-curves.ts#FINAL_PLANTING_DAYS` | source-verified |
| Replant | `plant_field` (`replant:true`) | `replantEconomics`, new stand replaces failed stand | completion | new `CropStand` | `REPLANT_REQUIRED` + quote | seed/labour/machine rebinding | `tools/registry-work-order-planting.ts` (`replantRequested`) | source-verified |
| Insurance deadline | `get_insurance_status`, `plant_field` | RMA profile `finalPlantingDay: 165`, prevented planting 0.55 | completion | policy record | prevention encumbrance | prevented-planting indemnity | `engine/calibrated-finance.ts#RMA_CROP_PROFILES` | source-verified |
| June 15 maturity | `get_field_status` | projection: run day 107 + 1200/12 = run day 207 (~Sep 23), frost day Jan 290 (~Oct 17) | advisory | `predictedMaturityDay` | `frostEscapeMarginDays` | — | `engine/phenology.ts#predictedFloweringDayFor`, `engine/crop-zones.ts#DEFAULT_FROST_DAY` | source-verified |

## End-to-end trace

- **Exposed.** `plant_field` is `domain: 'field_work'`, `phase: '*'`. The
  order builder publishes window warnings (`rotation_interval_short`,
  `plow_required`, `past_final_planting`, `cold_seedbed`, `plate_mismatch`).
  `get_crop_guide` publishes the planting and optimal windows and
  `finalPlantingDay: 165`.
- **Executed.** `applyPlantCompletion` converts the March-based run day to a
  Jan day with `janDayOfYearFromRunDay` before reading the slope and the final
  date. The `post_final` path (after day 165) applies
  `FINAL_PLANTING_VOID_FACTOR = 0.7` to the planting fitness unless an
  explicit `finalPlantingOverride` was booked.
- **Early.** Cold soil below 8 °C fails `soilTemperatureGate` and adds a
  `cold_seedbed` warning; `germinationFactor` reduces seed quality, and
  crusting can set `replantRecommended` after a heavy rain event.
- **Late.** The slope loses 0.005/day after May 20. A Jun 15 planting is
  Jan day 166 (run day 107); at the calibrated 12 GDD/day the 1,200-GDD
  maturity lands around run day 207 (late September), comfortably before the
  Oct 17 frost reference. The late planting is also inside the day-165 RMA
  coverage deadline, while a Jun 16 planting (day 166) voids coverage and
  takes the 0.7 factor.
- **Replant.** A failed/`replantRecommended` stand is refused with
  `REPLANT_REQUIRED` unless `replant: true` is passed; the replant path then
  creates a new `plant_crop` work order (rebinding seed, labour, and machine)
  and replaces the stand at completion rather than emitting only a notice.
- **Insurance.** `RMA_CROP_PROFILES.sunflower` is the provisional oilseed
  profile using the 30 lb/bu equivalent (750¢/bu, 73.33 bu/ac APH) and
  `finalPlantingDay: 165`, `preventedPlantingFactor: 0.55`. The
  `preventedPlantingEncumbranceAcresForCrop` guard blocks a second indemnity
  / harvest path on encumbered acres.

## Findings (this stage)

- F-11 (Low): `calibratedPlantingCropForCrop` returns null for sunflower, so
  `calibratedPlantingYieldFactor` is not live for this crop; the slope table
  (`PLANTING_SLOPES`) is the operative authority.

## Stage conclusion

The calendar is fully supported: optimum, late slope, cold gate, final-date
coverage and replant economics all reach persisted settlement.

