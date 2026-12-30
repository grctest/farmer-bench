# Stage 6 — Planting calendar: right, too early, too late

## Scope

Catalog window Mar 20–Apr 25 (optimum Mar 25–Apr 10); final planting day from
`FINAL_PLANTING_DAYS`; `PLANTING_SLOPES`; `plantingDateYieldFactor` /
`calibratedPlantingYieldFactor`; `soilTemperatureGate` /
`calibratedPlantingSoilTempGate`; `finalPlantingCoverage`;
`FINAL_PLANTING_VOID_FACTOR = 0.7`; replant work order; insurance
prevented-planting parity.

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | pass | `plant_field`, `get_crop_guide` (planting/optimal/harvest windows, `cropGuide.finalPlantingDay`), `get_field_status`, `get_replant_status`/replant guidance, `get_insurance_status`. |
| Reachable | pass | Planting season gating and soil-temperature gate are checked before work-order creation (`crop-zones.ts` lines ~381–383). |
| Executed | pass | `crop-completion.ts#applyPlantCompletion` calls `calibratedPlantingYieldFactor` (barley maps to `spring_grain` calibrated window) and `finalPlantingCoverage`; `finalPlantingDayForCrop('barley')` = 125 (May 5, Jan-based). |
| Effective | pass | Early planting into cold soil: 4 °C gate + germination factor (`germinationFactor(soil.temperatureC, minSoilTempC − coldTolerance×4)`); late planting loses GDD and after day 125 (`finalPlantingCoverage` = `void_uninsured`) takes `FINAL_PLANTING_VOID_FACTOR = 0.7` unless overridden. `PLANTING_SLOPES.barley = { optimalDay: 105, lossPerDayEarly: 0.002, lossPerDayLate: 0.005, minSoilTempC: 4 }`. |
| Observable | partial | `get_crop_guide` publishes `finalPlantingDay` for barley; `get_field_status` stand does not (F-07: `publishedFinalPlantingDay` reads RMA profiles only). Planting-window and soil-temp gate refusals return enabling text. |
| Settled / durable | pass | Planting date, `plantingFitness` and `finalPlantingOverride` persist; yield penalty is baked into harvest settlement. |
| Repeatable / economical | not probed | No fixed-seed run. |

## Loop trace

| Link | Source |
|---|---|
| Tool / action | `plant_field`; `get_crop_guide`; replant work order via `crop-zones.ts` |
| Schema | crop, fieldId, acres, plantingDate (day), seedRate, seedLotId, `sowingDepth`, `downforce`, `finalPlantingOverride` |
| Registration | `tools/registry/field-work.ts#fieldWorkToolEntries`; `work-order-planning.ts` |
| Availability | planting phase window, soil temperature gate, cash/seed inventory, machine capacity |
| Handler | `crop-completion.ts#applyPlantCompletion`; work order bound by scheduler |
| Engine mutation | `createCropStand`, `field.cropStand`, planting fitness, soil disturbance |
| Scheduler / Night | `scheduler/work-orders.ts`; replant decision in `crop-zones.ts` (`replantTriggered`, `replantEconomics`) |
| Persisted state | `stand.plantingDay`, `stand.plantingFitness`, `field.plantedCrop`; `finalPlantingCoverage` outcome on harvest report |
| Observation / alerts | `get_field_status`, `get_crop_guide`, replant/replant-economics readout |
| Ledger / NAV | seed seed-lot consumption, planting cost, stand book value |
| Evidence | `source-verified` |

## Checks and outcomes

- Window and slopes: catalog Mar 20–Apr 25/optimum Mar 25–Apr 10; slope optimum
  Apr 15 (`optimalDay: 105`), early loss 0.2%/day, late 0.5%/day — steeper late.
- 4 °C gate: `soilTemperatureGate('barley', t)` uses `PLANTING_SLOPES.barley`.
- Final planting: `FINAL_PLANTING_DAYS.barley = 125` (May 5, 10 days after the
  catalog window close). After that, `finalPlantingCoverage` returns
  `void_uninsured` and planting fitness ×0.7 unless `finalPlantingOverride`.
- Replant: `replantTriggered`/`replantEconomics` exist in `timing-curves.ts` and
  are consumed in `crop-zones.ts`; a replant creates a new plant work order that
  rebinds seed, labour and a machine (no notice-only path in source).
- Insurance: barley has no `RMA_CROP_PROFILES` entry, so there is no RMA
  prevented-planting indemnity path for barley (`preventedPlantingCentsForCrop`
  takes an `RmaCropId`); the calendar penalty is still applied through
  `finalPlantingCoverage`.

## Findings

- F-07 (Low): field status stand omits barley's final planting day (guide has it).
- No RMA prevented-planting profile for barley (documented NON_RMA boundary).
