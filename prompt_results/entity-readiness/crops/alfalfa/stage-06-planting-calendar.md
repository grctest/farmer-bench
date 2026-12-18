# Stage 6 — Planting calendar: right, too early, too late

Verdict: **fully functional**. Evidence: source-verified.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `plant_field`, `schedule_plant` work-order tools; `get_crop_guide`/`get_field_status` deadlines. |
| Reachable | pass | seed lot / cash / machine gates; no hidden state. |
| Executed | pass | `applyPlantCompletion`, zoned `applyZoneCompletion` case 'plant' settle. |
| Effective | pass | date slope, soil gate, void factor, establishment factor all move stand/yield. |
| Observable | pass | `plantingWindowDeadlines`, `ENABLING_TOOL_REQUIRED`, crust/replant alerts. |
| Settled/durable | pass | planting fitness persisted on stand; survives ticks. |
| Repeatable | pass | replant rebinds seed/labour/machine (AF-26-01 limits cut count, not replant). |

## Evidence matrix

| Claim | Source symbol / location | Class |
|---|---|---|
| Aug 10 – Sep 10 window, no optimum published | `alfalfa.json#planting.window` (8/10–9/10), `#optimal_window:null` | committed-artifact |
| `PLANTING_SLOPES.alfalfa` optimal 237, 0.001 early / 0.004 late, 5 °C | `timing-curves.ts:135-142`; `plantingDateYieldFactor` (175), `soilTemperatureGate` (214) | source-verified |
| Final planting day 250 + void factor 0.7 | `timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS:969`, `#FINAL_PLANTING_DAYS:982`, `#finalPlantingCoverage:1020`, `#FINAL_PLANTING_VOID_FACTOR:1033`; consumed `crop-completion.ts:862-867` | source-verified |
| Too-early hot/dry establishment penalty | `crop-quality.ts#alfalfaEstablishmentFactor` (waterFactor <0.3 → 0.55+water; >0.8 → 1−1.5×(water−0.8)); consumed `crop-completion.ts:1066-1072` | source-verified |
| Too-late fall-root/winterkill risk | same `lateFactor` (>day 250 → down to 0.8) plus `FINAL_PLANTING_VOID_FACTOR`, `finalPlantingCoverage` | source-verified |
| `calibratedPlantingYieldFactor` / `calibratedPlantingSoilTempGate` | `timing-curves.ts:402/422` (alfalfa not in the calibrated tier list at 1063; falls back to slopes) | source-verified |
| Crusting / replant work order rebinds resources | `timing-curves.ts#crustingEmergenceLossFraction`, `#replantTriggered`, `#replantEconomics`; `crop-zones.ts:1871/1893`; `registry-work-order-planting.ts:874` `replant` effect | source-verified |
| Insurance prevented-planting uses same calendar | `insurance-engine.ts#policyDeadlineDay`, `#createInsurancePolicy` reads `FINAL_PLANTING_DAYS`; `insurance.ts#insuranceToolEntries` | source-verified |
| Residual herbicide wait / frost gate | `application-constraints.ts#carryoverPlantBackMet`, `water-rights.ts#frostPlantingGate` | source-verified |

## Complete trace

- **Exposed/schema**: `plant_field` carries `cropId`, seed rate, `targetPopulationPerAcre`,
  `planterDepthIn`, `downForcePsi`, `seedLotId`; implausible population refused at
  booking (`registry-work-order-planting.ts:1061-1078`).
- **Reachable/executed**: seed reservation and delivery gate before binding;
  completion writes `plantingFitness`, `populationFactor`, stand valuation;
  zoned fields fan out (`plantZone` with `finalStandFraction`).
- **Effective**: late planting voids coverage → 0.7 fitness; hot/wet seedbed
  reduces `alfalfaEstablishmentFactor`; soil temperature gate refuses zero
  predicted seed quality only (cold seedbed is priced, not a hard block).
- **Observable/recoverable**: `plantingWindowDeadlines` observations with
  `enablingTool:'plant_field'`; replant orders and seed-shortage alerts.
- **Settlement/NAV**: planting posts seed expense once when the order first
  binds (`scheduler/index.ts#runScheduler`); growing/perennial stand valued in NAV.
- **Repeatability**: replant is a new work order with its own id/seed binding.
- **Findings**: none in this stage. The horizon timing of the *first cut* is
  AF-26-02, not a planting-calendar defect.
