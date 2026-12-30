# Stage 5 — Water and infrastructure

## Verdict

**Functional** (source-verified) for the water/irrigation/drainage/infrastructure
loop. Rights, volume/flow gates, pumping energy, drainage, winterisation, burst
pipe gate/repair and the infrastructure asset lifecycle all have live handlers and
Night callers. No new defect specific to this stage.

## Evidence matrix

| Gate | Tool / action | Registration & schema | Handler → engine mutation | Night caller | Persisted / invariant | Observation / ledger | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Buy water right | `buy_water_right` (`water`, order 104) | accepts `fieldId`, `sourceId`/`source`, `years`, `dry_run` | `acquireWaterRight`; cost `annual_limit_ml*2500 + max_flow_lpm*100 + field.acres*1000` per year | — | `water.rights` + `water.wells`; one right per field | ledger expense; `droughtSeverity` advice | `acquireWaterRight` | source-verified |
| Water status | `get_water_status` (`water`, order 103) | read-only | `checkIrrigationFeasibility`, `winterisationStatus` | — | — | volume/flow/energy | `checkIrrigationFeasibility` | source-verified |
| Test well | `test_well` (`water`, order 105) | accepts `fieldId` | well capacity/condition test | — | `water.wells` | yield report | — | source-verified |
| Tile drainage | `install_tile` (`field_work`, order 19) | `installTile` | `installTile`; `DEFAULT_TILE_SYSTEM` | `advanceInfrastructureNight` / soil flux | `field.drainage.tileInstalled`, condition | trafficability/drainage | `installTile` | source-verified |
| Tile blowout repair | `repair_burst_pipe` (`infrastructure`, order 59.98) | `burstActive` gate | `repairTileBlowout` / `clearBurstFromField` | Night sets `burstCostPosted` | clears stamp once | ledger `repairs` only when not pre-posted | `repairTileBlowout`, `burstPipeOutcome` | source-verified |
| Winterise | `winterise_irrigation` (`field_work`, order 15.15) | accepts `fieldId` | writes `winterisedYearIndex`/`winterisedDay` | `winterisationStatus` | per-year stamp | `BURST_PIPE` notice if missed | `winterisationStatus` | source-verified |
| Winterisation status | `get_winterisation_status` (`infrastructure`, order 59.97) | read-only | `winterisationStatus` | — | — | `overdue`, `dueDay` | `winterisationStatus` | source-verified |
| Register asset | `register_infrastructure_asset` (`infrastructure`, order 59.91) | `infrastructureRegistrationCostCents` | appends asset | `advanceInfrastructureNight` | `extendedSystems.infrastructure.assets` | ledger `structures`/capex | `advanceInfrastructureNight` | source-verified |
| Inspect asset | `inspect_infrastructure_asset` (`infrastructure`, order 59.92) | read-only | reads condition/due | — | — | `failed`, `dueDay`, `repairCostCents` | `infrastructureBlocksField` | source-verified |
| Repair asset | `repair_infrastructure_asset` (`infrastructure`, order 59.93) | condition < 100 | clears failure via repair helper | `advanceInfrastructureNight` | condition restored | ledger `repairs` | `infrastructureBlocksField` | source-verified |
| Infrastructure status | `get_infrastructure_status` (`infrastructure`, order 59.94) | read-only | lists assets, blocked fields | — | — | `infrastructureBlocksField` | `infrastructureBlocksField` | source-verified |
| Power | `get_power_status` (`operations`, order 80) | read-only | `powerAvailable`, generator condition | `advancePowerNight` | `extendedSystems.power` | outage cause, fuel | `advancePowerNight` | source-verified |

## Trace

- **Rights & flow**: `acquireWaterRight` creates a right and a well per field; the
  well keeps a permanent design `capacityLpm`, the transient drought discount is
  applied only at `checkIrrigationFeasibility` / settlement via `waterSourceDailyCapacityLpm`.
  Zero deliverable capacity is rejected, never persisted as a zero-capacity well.
- **Pumping energy**: pumping energy is derived from `energyKwhPerMl` on the well;
  `energyCostCentsPerKwh` is ignored as a caller override (`ignoredArgs`).
- **Drainage / trafficability**: `installTile` sets `tileInstalled` and the system;
  `effectiveDrainageCoefficientMmPerDay` reduces flow on blowout (0.15), blocked
  outlet (0.25) and wear. `infrastructureBlocksField` blocks a field when a failed
  drainage asset is field-bound or farm-wide.
- **Winterisation / burst**: `winterisationStatus` is overdue after
  `WINTERISATION_DEADLINE_DAY`; `agronomy-field-weather` (Night) evaluates
  `burstPipeOutcome` on cold snaps and stamps `burstUntilDay` + `burstCostPosted`;
  `checkIrrigationFeasibility` and settlement share `applyBurstFromField`, so a
  bursted field cannot be irrigated. `repair_burst_pipe` clears the stamp and only
  posts the bill when Night did not already post it (idempotent).
- **Infrastructure Night**: `advanceInfrastructureNight` runs from the automation
  Night system (`automation.ts:574`) and promotes assets to `failed` when condition
  crosses `STRUCTURE_FAILED_CONDITION_PCT`; repairs clear the failure.

## Gaps

- No blocking source defect was re-derived in this stage.
- Runtime probe: not performed.
