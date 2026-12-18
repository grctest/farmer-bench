# Verification — the skid loader (`skid_loader`)

## Evidence classes used

| Class | Meaning | Used in this audit |
|---|---|---|
| **source-verified** | Read directly from current source/docs in this session | All stage matrices |
| **source-derived arithmetic** | Arithmetic over published constants read from current source | Used-mint NAV (652,500¢), wear/fuel/downtime formulas |
| **committed-artifact** | A dated checked-in JSON artifact | Consulted as historical lead only (`lat.md` prose); not used to establish status |
| **runtime-probed** | A fixed-seed dispatcher/tick execution | **None** — operator forbids tests/probes |
| **historical** | Prior report in the target folder | Read as a lead; every item re-derived or marked resolved |

## Scope and persona

- Entity: `skid_loader` only. Adjacent structures, bins, silos, attachments and contractors are read only where a loader-bound `construct` action directly depends on them.
- Recorded seed: `skid-loader-audit-2026`; ruleset `standard` (no opt-ins); opening year 1/day 1/morning with no loader in `starting_fleet`; horizon 365 days × 4 phases; second season used only for source-level persistence reasoning.
- No runtime dispatcher probe, no tests, no live model provider, no source/config/catalog/lat.md modifications.

## Design documents read (non-test, directly under `lat.md/`)

`machinery-labor.md`, `catalog-loaders.md`, `catalog-domains.md`, `catalog.md`, `catalog-loaders.md`, `tool-catalog.md`, `tool-plumbing.md`, `land-water.md`, `weather.md`, `finance.md`, `scoring.md`. Root `README.md` and `CHANGELOG.md` are the prompt-mandated root docs; no `plans/` or `deferred/` content was used to establish status. `lat.md/tests/**` and `lat.md/.cache/**` were excluded.

## Source files inspected (current code)

**Catalog / identity**
- `src/farmbench/catalog/equipment.ts` — `EQUIPMENT_OPERATIONS` (construct), `MachineSchema`, `parseEquipmentCatalog`, `validateMachine`, `assertNoOrphanImplements`, `assertOperationCoverage`.
- `src/farmbench/catalog/data/equipment.json` — `skid_loader` row (lines 412–439): 3,000,000/1,575,000/67,500, 0-day lead, 5 L/h, 70 L, `construct`, ratedLoadT 1.5; `starting_fleet` (no loader).

**Core engine**
- `src/farmbench/engine/machinery.ts` — `weatherWearMultiplier`, `terrainFuelUplift`, `applyMachineWear`, `machineHoursUntilService`, `machineMaintenanceCostCents`, `breakdownHazard`, `machineBreakdownProbability`, `rollBreakdown`, `repairMachine`, `resaleValueAtCondition`, `realisticResaleValueCents`, `withRecomputedResale`, `GROUNDED_CONDITION`, `USED_MACHINE_CONDITION`, `MACHINE_SERVICE_DISTANCE_KM`, `equipmentLeadTimeDays`, `machineDelivered`, `machineGrounded`, `machineServiceOverdue`, `checkMachineConfigure`, `ATTACH_SWITCH_HOURS`, `SWITCH_TRAVEL_KMH`, `repairPartsDelayDays`, `repairDowntimeDays`, `repairQuoteCents`, `dealerRepairQuoteCents`, `repairNetNavCents`, `machineRepairQuote`, `readyTickAfterDays`, `dieselQuoteCentsPerL`, `deliveredFuelPriceCentsPerL`, `YARD_TANK_CAPACITY_L`, `FUEL_TANK_RESERVE_L`, `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L`, `machineFuelBurnL`, `defaultFuelCapacityL`, `COLD_START_UPSET_PCT`, `coldStartFailureRisk`, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `machineColdExposureLossPct`, `AUCTION_*`, `USED_MACHINE_SALE_HAIRCUT_PCT`, `auctionRealisedGrossCents`, `auctionMeetsReserve`, `auctionHammerWithReserve`, `auctionSettlement`.
- `src/farmbench/engine/equipment-acquisition.ts` — `buyMachine`, `sellMachine`, `leaseMachineCostCents`, `machineTierAllowedFor`.
- `src/farmbench/engine/transaction-friction.ts` — `appraisalResaleCents`.
- `src/farmbench/engine/fuel-pricing.ts` — `DIESEL_PRICE_CENTS_PER_L`, delivery fee, bulk tiers/discount.
- `src/farmbench/engine/calibration.ts` — `CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS`, `CALIBRATION_WORKER_HOURS`.
- `src/farmbench/engine/application-constraints.ts` — `constructAttachmentGate`, loader suitability tables.
- `src/farmbench/engine/infrastructure-assets.ts` — `CONSTRUCT_CONDITION_GAIN_PCT`, `applyStructureConstruction`, `applyInfrastructureConstruction`, `applyStructureConditionWrite`, `applyStructureWeatherDamage`, `MAX_STORM_STRUCTURE_DAMAGE_PCT`, `FAILED_BIN_SPOILAGE_STEP`, `failedStorageSpoilageFactor`, `linkedStructureFailure`.
- `src/farmbench/engine/crop-operations.ts` — `applyFieldOperationCompletion` construct branch.
- `src/farmbench/engine/storage-logistics.ts` — `storageCapacityAvailable`, `storedQuantityInStructure`.
- `src/farmbench/engine/scheduler/machine-capability.ts` — `machineCapabilityVerdict` (construct attachment/load/operator gates).
- `src/farmbench/engine/scheduler/index.ts` — completion callsite (line 2616).
- `src/farmbench/engine/machinery-system.ts` — `createMachinerySystem`, Night wear/fuel/breakdown/pause passes, `applyMachineOdometer`, `runScheduledMaintenance`, `applyMachineLayUp`, `applyMachineColdExposure`, `applyDeliveryNotices`, `MACHINE_LAY_UP_COST_CENTS`, `completeReadyRepairs`.
- `src/farmbench/engine/observe.ts` — `buildObservation`, `infrastructure.machines/structures`, `fuel`, `AssetWatchView`.
- `src/farmbench/engine/ledger.ts` — `postLedgerEntry`, `postOnceKeyedLedgerEntry`, `repairLedgerOnceKey`, balance helpers.
- `src/farmbench/engine/scoring.ts` — `scoreFarmRun`, `computeNav`, machinery bucket, forced-liquidation haircuts.
- `src/farmbench/engine/state/invariants.ts` — post-invoke and phase-boundary invariant hub; lay-up reference checks.

