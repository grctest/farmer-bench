# Gate 3 - Progressive and bounded

Do seed error, emergence loss, wear, fuel, compaction and breakdown worsen under explicit
clamps and integer settlement?

## Trace record

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `calibrate_equipment`, `clean_implement`, `repair_machine`, `refuel`, `schedule_maintenance` **[source-verified]** |
| Registration/availability predicate | as Gate 1; `calibrationKindsForMachine` restricts kinds per catalog machine |
| Handler | `tools/registry-work-order-planting.ts#createPlantingWorkOrder`; `tools/registry/machinery-logistics.ts#calibrateToolEntry` |
| Engine mutation | `engine/crop-completion.ts#applyPlantCompletion`; `engine/calibration.ts`; `engine/machinery.ts#applyMachineWear`, `#breakdownHazard`, `#machineFuelBurnL`; `engine/crop-operations.ts#compactionAfterPass`; `engine/soil-grading.ts#compactionUplift` |
| Scheduler/Night caller | `engine/scheduler/index.ts#runScheduler` (productive hours), `engine/machinery-system.ts#createMachinerySystem` |
| Persisted state | stand population/quality, field compaction, machine condition/hours, fuel tank, ledger |
| Observation/alert | `PLANTER_UNCALIBRATED`, `SERVICE_DUE`, `FUEL_RESERVE_LOW`, compaction/soil report |
| Recovery action | calibrate, clean, repair, service, refuel |
| Buyer/disposal gate | lot grade/price; machine quote |
| Ledger/NAV settlement | fuel/repair postings; yield and NAV effects |
| Exact source symbol | `engine/calibration.ts#calibrationFuelUpliftPct`, `#planterSeedErrorPct` |
| Evidence class | source-verified |

## Published clamps

| Quantity | Clamp | Symbol |
|---|---|---|
| Planter seed error | 12% (`0.12`) | `calibration.ts#UNCALIBRATED_SEED_ERROR_PCT` |
| Uneven-emergence quality penalty | `min(1, error^2)` = 1.44% at 12% | `#unevenEmergencePenaltyPct` |
| Seed-lot establishment factor | floor 0.4 | `crop-completion.ts#seedLotEstablishmentFactor` |
| Planter depth factor | floor 0.35; 0.4 below 0.25 in | `timing-curves.ts#planterDepthFactor` |
| Downforce establishment | floor 0.85 | `crop-interventions.ts#downForceEstablishmentFactor` |
| Population response | floors 0.35 (thin) / 0.6 (crowded) | `timing-curves.ts#populationYieldFactor` |
| Wear per pass | max 5 condition points | `machinery.ts#applyMachineWear` |
| Weather wear | mud 2.5x, frozen 1.6x, forced work 1.5x | `machinery.ts#weatherWearMultiplier` |
| Breakdown hazard | standalone 0.25; uplifted total 0.6 | `#breakdownHazard`, `#machineBreakdownProbability` |
| Compaction uplift | 0..0.25 | `soil-grading.ts#compactionUplift` |
| Field compaction | `min(1, wetBase + uplift)`; wet base +0.15 above 0.85 WFPS | `crop-operations.ts#compactionAfterPass` |
| Fuel reserve | 5 L; dry draw pauses the order | `machinery.ts#FUEL_TANK_RESERVE_L`, `#fuelBurnAgainstReserve` |
| Calibration fuel uplift | planter 8%, sprayer 5%, combine 5%, tyres 8%, cultivator 3%, combined cap 1.0 | `calibration.ts#calibrationFuelUpliftPct` |
| Calibration interval | planter 365 days | `#CALIBRATION_INTERVAL_DAYS` |

## Gate-specific proof

- Progression: an overdue planter thins the persisted stand population by exactly
  `1 - 0.12` and lowers `seedQuality` by the squared-error penalty; a lapsed 365-day stamp
  re-enters the same branch on the next crop year.
- Wear: each pass adds `hours * wearFactor * 0.1` capped at 5, with `wearFactor` 0.5 (or 4
  when freezing) times the fuel-quality uplift. Hours accumulate on the implement even when
  its catalog `fuel_capacity_l` is null.
- Fuel: burn is bounded by the tank draw and the 5 L reserve; a dry tank pauses the order
  instead of wearing the machine on that tick.
- Compaction: persisted to `field.compaction` and bounded to 0..1; wet ground raises the
  base; deep compaction carries 90% per year (`soil-grading.ts#DEEP_COMPACTION_ANNUAL_PERSISTENCE`).
- Breakdown: one seeded roll per machine per phase on the `machinery` stream with the
  condition/hours hazard.
- Defect: the planter calibration fuel uplift is resolved from the power unit's
  `calibrationDays` (`machinery-system.ts#regimeFuelUplift` is called with the tractor inside
  the `isPowerUnit` branch), so the 8% planter debit applies even after the planter is
  calibrated and can never be cleared by calibrating the planter. The fouling uplifts
  (`foulingFuelUpliftPct`, `foulingWearUpliftPct`) are bounded but have no caller.

**Verdict: Partially functional.** All named losses are clamped and integer-settled within
their own helpers, but the planter fuel debit is bound to the wrong machine and the fouling
uplifts never reach settlement.
