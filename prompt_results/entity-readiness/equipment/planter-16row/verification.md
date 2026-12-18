# Verification — 16-row planter (`planter_16row`)

## What was verified

Every material claim is labelled **source-verified** (read from current `src/`), **committed-artifact** (checked-in catalog/data), **runtime-probed** (executed run) or **historical** (earlier report/prompt note). This is a source-only audit: no `bun test`, no check chain and no live model provider were run. No fixed-seed 365-day dispatcher probe was authorized; runtime behavior was **not re-probed** and is never claimed as successful.

## Sources inspected

Design intent, read first: all non-test Markdown directly under `lat.md/` (notably `machinery-labor`, `catalog-loaders`, `catalog-domains`, `crops`, `crop-operations`, `precision-agronomy`, `land-water`, `finance`, `state-model`, `invariants`, `scheduler`, `season-workflows`, `tool-catalog`, `tool-plumbing`, `tools`, `scoring`, `simulation`) plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were used only as historical indices, not as current status.

Current source inspected (symbol level):

- `src/farmbench/catalog/data/equipment.json` (`planter_16row` row) and `catalog/equipment.ts#parseEquipmentCatalog`, `EQUIPMENT_OPERATIONS`, `MachineSchema`.
- `src/farmbench/engine/machinery.ts`: `applyMachineWear`, `weatherWearMultiplier`/`terrainFuelUplift`, `machineWorkRateFactor`, `breakdownHazard`, `machineBreakdownProbability`, `machineGrounded`/`GROUNDED_CONDITION`, `checkMachineConfigure`, `ATTACH_SWITCH_HOURS`/`SWITCH_TRAVEL_KMH`, `machineHoursUntilService`, `MACHINE_SERVICE_INTERVAL_HOURS`/`MACHINE_SERVICE_DISTANCE_KM`, `repairQuoteCents`/`repairDowntimeDays`/`repairPartsDelayDays`/`machineRepairQuote`, `MACHINE_FACTORY_OPTIONS`/`resolveFactoryOptions`/`factoryOptionsAdjustments`/`factoryOptionCapabilityMismatch`, `resaleValueAtCondition`/`realisticResaleValueCents`/`withRecomputedResale`/`machineBookValueCents`, `auctionRealisedGrossCents`/`auctionMeetsReserve`/`auctionSettlement`/`auctionHammerWithReserve`, `machineFuelBurnL`/`dieselQuoteCentsPerL`, `coldStartFailureRisk`/`COLD_START_UPSET_PCT`, `machineColdExposureLossPct`/`MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`.
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`: night wear/breakdown pass, `applyCalibrationConsequences`, `applyMachineLayUp`, `applyMachineColdExposure`, `applyMachineOdometer`, `repossessExpiredLeases`, `MACHINE_LAY_UP_COST_CENTS`.
- `src/farmbench/engine/calibration.ts`: `CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS`, `CALIBRATION_WORKER_HOURS`, `calibrationOverdue`, `planterSeedErrorPct`, `unevenEmergencePenaltyPct`, `seedRateErrorPct`, `calibrationFuelUpliftPct`.
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `machineTierAllowedFor`, `leaseMachineCostCents`.
- `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (buy/lease/status/sell), `machinery-configure.ts#configureMachineToolEntry`, `machinery-repair.ts#repairToolEntries`, `machinery-auction.ts#auctionToolEntries`, `machinery-logistics.ts#lay_up_machine`/`calibrateToolEntry`.
- `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (`areaRateAcH`), `registry-work-order-planting.ts#createPlantingWorkOrder`, `scheduler/machine-capability.ts#machineCapabilityVerdict`, `scheduler/index.ts#runScheduler`.
- `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (stand + compaction), `crop-operations.ts#applyFieldOperationCompletion`, `engine/tick.ts#runTick`, `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`/`computeNav`, `engine/state/invariants.ts#assertStateInvariants`, `engine/observe.ts#buildObservation`, `engine/observe-alerts.ts` enabling-tool map, `engine/transaction-friction.ts#appraisalResaleCents`.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, handlers, engine mutations, constants, gates, arithmetic |
| committed-artifact | `equipment.json` catalog row and checked-in tool schema tables |
| runtime-probed | nothing in this pack |
| historical | previous `prompt_results`/agent-readiness claims and prompt post-remediation notes |

## Probes

None authorized. No dispatcher, no `bun test`, no live model provider. All dynamic paths are marked "not re-probed".

## Limits

Source inspection proves registration, wiring, arithmetic and gate order; it cannot prove that a seeded dispatcher path or a 365-day run succeeds. Source arithmetic proves economic facts (e.g. the 1,413,750¢ used-unit NAV basis) but not that any seed is profitable. Prior reports were treated as leads only. Committed artifacts are dated evidence, not proof that today's source behaves identically.
