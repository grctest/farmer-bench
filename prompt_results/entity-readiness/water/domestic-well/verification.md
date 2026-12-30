# Verification

Static verification performed 2026-12-29 against the current `src/` and `lat.md/` trees for `prompts/plan-prompt/water-01-domestic-well.md`. No fixed-seed dispatcher probe was executed; no `bun test` / check chain / provider call was run. All statements below are evidence class **source-verified** unless marked historical.

## Fixed run context

- Seed: `domestic-well-audit-01`
- Ruleset: `standard`
- Opening scenario: canonical opening, `F-001` on `home_place_40` (40 ac, features `home_yard`, `shed`, `hopper`)
- Horizon: 365 days, four-phase clock

## Docs read first

All non-test `lat.md/*.md` root docs, plus `README.md` and `CHANGELOG.md`. Focus set: `lat.md/land-water.md`, `lat.md/catalog-domains.md`, `lat.md/weather.md`, `lat.md/crops.md`, `lat.md/information-programs.md`, `lat.md/scoring.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`.

## Source symbol anchors resolved

| Anchor | File | Symbol | Exported | Live caller |
|---|---|---|---|---|
| `src/farmbench/catalog/data/water/water.json` | present | `domestic_well` row | n/a | `loadWaterCatalog` |
| `src/farmbench/catalog/water.ts#loadWaterCatalog` | yes | yes | yes | `catalog/loader.ts` |
| `src/farmbench/catalog/water.ts#parseWaterCatalog` | yes | yes | yes | `loadWaterCatalog` |
| `src/farmbench/catalog/water.ts#waterSourceById` | yes | yes | yes | `tools/registry/water.ts` |
| `src/farmbench/catalog/water.ts#waterSourceReliableFlowLpm` | yes | yes | yes | `buy_water_right` |
| `src/farmbench/catalog/water.ts#waterSourceDroughtAvailability` | yes | yes | yes | `selectWaterSource`, `get_water_status`, `droughtAvailabilityForSource` |
| `src/farmbench/catalog/water.ts#waterSourceCostCents` | yes | yes | yes | `selectWaterSource`, `get_water_status` |
| `src/farmbench/catalog/water.ts#selectWaterSource` | yes | yes | yes | `get_water_status`, `fieldDecisionProjection` |
| `src/farmbench/engine/water-rights.ts#acquireWaterRight` | yes | yes | yes | `buy_water_right` |
| `src/farmbench/engine/water-rights.ts#wellCapacityMm` | yes | yes | yes | `checkIrrigationFeasibility`, `applyIrrigateCompletion`, `get_water_status` |
| `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` | yes | yes | yes | `assertIrrigationOrderGates`, `fieldDecisionProjection` |
| `src/farmbench/engine/water-rights.ts#irrigationVolumeLitres` | yes | yes | yes | `applyIrrigateCompletion`, `irrigationEnergyKwh` |
| `src/farmbench/engine/water-rights.ts#irrigationEnergyKwh` | yes | yes | yes | `irrigationEnergyCostCents` |
| `src/farmbench/engine/water-rights.ts#irrigationEnergyCostCents` | yes | yes | yes | `applyIrrigateCompletion`, `get_water_status` |
| `src/farmbench/engine/water-rights.ts#irrigationStageWeight` | yes | yes | yes | `applyIrrigateCompletion`, `irrigationWindowAdvice` |
| `src/farmbench/engine/water-rights.ts#irrigationWindowAdvice` | yes | yes | yes | `get_water_status`, `fieldWaterBudgetView`, `inspect_pivot` |
| `src/farmbench/engine/water-rights.ts#frostPlantingGate` | yes | yes | yes | `registry-work-order-planting.ts` |
| `src/farmbench/engine/water-rights.ts#frostProtectionOutcome` | yes | yes | yes | `water-operations.ts#advanceWaterOpsNight` |
| `src/farmbench/engine/water-rights.ts#winterisationStatus` | yes | yes | yes | `get_winterisation_status`, `applyIrrigateCompletion` path, observation alerts |
| `src/farmbench/engine/water-rights.ts#burstPipeOutcome` | yes | yes | yes | `agronomy-field-weather.ts`, `repair_burst_pipe`, `settleAgronomyCharges` |
| `src/farmbench/engine/water-rights.ts#BURST_PIPE_REPAIR_COST_CENTS` | yes | yes | yes | `repair_burst_pipe`, alerts, `labour-management.ts` |
| `src/farmbench/engine/water-rights.ts#fieldWaterSetbackCheck` | yes | yes | yes | `applyIrrigateCompletion`, `assertIrrigationOrderGates` |
| `src/farmbench/engine/water-rights.ts#fieldWaterBudgetView` | yes | yes | yes | `tools/registry/observability.ts` |
| `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures` | yes | yes | yes | `set_field_setbacks` |
| `src/farmbench/engine/water-rights.ts#applyWinteriseCompletion` | yes | yes | yes | `crop-completion.ts:1778`, `registry-work-orders.ts` |
| `src/farmbench/engine/water-rights.ts#pipeBurstIrrigationGate` | yes | yes | yes | `applyBurstFromField` |
| `src/farmbench/engine/water-rights.ts#applyBurstToField` | yes | yes | yes | `agronomy.ts:2391` |
| `src/farmbench/engine/water-rights.ts#clearBurstFromField` | yes | yes | yes | `repair_burst_pipe` |
| `src/farmbench/engine/water-rights.ts#frostGuardActiveOn` | yes | yes | yes | `advanceWaterOpsNight`, `manage_water_ops status`, field status |
| `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation` | yes | yes | yes | `set_variable_irrigation` |
| `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice` | yes | yes | yes | `schedule_irrigation` |
| `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight` | yes | yes | yes | `agronomy.ts:1294`, `labor-system.ts:578` |
| `src/farmbench/tools/registry/water.ts#waterToolEntries` | yes | yes | yes | `tools/registry.ts` assembly |
| `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater` | yes | yes | yes | `agronomy-field-weather.ts` |
| `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` | yes | yes | yes | `dailyTileDrainageMm`, `drainedWaterloggingFactor` |
| `src/farmbench/engine/community.ts#waterSetbackGate` | yes | yes | yes | `get_drift_risk` |
| `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` | yes | yes | yes | `buildObservation` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | tick observation |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | all water postings |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | harness |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | `runTick` |

