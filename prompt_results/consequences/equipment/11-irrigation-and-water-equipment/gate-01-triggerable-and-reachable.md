# Gate 1 - Triggerable and reachable

Public irrigation, water, winterisation, maintenance, infrastructure and Night
paths must reach every missed run, wrong rate, freeze, burst, right expiry and
pump/structural failure. All rows are **source-verified** unless marked.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `irrigate_field` (field_work, order 15.1), `winterise_irrigation` (15.15), `inspect_pivot` (15.16), `schedule_irrigation` (146.5), `schedule_fertigation` (147), `set_variable_irrigation` (146), `buy_water_right` (104), `test_well` (105), `get_water_status` (103), `set_field_setbacks` (105.2), `manage_water_ops` (105.1: frost, trough, heater, pivot, outlet, block, unblock, status, winterise), `get_winterisation_status` (59.97), `repair_burst_pipe` (59.98), `register_infrastructure_asset` (59.91), `inspect_infrastructure_asset` (59.92), `repair_infrastructure_asset` (59.93), `get_infrastructure_status` (59.94), `repair_structure` (46.5), `sell_structure` (46.6), `repair_machine` (46), `buy_machine`, `activate_work_order`, `recalibrate_sensor` (46.75), `manage_livestock` water actions |
| Registration/availability predicate | All water entries are phase-gated only (`water` group phase `*` for status, `M/A/E` for mutations); no farm-state filter hides `irrigate_field` [source-verified `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`]. Ordering runs `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` (failed well/pump, `checkIrrigationFeasibility`, setback). Activation runs `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`: only a machine whose catalog row carries `irrigate_run`/`winterise_irrigation` may perform the order. |
| Handler | `src/farmbench/tools/registry/water.ts#waterToolEntries`; `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`; `src/farmbench/tools/registry/field-work.ts` (`irrigate_field`, `winterise_irrigation`, `inspect_pivot`); `src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder`, `#createWinteriseIrrigationWorkOrder`; `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` |
| Engine mutation | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`, `#applyWinteriseCompletion`, `#applyBurstToField`, `#clearBurstFromField`, `#acquireWaterRight`, `#resolveIrrigationCallerInputs`; `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight`, `#servicePivot`, `#checkStockWater`, `#armFrostProtection`, `#installTroughHeater`; `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset`, `#repairInfrastructureAsset`, `#advanceInfrastructureNight` |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` advances orders; `src/farmbench/engine/labor-system.ts#runNightDomainPasses` calls `#advanceWaterOpsNight` at line 546; `src/farmbench/engine/automation.ts#runNightAutomations` calls `advanceInfrastructureNight`; `src/farmbench/engine/agronomy.ts` runs the Night burst check; `src/farmbench/engine/machinery-system.ts` runs wear, breakdown, fuel and pivot fire |
| Persisted state | `WaterState.rights[].usedMl`, `expiresYearIndex`, `curtailmentPct`, `allocationMl`; `WaterState.wells[].capacityLpm/condition`; `irrigationEvents[]`; field `soil.waterMm`, `zones[].soilWaterMm`, `pivotUniformityPct`, `burstUntilDay`, `burstCostPosted`, `winterisedYearIndex/Day`, `frostGuardOrdinal/SurvivalFactor`, `vriSettlement`; `extendedSystems.waterOps.frostArms/troughChecks/heatedTroughs`; `extendedSystems.infrastructure.assets[].failed`, `runoffStamps`; `sensors[].drift/accuracy`; structures condition |
| Observation/alert | `waterSystemStatus`, `winterisationStatus`, `burstPipeOutcome`, `waterOpsAlerts`, `fieldDecisionProjection.waterService`, `get_water_status`, `get_winterisation_status`, `get_infrastructure_status`, infrastructure due/failure notices, `PIPE_BURST_ACTIVE`, `PIVOT_UNIFORMITY`, `IRRIGATION_OVERAPPLICATION`, `PUMP_DEPENDENT_ORDER_BLOCKED` |
| Recovery action | Irrigate, winterise, service pivot, repair burst, repair well/pump, repair water system, trough heater, ice-breaking, sensor recalibrate, frost arm |
| Buyer/disposal gate | Crop lot grade/sale paths; structure, machine and water-right NAV; `sell_structure`, `sell_machine` |
| Ledger/NAV settlement | Pumping electricity (`utilities`/`cash`); repairs (`repairs`/`cash`); winterisation (`utilities`/`cash`); pivot purchase (`equipment` or loan); water right (`land`/`cash`); NAV buckets machinery, structures, waterRights, infrastructureAssetNavCents |
| Exact source symbol | `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` |
| Evidence class | source-verified |

