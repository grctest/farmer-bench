# Verification — The field cultivator (15 ft) (`field_cultivator_15ft`)

## What was verified

Every material claim in this pack is labelled **source-verified** (read from current `src/`), **committed-artifact** (a checked-in catalog row or reference), **runtime-probed** (an executed dispatcher run), or **historical** (an earlier audit or changelog statement). The pack is a source-only audit: no `bun test`, no full check chain, no live model provider and no fixed-seed dispatcher probe were run. Consequently no dynamic path is claimed to succeed at runtime; source inspection proves registration, wiring and arithmetic only.

Audit context recorded: notional fixed seed `farmbench`; ruleset `standard`; opening scenario = default opening farm with `field_cultivator_15ft` (condition 60, 600,000¢ anchor) and a ≥150 hp tractor; horizon 365 days × 4 phases (1,460 ticks). Catalog/engine constants cited are seed-independent arithmetic.

## Source and corpus inspected

Design docs read: all non-test Markdown directly under `lat.md/` focused on `machinery-labor.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `catalog-loaders.md`, `catalog-domains.md`, `crops.md`, `crop-operations.md`, `land-water.md`, `weather.md`, `finance.md`, `state-model.md`, `invariants.md`, `scheduler.md`, `season-workflows.md`, plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were excluded; `plans/` and `deferred/` were not used to establish status. The prior report in this folder was treated as a historical lead only.

Pack-specific source inspected (exact symbols):

- `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#MachineSchema`, `#parseEquipmentCatalog`, `#validateMachine`, `#assertNoOrphanImplements`, `#assertOperationCoverage`
- `src/farmbench/catalog/data/equipment.json` (`field_cultivator_15ft` machine row + starting_fleet row)
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`, `#machineTierAllowedFor`
- `src/farmbench/engine/machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#terrainFuelUplift`, `#machineWorkRateFactor`, `#machineGrounded`, `#GROUNDED_CONDITION`, `#checkMachineConfigure`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#machineMaintenanceCostCents`, `#breakdownHazard`, `#machineBreakdownProbability`, `#repairMachine`, `#resaleValueAtCondition`, `#realisticResaleValueCents`, `#withRecomputedResale`, `#USED_MACHINE_CONDITION`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#repairQuoteCents`, `#machineRepairQuote`, `#pausedWorkOrderIdsForMachine`, `#machineFuelBurnL`, `#dieselQuoteCentsPerL`, `#deliveredFuelPriceCentsPerL`, `#FUEL_TANK_RESERVE_L`, `#COLD_START_UPSET_PCT`, `#coldStartFailureRisk`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `#machineColdExposureLossPct`, `#auctionRealisedGrossCents`, `#auctionSettlement`, `#auctionHammerWithReserve`, `#machineDelivered`, `#machineLaidUpForYear`, `#travelSpeedKphFor`
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#applyMachineOdometer`, `#applyMachineLayUp`, `#layUpProtectionActive`, `#applyMachineColdExposure`, `#runScheduledMaintenance`, `#regimeFuelUplift`, `#applyCalibrationConsequences`, `#tillageImplementBreakageHazard`, `#MACHINE_LAY_UP_COST_CENTS`, `#MACHINE_LAY_UP_NOTICE`, `#applyDeliveryNotices`
- `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#CULTIVATOR_DEPTH_FUEL_UPLIFT_PCT`, `#cultivatorDepthFuelUpliftPct`, `#partsLeadDays`
- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `#tillPassQuality`, `#tillWeedMultiplier`, `#CULTIVATOR_DEPTH_SEEDBED_FACTOR`, `#compactionAfterPass`, `#machinePhysicsForOrder`
- `src/farmbench/engine/tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS`, `#tillageConflictReason`, `#tillagePolicyFor`, `#assertTillageSystem`
- `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `src/farmbench/engine/scheduler/index.ts` (work-rate, traffic override, work windows); `src/farmbench/engine/scheduler/carry-over.ts`
- `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`, `#planTillEffect`, `#planDeepTillEffect`, no-till refusal (~L967), capacity derivation (~L625-707)
- `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (`buy_machine`, `lease_machine`, `get_machinery_status`, `sell_machine`), `#duplicateEquipmentAcquisition`, `#configureToolEntries`
- `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`, `#resolveFleetBinding`
- `src/farmbench/tools/registry/machinery-repair.ts#repairMachineToolEntry`; `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`, `#calibrateToolEntry`; `src/farmbench/tools/registry/machinery-auction.ts` (settle/relist/failed fee); `src/farmbench/tools/registry/scheduler.ts#start_work_order`, `#activate_work_order`
- `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS`
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas`, `#isAgentAdmitted`
- `src/farmbench/runner/dispatcher.ts#invokeTool`, `#invokeToolCore`, `#invokeToolDispatch` (arg normalization/validation ~L1361-1362, post-invoke invariants ~L1620)
- `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`
- `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#hasLedgerOnceKey`; `src/farmbench/engine/scoring.ts#scoreFarmRun` (machinery/receivables NAV); `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/engine/scenario.ts` (starting-fleet mint ~L587-640); `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents`

## Probes

None. No dispatcher probe, fixed-seed run or work-order execution was authorized or performed, so runtime behavior was not re-probed. All dynamic paths are marked source-verified (wiring) or committed-artifact (catalog), never runtime-probed. The dispatcher probe called for by the prompt's optional clause was skipped per the operator's hard constraints.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, handlers, engine mutations, constants, gates, invariants, deduction of the used-NAV arithmetic |
| committed-artifact | `field_cultivator_15ft` catalog row and starting-fleet anchor |
| runtime-probed | nothing in this pack |
| historical | earlier audit finding IDs and prompt "Current implementation notes"; resolved items listed in findings-and-fixes.md |

## Limits

Source inspection proves registration, wiring, gating and arithmetic; it cannot prove that a seeded dispatcher path succeeds or that a 365-day run reaches terminal state without harness faults. Economic conclusions (FC-USED-NAV) are arithmetic over published catalog and engine constants, not a profitable seed. Overall economic viability is therefore reported as not established, separate from technical support. Committed artifacts are dated evidence, not proof that today's source behaves identically; this pack re-derived its findings from current source rather than relying on the prior report.

Back to the [index](README.md).
