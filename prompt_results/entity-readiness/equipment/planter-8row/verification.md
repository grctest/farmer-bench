# Verification — The 8-row planter (`planter_8row`)

## What was verified

Every material claim in this pack is labelled with one evidence class: **source-verified** (read from current `src/`), **committed-artifact** (catalog row or checked-in artifact), **runtime-probed** (an executed dispatcher run), or **historical** (prior report / changelog / prompt note). This is a source-only audit: no `bun test`, no check chain and no live model provider were run, and no fixed-seed dispatcher probe was authorized. **Runtime behavior was not re-probed.** Nothing here claims a seeded path succeeded.

## Recorded basis (static inspection, no execution)

| Item | Value used for source inspection |
|---|---|
| Seed | None executed; no runtime claim. Static symbol/flow analysis only. |
| Ruleset | `standard` (`SPATIAL_DEFAULTS`: `zonesEnabled: true`, `gridEnabled: true`, `cellM: 1`) |
| Opening scenario | Canonical `standard` opening (`buildStartingState`): condition-65 fleet planter with 1,000,000¢ resale anchor; two opening strip zones per field |
| Horizon | 365 days / 1,460 ticks / four phases per day |
| Runtime probe | Skipped per operator constraint; all dynamic-path statements say "not re-probed" |

## Source and corpus inspected

Shared corpus read once for this session: all non-test Markdown directly under `lat.md/` (architecture, core-primitives, machinery-labor, catalog-loaders, catalog-domains, crops, crop-operations, precision-agronomy, land-water, finance, state-model, invariants, scheduler, season-workflows, tool-catalog, tool-plumbing, tools, simulation, scoring, state-seams, error-model, design-decisions, glossary and others), excluding `lat.md/tests/**` and `lat.md/.cache/**`; plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish status.

Pack-specific source inspected (exact symbols):

- `src/farmbench/catalog/data/equipment.json` — `planter_8row` row, `starting_fleet` condition 65 / 1,000,000¢
- `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`, `#MachineSchema`, `#assertNoOrphanImplements`, `#assertOperationCoverage`
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`
- `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (`get_machinery_status` 43, `buy_machine` 44, `sell_machine` 45, `lease_machine` 68), `#deliveredCalibrationDays`, `#kitCalibrationDays`
- `src/farmbench/engine/machinery.ts` — `#applyMachineWear`, `#weatherWearMultiplier`, `#terrainFuelUplift`, `#COLD_WEAR_MULTIPLIER`, `#breakdownHazard`, `#machineBreakdownProbability`, `#machineWorkRateFactor`, `#checkMachineConfigure`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#repairQuoteCents`, `#machineRepairQuote`, `#MACHINE_FACTORY_OPTIONS`, `#resolveFactoryOptions`, `#factoryOptionsAdjustments`, `#machineFuelBurnL`, `#dieselQuoteCentsPerL`, `#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `#coldStartFailureRisk`, `#COLD_START_UPSET_PCT`, `#resaleValueAtCondition`, `#realisticResaleValueCents`, `#withRecomputedResale`, `#auctionRealisedGrossCents`, `#auctionMeetsReserve`, `#auctionSettlement`, `#AUCTION_*`, `#machineGrounded`, `#GROUNDED_CONDITION`, `#machineHoursUntilService`, `#machineAvailableOrdinal`
- `src/farmbench/transaction-friction.ts#appraisalResaleCents` (via `engine/transaction-friction.ts#appraisalResaleCents`)
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#applyCalibrationConsequences`, `#applyMachineOdometer`, `#runScheduledMaintenance`, `#applyMachineLayUp`, `#applyMachineColdExposure`, `#applyDeliveryNotices`, `#MACHINE_LAY_UP_COST_CENTS`, `#MACHINE_LAY_UP_NOTICE`
- `src/farmbench/engine/calibration.ts` — `#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#CALIBRATION_WORKER_HOURS`, `#calibrationOverdue`, `#planterSeedErrorPct`, `#unevenEmergencePenaltyPct`, `#partsLeadDays`
- `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#layUpToolEntry`, `#implementFoulingPct`
- `src/farmbench/tools/registry/machinery-configure.ts`, `#resolveFleetBinding` (referenced by docs), `#factoryOptionCapabilityMismatch`
- `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`; `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`
- `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `src/farmbench/engine/scheduler/index.ts#runScheduler`, `#postWorkOrderCosts` (call sites)
- `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (capacity derivation); `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `#createZonedPlantingWorkOrder`
- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`plant_field`); `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason` (call sites)
- `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `#applyPlantCompletion`, `#seedLotExitGate` (call site)
- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `#machinePhysicsForOrder`, `#compactionAfterPass`
- `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`, `#ZONE_DE_OPS`, `#applySpilloverProducer`; `src/farmbench/engine/crop-zones.ts#plantZone`, `#zoneStandPlanterParity`
- `src/farmbench/engine/observe.ts#buildObservation`, `FieldObservation`; `src/farmbench/tools/registry/machinery.ts#get_machinery_status`
- `src/farmbench/engine/scenario.ts` opening-fleet and opening-zone builders; `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS`
- `src/farmbench/engine/tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`, NAV machinery bucket; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME`, `#providerVisibleTools`, `#availableToolsForState`; `src/farmbench/runner/dispatcher.ts#invokeToolCore` (validation + invariants); `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS`

## Probes

None. No fixed-seed dispatcher probe was authorized; the operator explicitly forbade test commands. Every dynamic path is marked **not re-probed**. Source inspection proves registration, wiring, call edges and arithmetic; it cannot prove a seeded dispatcher path succeeds or that a 365-day run reaches terminal state without harness faults.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, handlers, engine mutations, constants, call graphs, gates, ledger/NAV fold |
| committed-artifact | `equipment.json` catalog rows and prices, starting-fleet anchor |
| runtime-probed | nothing in this pack |
| historical | prior pack finding IDs, prompt "Resolved"/"Remaining caveat" notes, CHANGELOG statements |

## Limits and caveats

- A High finding (PL8-ZONE-CAL) is derived from a static call graph: zoned plant completion routes to `applyZoneDECommit`, which does not read planter calibration; the source arithmetic of `planterSeedErrorPct`/`unevenEmergencePenaltyPct` therefore cannot reach the persisted zoned stand. This is not runtime-probed.
- USED-BASIS arithmetic uses published constants and current code paths; it is not a profitability result for any seed.
- Economic viability, repeatability and terminal-state behavior are explicitly **Not verifiable** in this audit.
- Prior report in the folder was treated as a historical lead only; four prior findings were re-derived from current source and three were verified resolved (see *Resolved since prior audit* in `findings-and-fixes.md`).