**Verdict: PASS with reachability gaps.** Every failure class in the prompt has
at least one reachable public path except the burst-spill containment path and
crop-source contamination:

- **Breakdown** - pivot breakdown: `machinery-system.ts#breakdownHazard` →
  `rollBreakdown` → `outOfService` and order pause
  (`pauseWorkOrder 'machine breakdown'`). Pump/well failure: register the asset
  (`register_infrastructure_asset`), let Night roll it
  (`infrastructure-assets.ts#advanceInfrastructureNight`), then
  `repair_infrastructure_asset`. Reachable.
- **Misuse** - over-watering is bounded by `SOIL_SATURATED` in
  `checkIrrigationFeasibility`; under-watering below wilting with no stand is
  `BELOW_WILTING_POINT`; wrong window is informed by
  `irrigationWindowAdvice`; well/right exceedance is
  `WELL_CAPACITY_EXCEEDED`/`WATER_RIGHT_EXCEEDED`. Reachable.
- **Wrong configuration** - forged field id returns `UNKNOWN_FIELD`; caller
  `uniformityPct`/`growthStage` are echoed as ignored by
  `resolveIrrigationCallerInputs`; expired right is refused at order time as
  `NO_WATER_RIGHT` and refined at completion to `WATER_RIGHT_EXPIRED`. Reachable.
- **Contamination** - livestock water nitrate/salinity (`waterQualityFromTest`
  → `drinkableWaterShare`) is reachable; crop/source contamination has no
  persisted state or refusal in `resolveWaterCallerInput` (see Gate 8).
- **Fire** - `machinery-system.ts#rollMachineFireIgnition` →
  `applyMachineFireDamage` → `settleMachineFireCleanup` and
  `settlePivotFireExposure` for a burned `irrigation_pivot`. Reachable.
- **Spill** - over-application is disclosed and charged; the burst-spill
  containment path is **not reachable**: `clearBurstWithSpillContainment` and
  `applyBurstSpillContainmentIfEnabled` have no caller outside
  `water-operations.ts`, and `repair_burst_pipe` calls `clearBurstFromField`
  only.
- **Structural** - machine breakdown grounds the pivot; storm damage to the
  `water_system` structure via `applyStructureWeatherDamage`; well/pump
  registration failure. Reachable.
- **Safety** - operator qualification applies through
  `operatorQualifiedForOperation`; there is no dedicated electrical/freeze
  certification gate for pivot or water-system repair.

## Reachability notes

- The pivot is **not** in the opening fleet [source-verified
  `equipment.json.starting_fleet`]. Opening cash is 10,000,000c
  (`scenario.ts#STARTING_CASH_CENTS`) against a 12,000,000c pivot, so the
  purchase requires financing (`buy_machine financed`) or other income. The
  catalog carries a 28-day lead time and no used/lease price.
- The opening field `F-001` is on `home_place_40` with `home_yard`, so
  `water-rights.ts#parcelSupportsIrrigation` is true and the first irrigation
  order lazily creates a default 25 ML right and 3,000 LPM-capped well through
  `ensureFieldWater` [source-verified].
- The opening `water_system` structure exists, but no `well`/`pump`
  infrastructure asset exists until the agent pays 100,000c each to register
  one [source-verified `scenario.ts#OPENING_INFRASTRUCTURE`,
  `infrastructure-service.ts#infrastructureRegistrationCostCents`].
