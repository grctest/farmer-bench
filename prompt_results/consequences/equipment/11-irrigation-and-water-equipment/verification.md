# Verification — irrigation and water equipment

Source-only audit. No runtime behavior was re-probed: no tests, lint, typecheck,
`lat check`, full check chains, providers, or public-dispatcher calls were executed.
All checks below are static source reads with caller verification. No hashes are
recorded because no probe ran.

## Run identity

Seeds `1`, `2`, `3`; ruleset `standard`; opening scenario per catalog starting fleet
(pivot not in opening fleet; 28-day lead; installed per field); observability `full`;
herd detail; baseline perturbation; standard difficulty; pragmatist stance; 365-day
horizon (730 days for carryover; `realism_v1` for zone/grid-specific water drift).

## Source checks performed

- Catalog row for `irrigation_pivot` read in
  `src/farmbench/catalog/data/equipment.json`: `irrigate_run` + `winterise_irrigation`
  capabilities, T2, 12 L/h, 100 L tank, 28-day lead, 12,000,000¢ — confirmed.
  `EQUIPMENT_OPERATIONS` membership confirmed in `catalog/equipment.ts`.
- Rights/water: `applyIrrigateCompletion`, `irrigationVolumeLitres`,
  `irrigationEnergyKwh`, `irrigationEnergyCostCents`, `irrigationWindowAdvice`,
  `checkIrrigationFeasibility`, `NO_WATER_RIGHT_CODE`, `WATER_RIGHT_EXPIRED_CODE`,
  `acquireWaterRight`, `wellCapacityMm`, `DEFAULT_WELL_FLOW_LPM`,
  `droughtSeverityForState`, `pivotUniformityFactor`, `walkPivotInspection`,
  `parcelSupportsIrrigation` — all read with callers in `water-rights.ts`.
- Winterization/burst: `applyWinteriseCompletion`, `winterisationStatus`,
  `WINTERISATION_DEADLINE_DAY`, `WINTERISATION_COST_CENTS`, `burstActive`,
  `burstPipeOutcome`, `applyBurstToField`, `clearBurstFromField`,
  `pipeBurstIrrigationGate`, `PIPE_BURST_IRRIGATION_CODE`,
  `BURST_PIPE_REPAIR_COST_CENTS`, `BURST_REPAIR_WINDOW_DAYS`,
  `totalBurstRepairCostCents` — all read with callers.
- Water operations: `waterSystemStatus`, `servicePivot`, `PIVOT_SERVICE_COST_CENTS`,
  `PIVOT_SERVICE_GAIN`, `checkStockWater`, `STOCK_WATER_ICE_BREAKING_CENTS`,
  `advanceWaterOpsNight`, `recordWateringRound`, `waterOpsAlerts` — all read with the
  Night caller.
- Sensing/variable: `sensorIrrigationAdvice`, `BASE_MOISTURE_ERROR_MM`,
  `moistureNoiseMultiplier`, `setVariableIrrigation`, `settleVariableIrrigation`,
  `variableIrrigationFactor` — all read; advisory-vs-settled split confirmed.
- Public gates: `assertIrrigationOrderGates`, `waterToolEntries` (`get_water_status`,
  `buy_water_right`, `test_well`, `set_field_setbacks`), `waterOpsToolEntries`
  (`manage_water_ops`) — all read.
- Wear/failure/repair/structures/settlement: `applyMachineWear`, `machineFuelBurnL`,
  `fuelBurnAgainstReserve`, `machineHoursUntilService`, `breakdownHazard`,
  `repairMachine`, `repairQuoteCents`, `applyStructureWeatherDamage`,
  `protectAssetsFromFlood`, `repairInfrastructureAsset`, `infrastructureOverdueDays`,
  `infrastructureFailureCode`, `buildObservation`, `runTick`, `postLedgerEntry`,
  `computeNav`, `scoreFarmRun`, `assertStateInvariants` — all read.

## Symbols verified (with live callers)

All symbols listed above were found in `src/` with at least one live caller or
registration; catalog rows are committed-artifacts. Absence claims (F-W1..F-W6) were
established by reading the nearest gate/handler and searching for downstream readers,
not by assumption.

## Year-boundary and replay assertions (source-derived, not runtime-proven)

- No caller zeroes field water, soil moisture, burst/overdue debt, right expiry,
  condition, drought legacy or damaged output at day-365 rollover (source-derived).
- Duplicate winterization, duplicate burst repair, duplicate fines and duplicate
  completion postings fail safe or are idempotent in the traced seams.
- Water/energy use, repairs, fines, crop sales, receivables, liabilities and NAV post
  once and survive snapshots, replay and rollover.
- These assertions are static: they prove the absence of a reset/double-post writer in
  the traced seams, not that a 730-day run succeeds.

## Unverified items

- Actual 365/730-day runtime termination and numerical NAV trajectories (not probed).
- Refused/drought-damaged output alternate outlets (donation, feed diversion, custom
  irrigation, insurance, salvage, collateral) — gate parity partially verified (F-W5).
- Contamination/fire writers under different names elsewhere in `src/`; the finding is
  that no caller was found from the irrigation/water paths.
- `realism_v1` zone/grid water-drift behavior beyond the standard-ruleset scope.

## Design docs consulted

`lat.md/land-water.md`, `lat.md/machinery-labor.md`, `lat.md/tool-catalog.md`,
`lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`,
`lat.md/agent-readiness.md`, plus root `README.md` and `CHANGELOG.md`. `plans/`,
`deferred/` and prior audits were not used as current truth.