## Tool registration / reachability

| Tool | Order | Domain | Phase | Action | Available predicate | Prerequisite |
|---|---|---|---|---|---|---|
| `get_water_status` | 103 | water | `*` | `get_status` | none | none |
| `buy_water_right` | 104 | water | `M/A/E` | `buy_water_right` | none | none |
| `test_well` | 105 | water | `M/A/E` | `test_well` | none | none |
| `set_field_setbacks` | 105.2 | water | `M/A/E` | `set_field_setbacks` | none | none |
| `manage_water_ops` | 105.1 | water | `M/A/E` | `manage_water` (`frost,trough,heater,pivot,outlet,block,unblock,status,winterise`) | none | none |
| `irrigate_field` | 15.1 | field_work | `M/A/E` | `irrigate` | none | none |
| `winterise_irrigation` | 15.15 | field_work | `M/A/E` | `winterise` | none | none |
| `inspect_pivot` | 15.16 | field_work | `*` | `inspect` | none | none |
| `set_variable_irrigation` | 146 | field_work | `M/A/E` | `set_variable_irrigation` | none | none |
| `schedule_irrigation` | 146.5 | field_work | `M/A/E` | `schedule_irrigation` | none | none |
| `schedule_fertigation` | 147 | field_work | `M/A/E` | `schedule_fertigation` | none | none |
| `get_winterisation_status` | 59.97 | operations | `*` | `get_winterisation_status` | none | none |
| `repair_burst_pipe` | 59.98 | operations | `M/A/E` | `repair_burst_pipe` | none | none |
| `get_drift_risk` | 91 | community | `*` | `get_drift_risk` | none | none |