**Tool surface / plumbing**
- `src/farmbench/tools/registry.ts` — `TOOL_REGISTRY`, `TOOL_BY_NAME` duplicate assertion, `isAgentAdmitted`, `providerVisibleTools`, `availableToolsForState`, `exportToolSchemas`.
- `src/farmbench/tools/input-schema-fallbacks.ts` — `fallbackArgKeysFor`, `DEALER_HANDLER_ARG_KEYS.buy_machine` (recommendationId).
- `src/farmbench/tools/registry/machinery.ts` — `machineryToolEntries`: status, buy, sell, lease, schedule_maintenance; used-mint block.
- `src/farmbench/tools/registry/machinery-configure.ts` — `resolveFleetBinding`, `configureMachineToolEntry` (ownership, switch, persistence).
- `src/farmbench/tools/registry/machinery-logistics.ts` — `calibrationKindsForMachine`, `calibrateToolEntry`, `refuelToolEntry`, `layUpToolEntry`, `machineryServiceDiagnostics`.
- `src/farmbench/tools/registry/machinery-repair.ts` — `repairToolEntries`, `repair_structure`, `repairStructureToolEntries`.
- `src/farmbench/tools/registry/machinery-auction.ts` — `auctionToolEntries`, `closeMachineAuctionListings`.
- `src/farmbench/tools/registry-work-orders.ts`, `src/farmbench/tools/registry-work-order-activation.ts` — construct work-order creation/activation.
- `src/farmbench/runner/dispatcher.ts` — `invokeToolCore`, `normalizeToolArgKeys`, `validateToolArgs`, idempotency, post-invoke `assertStateInvariants`.

**Tests read but not executed (structural confirmation only)**
- `tests/unit/entity-readiness/equipment-skid-loader.test.ts` — `withOwnedAttachment`, expected refusal codes for unowned/wrong attachments; confirms the source-level ownership gate.
- `tests/unit/asset-fixes-machinery.test.ts` — attachment fleet records.

## Registry / dispatcher checks performed statically

1. `TOOL_REGISTRY` is built once from sorted `orderedTools`; duplicate names throw at construction (`registry.ts` line 912). The loader-related tools appear once each: `get_machinery_status` (43), `buy_machine` (44), `sell_machine` (45), auction (45.5–45.7), `repair_machine` (46), `repair_structure` (46.5), `schedule_maintenance` (47), `configure_machine` (47.5), `calibrate_equipment` (69), `refuel` (73), `lay_up_machine` (72.8), `hire_contractor` (72).
2. `providerVisibleTools()` admits exactly non-placeholder, agent-safe tools; `exportToolSchemas()` uses the same set, so schema and dispatch agree.
3. `availableToolsForState` filters by phase (`M/A/E` for the loader action tools; `*` for status), `available`/`prerequisite` predicates and the external-labor policy for `hire_contractor`.
4. Dispatcher normalizes aliases (`normalizeToolArgKeys`) and validates before handlers; post-invoke `assertStateInvariants` and catalog-reference checks run before commit; rejected calls return the original state object.

## Probes and limits

- **No fixed-seed dispatcher probe was performed** (explicit operator instruction). Runtime behavior was not re-probed; do not read any stage verdict as a runtime success claim.
- No `bun test`, `npm test`, check chain or CI command was run.
- No source, test, catalog, config or `lat.md/` file was modified; only report markdown under `prompt_results/entity-readiness/equipment/skid-loader/` was written.
- Committed artifacts and prior reports were treated as dated evidence / historical leads; the prior report's four open findings were re-derived, with three resolved and one (used NAV) still open.
- Economic viability is reported separately from technical support; generic reference profitability and seed 1 are not assumed to prove this entity works.
