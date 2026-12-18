# Stage 6 — Planting calendar: right, too early, too late

**Result: partially functional** (P gate partial: insurance final-planting gate missing).
Gates E/R/X/F/O/S pass.

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Window May 15 – Jul 5, optimum May 25 – Jun 20 | `catalog/data/crops/sorghum.json#planting.window/#optimal_window`; `catalog/crops.ts#cropCalendarWindow` | source-verified |
| Late-spring optimum slope | `engine/timing-curves.ts#PLANTING_SLOPES.sorghum` (`optimalDay 145`, 0.003 early / 0.006 late, `minSoilTempC 12`); `#CALIBRATED_PLANTING_WINDOWS.sorghum` (`145..171`, 12 °C, late tier from 172 at 0.006/day) | source-verified |
| Live timing factors | `engine/timing-curves.ts#plantingDateYieldFactor`, `#calibratedPlantingYieldFactor`, `#soilTemperatureGate`; consumed at `crop-completion.ts:850-855` and `:1027` | source-verified |
| Final planting day 170 | `timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.sorghum = 170`, merged into `#FINAL_PLANTING_DAYS`; `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR = 0.7` applied at `crop-completion.ts:861-868`; exposed by `get_crop_guide` at `observability.ts:1714-1716` | source-verified |
| Too-early cold soil → crusting/stand kill | `timing-curves.ts#crustingEmergenceLossFraction`, `#crustingStandFactor`; `engine/crop-zones.ts:1870` | source-verified |
| Insurance prevented-planting uses day-170 calendar | **Missing**: `engine/calibrated-finance.ts#RMA_CROP_PROFILES` has no `sorghum`; `insurance-engine.ts#createInsurancePolicy` stamps `finalPlantingDay` only for RMA crops, and `tools/registry/insurance.ts:732-742` gates on `policy.finalPlantingDay !== undefined` | **defect SG-04** |
| Jul 5 + 1,300 GDD reaches maturity before frost | Source-derived arithmetic only; not runtime-probed (see `verification.md`) | not verifiable |

## Full trace

- **Public tools.** `plant_field` (field_work, action `plant`, phase M/A),
  `start_work_order`/`activate_work_order`, `get_crop_guide`,
  `get_replant_status`, `file_insurance_claim`/`manage_insurance`,
  `get_observation` deadlines. `plant_field` schema accepts `cropId`, `acres`,
  `seedRate`, `varietyId`, `zoneId`/`zones[]`, `finalPlantingOverride`.
- **Registration/availability.** Single entries; `plant_field` binds or queues via
  `registry-work-order-planting.ts#createPlantingWorkOrder`; `finalPlantingDayForCrop`
  is echoed in tool output and deadline lists.
- **Handlers.** `crop-completion.ts#applyPlantCompletion` (planting fitness,
  `finalPlantingCoverage`, seedbed, seed-lot identity, stand creation via
  `phenology.ts#createCropStand`).
- **Engine mutation.** `createCropStand` stamps `gddTarget = 1300`,
  `baseTempC = 10`, `upperTempC = 38`, `predictedFloweringDay`,
  `targetPlantsPerAcre`; the work order consumes seed on first bind
  (`scheduler/index.ts#runScheduler`).
- **Scheduler/Night caller.** `createSchedulerSystem` dispatch; per-phase
  `agronomy` advances GDD only while trafficable and the thermal gate is open.
- **Persisted state/invariants.** `CropStand.plantingDay/Year`, `.gddTarget`,
  `.plantingFitness`, `.populationFactor`; `WorkOrder.effectData`;
  `assertStateInvariants`.
- **Observation/alert.** `tools/work-order-planning.ts#plantingWindowDeadlines`
  emits `planting_window` deadlines with `enablingTool: 'plant_field'`;
  `get_field_status` publishes `predictedFloweringDay`, `daysBehind`, frost margin.
- **Ledger/NAV.** Seed cost posts on bind; insurance premium posts via
  `insurance-engine.ts#createInsurancePolicy`; growing-crop mark enters NAV through
  `scoring.ts#growingCropValueCents`.

## Source-derived Jul 5 check (not runtime-probed)

`DEFAULT_FROST_DAY = 290` (Jan DOY = Oct 17 → run day 231); Jul 5 is run day 127
(DOY 186). At the published advisory `CALIBRATED_DAILY_GDD = 12`, maturity-stage
crossing at `0.95 × 1300 = 1235` GDD needs ~103 days → run day ~230, one day before
frost. `frostEscapeProjectionFor` instead uses the full 1,300 target (108 days →
run day 235) and reports `frostRisk: true`. The projection is explicitly advisory;
actual weather-driven GDD was not probed. Also, Jul 5 (DOY 186) is 16 days past the
day-170 final-planting deadline, so coverage is correctly `void_uninsured` and
fitness is multiplied by `FINAL_PLANTING_VOID_FACTOR = 0.7`.
