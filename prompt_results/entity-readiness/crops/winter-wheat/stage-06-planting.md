# Stage 6 — Planting calendar: right, too early, too late

## What the source does

- **Window**: catalog planting Aug 25 – Oct 5 (optimal Sep 1 – 20); the
  work-order path publishes `plantingWindow` and `optimalWindow` and emits a
  `past_final_planting` warning past day 290 rather than refusing (free will).
- **Timing curves**: `PLANTING_SLOPES.winter_wheat` (`optimalDay: 253` = Sep 10,
  early 0.002/day, late 0.005/day, `minSoilTempC: 4`);
  `CALIBRATED_PLANTING_WINDOWS.winter_wheat` optimum 244–263 (Sep 1–20) with
  late tiers 264–275 (0.005) and 276+ (0.01). `soilTemperatureGate` gates
  emergence/germination against the 4 °C minimum.
- **Settlement**: `crop-completion.ts` uses `calibratedPlantingYieldFactor` (or
  `plantingDateYieldFactor`) for `plantingFitness`, then
  `finalPlantingCoverage` / `FINAL_PLANTING_VOID_FACTOR` (0.7) when planting is
  past day 290 without a `finalPlantingOverride`.
- **Replant**: `crustingEmergenceLossFraction` and `replantTriggered` drive a
  replant recommendation/alert; replanting goes through a new plant work order
  that rebinds seed, labour and a machine (the completion handler creates a new
  stand) rather than a notice.
- **Insurance**: `finalPlantingDayForCrop` and `FINAL_PLANTING_DAYS` are the
  single day-290 authority shared with the insurance engine
  (`insurance-engine.ts#rmaFinalPlantingDay`; `prevented-planting` paths read the
  same calendar).
- **Two-year span**: the planting-then-harvest path is representable in state —
  `createCropStand` stores `plantingYear`; the clock's `yearIndex` carries the
  stand across the Day-365 boundary; `harvestWindowBlock` uses
  `yearIndex*365 + day`. **But a 365-day run never reaches absolute day 551.**

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Aug 25 – Oct 5 / Sep 1 – 20 window and slopes | `winter_wheat.json`; `timing-curves.ts#PLANTING_SLOPES`, `#CALIBRATED_PLANTING_WINDOWS` | source-verified |
| Day-290 final planting + 0.7 void factor | `timing-curves.ts#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR` | source-verified |
| Soil-temperature gate, planting fitness live | `crop-completion.ts` (`plantingFitness`, `germinationFactor`) | source-verified |
| Replant produces a new stand | `crop-completion.ts` / planting work-order completion | source-verified |
| Stand survives the year rollover in state | `phenology.ts#createCropStand` (`plantingYear`), `clock.ts#advancePhase` | source-verified |
| Cross-year harvest reachable | `harvest-gates.ts#harvestWindowBlock` | **blocked in 365-day run (WW-01)** |

## Findings

- **WW-01 (Critical)**: a 365-day run cannot reach the autumn-plant → next-July
  harvest span. The span is representable in code but unreachable in the default
  horizon; use `season --days 730`.
- **WW-03 (High)**: the published window's start/end day-of-year must carry the
  offset so the agent can plan the cross-year booking.

## Regression scenarios

- Positive (730-day): plant day 250 (year 0), stand persists across the rollover,
  `harvest_field` succeeds at absolute day 551–566; planting at day 295 incurs
  the 0.7 void factor.
- Negative (365-day): planting wins, but `harvest_field` returns
  `OUTSIDE_HARVEST_WINDOW` with `requiredHorizonDays: 730`.

