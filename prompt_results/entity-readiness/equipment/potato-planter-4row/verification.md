# Verification — The potato planter (4-row) (`potato_planter_4row`)

## Scope and method

Source-first audit of the current codebase at `/workspace/farmer-bench`. Design docs read first (non-test Markdown directly under `lat.md/`, plus `README.md` and `CHANGELOG.md`), with `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` treated as the implementation map. `plans/` and `deferred/` were not used to establish status. Reality was then re-derived from `TOOL_REGISTRY` → visibility/availability → dispatch → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants, following every named symbol in prompt section 4 and searching for live callers of every helper.

## Evidence classes used

| Class | Used for |
|---|---|
| **source-verified** | All findings and stage verdicts; derived by reading current source/docs in this session. |
| **committed-artifact** | `tests/unit/entity-readiness/equipment-potato-planter-4row.test.ts` (fix IDs PP4-01..13, seed literal `pp4-acceptance`), `catalog/data/equipment.json`, `catalog/data/crops/potato.json`. Dated evidence only, not proof of current runtime behavior. |
| **runtime-probed** | **None.** No dispatcher probe, seed run, test or CI command was executed. |
| **historical** | Prior report in this folder (read as a lead only) and prompt "post-remediation" notes. |

## Inspected sources (non-exhaustive, by area)