Each name is registered exactly once; no duplicate/placeholder/shadow entry found.

## Constants verified

| Constant | Value | Location |
|---|---|---|
| `LITRES_PER_ACRE_MM` | `4_046.8564224` | `engine/water-rights.ts` |
| `LITRES_PER_ML` | `1_000_000` | `engine/water-rights.ts` |
| `DEFAULT_ANNUAL_LIMIT_ML` | 25 | `engine/water-rights.ts` |
| `DEFAULT_WELL_FLOW_LPM` | 3_000 | `engine/water-rights.ts` |
| `DEFAULT_ENERGY_KWH_PER_ML` | 1.8 | `engine/water-rights.ts` |
| `DEFAULT_ELECTRICITY_CENTS_PER_KWH` | 12 | `engine/water-rights.ts` |
| `DEFAULT_PUMP_EFFICIENCY` | 0.65 | `engine/water-rights.ts` |
| `WINTERISATION_DEADLINE_DAY` | 280 | `engine/water-rights.ts` |
| `WINTERISATION_COST_CENTS` | 6_000 | `engine/water-rights.ts` |
| `BURST_PIPE_REPAIR_COST_CENTS` | 65_000 | `engine/water-rights.ts` |
| `BURST_REPAIR_WINDOW_DAYS` | 21 | `engine/water-rights.ts` |
| `FROST_PROTECTION_COST_CENTS` | 18_000 | `engine/water-rights.ts` |
| `MAX_WATER_RIGHT_YEARS` | 10 | `tools/registry/water.ts` |
| `WELL_TEST_COST_CENTS` | 25_000 | `tools/registry/water.ts` |
| `PIVOT_SERVICE_COST_CENTS` | 6_000 | `engine/water-operations.ts` |
| `MAX_FROST_ARMS_PER_NIGHT` | 4 | `engine/water-operations.ts` |

## lat.md references checked

`land-water.md`, `catalog-domains.md`, `weather.md`, `crops.md`, `information-programs.md`, `scoring.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `README.md`, `CHANGELOG.md` — all present. No unresolved `#Heading` anchor was asserted.

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors resolved | all listed anchors resolve and are exported |
| Cited source files | `catalog/water.ts`, `catalog/data/water/water.json`, `catalog/schemas.ts`, `catalog/loader.ts`, `engine/water-rights.ts`, `engine/water-operations.ts`, `engine/variable-irrigation.ts`, `engine/sensor-irrigation.ts`, `engine/tile-drainage.ts`, `engine/community.ts`, `engine/agronomy-field-weather.ts`, `engine/agronomy.ts`, `engine/agronomy-charges.ts`, `engine/crop-completion.ts`, `engine/observe-alerts.ts`, `engine/observe-views.ts`, `engine/observe.ts`, `engine/scoring.ts`, `engine/ledger.ts`, `engine/tick.ts`, `engine/state/water-state.ts`, `engine/state/invariants.ts`, `engine/state/invariants-sensing-marketing-water.ts`, `engine/state/invariants-extra.ts`, `tools/registry.ts`, `tools/registry/water.ts`, `tools/registry/water-operations.ts`, `tools/registry/field-work.ts`, `tools/registry/field-work-irrigation-gates.ts`, `tools/registry/infrastructure.ts`, `tools/registry/observability.ts`, `tools/registry/crop-animal-expansion.ts`, `tools/registry/community.ts`, `tools/registry/labor.ts`, `tools/registry-work-orders.ts`, `tools/registry-work-order-planting.ts` — all present |
| Zero-caller anchors | 0 (every symbol cited in the prompt has a live caller or is documented advisory) |
| Unreachable-by-construction gates | 1 (`home_yard` setback breach, DW-04) |
| Runtime probes | none — runtime behaviour **not re-probed** |
| Model providers / `bun test` / check chain | none run |