**Design docs.** `lat.md/machinery-labor.md`, `scheduler.md`, `crops.md`, `crop-operations.md`, `catalog-domains.md`, `nutrient-herd-detail.md`, `land-water.md`, `weather.md`, `finance.md`, `events-markets.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, root `README.md`, `CHANGELOG.md`. (Other `lat.md/*.md` files were listed but not material to this machine.)

**Catalog.** `catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`, `#MachineSchema`, `#assertOperationCoverage`; `catalog/data/equipment.json` (entry 837–861, `starting_fleet` 1001–1063); `catalog/data/crops/potato.json`; `catalog/seed-populations.ts#seedRateSeedsPerAcre`, `#seedPopulationForCrop`, `#assertSeedPopulations`.

**Acquisition / registry.** `tools/registry/machinery.ts#machineryToolEntries`, `#buy_machine`, `#sell_machine`, `#lease_machine`, `#latePlantingWindowVerdict`, `#deliveredCalibrationDays`, `#duplicateEquipmentAcquisition`; `engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`, `#machineTierAllowedFor`; `tools/registry.ts#TOOL_BY_NAME`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`; `tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS`.

**Engine machinery.** `engine/machinery.ts#weatherWearMultiplier`, `#terrainFuelUplift`, `#applyMachineWear`, `#breakdownHazard`, `#machineBreakdownProbability`, `#machineWorkRateFactor`, `#resaleValueAtCondition`, `#realisticResaleValueCents`, `#withRecomputedResale`, `#machineGrounded`, `#machineLaidUpForYear`, `#machineServiceOverdue`, `#machineHoursUntilService`, `#machineMaintenanceCostCents`, `#checkMachineConfigure`, `#headerCoversCrop`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#repairQuoteCents`, `#machineRepairQuote`, `#dieselQuoteCentsPerL`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#refuelTank`, `#coldStartFailureRisk`, `#COLD_START_UPSET_PCT`, `#COLD_WEAR_MULTIPLIER`, `#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `#auctionRealisedGrossCents`, `#auctionSettlement`, `#machineBookValueCents`.

**Night system.** `engine/machinery-system.ts#createMachinerySystem`, `#workWeatherContext`, `#applyCalibrationConsequences`, `#completeReadyRepairs`, `#deliverDueFuel`, `#applyDeliveryNotices`, `#applyMachineOdometer`, `#runScheduledMaintenance`, `#applyMachineLayUp`, `#applyMachineColdExposure`, `#MACHINE_LAY_UP_COST_CENTS`, `#publishCalibrationReadinessAdvisories`.

**Work orders / scheduler / crops.** `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `engine/scheduler/work-orders.ts#activateWorkOrder`, `#coverageGridForOrder`, `#commitZone`; `engine/scheduler/index.ts#runScheduler`, `#postWorkOrderCosts`, zone-commit call sites (1167, 2661, 2689); `tools/registry-work-orders.ts#createOperationWorkOrder`; `tools/registry-work-order-planting.ts`; `tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `engine/crop-completion.ts#applyPlantCompletion`, `#applyCropWorkOrderCompletion`; `engine/crop-zone-commit.ts#applyZoneDECommit`; `engine/crop-zones.ts#zoneStandPlanterParity`; `engine/calibration.ts#planterSeedErrorPct`, `#calibrationOverdue`, `#CALIBRATION_INTERVAL_DAYS`; `engine/crop-quality.ts#potatoBlightQuality`, `#potatoExcessNitrogenGradeFactor`; `engine/input-market.ts#requireSeedInventoryForPlantOrder`, `#consumeSeedInventoryForPlantOrder`; `engine/fuel-pricing.ts#fuelBulkDiscountRate`, `#DIESEL_PRICE_CENTS_PER_L`, `#FUEL_DELIVERY_FEE_CENTS_PER_L`.

**Repair / logistics / auction.** `tools/registry/machinery-repair.ts#repairToolEntries`; `tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#layUpToolEntry`, `#unLayUpToolEntry`, `#drawMachineFromLayUp`, `#refuel`; `tools/registry/machinery-auction.ts#list_machine_auction`, `#settle_machine_auction`, `#relist_machine_auction`.

**Observation / settlement / guards.** `engine/observe.ts#buildObservation`, `#FieldObservation`; `engine/observe-alerts.ts#fieldDecisionProjection`; `tools/registry/observability.ts#get_nutrient_status`; `runner/dispatcher.ts#invokeToolCore`; `runner/tool-validation.ts#validateToolArgs`; `engine/state/invariants.ts#assertStateInvariants`; `engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`; `engine/scoring.ts#scoreFarmRun`; `engine/tick.ts#runTick`.

## Probes / commands explicitly not run

- No `bun test`, `npm test`, `bun run reference:*`, CI, `tsc`, or lint command.
- No fixed-seed dispatcher probe (operator forbade runtime probes; stage 12 remains Not verifiable).
- No live model provider / LLM API invocation.
- No source, test, catalog, config or `lat.md/` file was modified by this audit.

## Verification of the required symbol list (section 4)

Every symbol named in prompt section 4 was located and read. Live callers were confirmed for: `parseEquipmentCatalog`, `EQUIPMENT_OPERATIONS`, `machineryToolEntries`, `buyMachine`, `leaseMachineCostCents`, `checkMachineConfigure`, `headerCoversCrop`, `applyMachineWear`, `weatherWearMultiplier`, `breakdownHazard`, `machineWorkRateFactor`, `machineGrounded`, `machineFuelBurnL`, `machineHoursUntilService`, `repairDowntimeDays`, `repairQuoteCents`, `repairToolEntries`, `resaleValueAtCondition`, `auctionRealisedGrossCents`, `coldStartFailureRisk`, `machineColdExposureLossPct`, `applyMachineLayUp`, `createMachinerySystem`, `runScheduledMaintenance`, `applyCalibrationConsequences`, `CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS`, `planterSeedErrorPct`, `applyCropWorkOrderCompletion`, `applyFieldOperationCompletion`, `potatoBlightQuality`, `configureMachineToolEntry`, `exportToolSchemas`, `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`, `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`, `lay_up_machine`, `fallbackArgKeysFor`, and `zoneStandPlanterParity`.

**Exception:** `zoneStandPlanterParity` is exported but has no production caller (single match in `src/` — its own definition). That is recorded inside finding PP4-ZONE-CAL; its absence does not itself block the loop, but it means the advertised parity authority is not live.

## Limits

- A source-only audit can establish a defect, a dead branch, a schema drift or an impossibility such as a 28-day lead pushing a new order past the potato final-planting day. It **cannot** establish that a dispatcher path succeeds, that a 365-day run is profitable, or that a guard behaves identically under a real seed. No such claim is made here.
- Committed regression tests are treated as dated evidence of intent; they do not prove today's source still behaves identically, and one of them (`standFor`) exercises only the whole-field plant path, not the default zoned path.
- The `automatic = true` lay-up finding and the zoned-calibration finding are static conclusions; their economic magnitude per seed was not measured.

Back to [index](README.md).
