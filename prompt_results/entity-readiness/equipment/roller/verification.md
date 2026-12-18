# Verification — The roller (`roller`) audit

## Persona / scenario record
- **Persona:** an AI agent playing a full season through tool calls with a goal that includes owning or hiring the roller profitably; reads yard/cash, buys or leases the roller, binds the 75 hp tractor and a skilled operator, watches trafficability, times the pass against crusting/emergence, accounts for diesel/engine hours, services at 100 h / 500 km, repairs, lays up for winter, and decides keep/sell/auction.
- **Seed / ruleset / opening scenario / horizon used for evidence:** **none**. No runtime evidence was used. All findings are **source-verified** from current code/docs. Per the operator constraint, no fixed-seed dispatcher probe was authorized; runtime behavior was **not re-probed**. No tests were run (operator forbids `bun test`/test harnesses/CI).
- **Ruleset note:** source seams are ruleset-independent where checked (e.g., odometer runs in every ruleset). No ruleset-specific profitability is claimed.

## Evidence classes
| Class | Used? | Notes |
|---|---|---|
| source-verified | Yes | Current source and `lat.md/` docs; arithmetic derived from current constants. |
| historical | Yes (leads only) | Prior report in the same folder read as a lead; re-derived from source. |
| committed-artifact | No | Dated artifacts not used to establish current status. |
| runtime-probed | No | No dispatcher/season run, no live model provider, no tests. |

## Inspected sources (exact)
Design docs (intent): `README.md`, `lat.md/machinery-labor.md` (Machinery wear, Fuel and logistics, Acquisition and auctions), plus doc cross-references from `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/scheduler.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/land-water.md`, `lat.md/weather.md`, `lat.md/finance.md`, `lat.md/events-markets.md`, `lat.md/scoring.md` via the machinery-labor intent map. No `plans/` or `deferred/` used for status.

Source files (symbols):
- `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#parseEquipmentCatalog`, `#validateMachine`, `#assertNoOrphanImplements`, `#assertOperationCoverage`; `catalog/data/equipment.json#machines[id=roller]`, `#starting_fleet`.
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`, `EQUIPMENT_ACQUISITION_OWNER_HOURS`, `#machineTierAllowedFor`.
- `src/farmbench/engine/machinery.ts#weatherWearMultiplier`, `#applyMachineWear`, `#breakdownHazard`, `#machineBreakdownProbability`, `#machineWorkRateFactor`, `#machineGrounded`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#machineMaintenanceCostCents`, `#checkMachineConfigure`, `#ATTACH_SWITCH_HOURS`, `#SWITCH_TRAVEL_KMH`, `#travelSpeedKphFor`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#repairQuoteCents`, `#dealerRepairQuoteCents`, `#resaleValueAtCondition`, `#realisticResaleValueCents`, `#withRecomputedResale`, `#machineSaleQuoteCents`, `#auctionRealisedGrossCents`, `#auctionMeetsReserve`, `#auctionSettlement`, `#coldStartFailureRisk`, `#COLD_START_UPSET_PCT`, `#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `#USED_MACHINE_CONDITION`, `#USED_MACHINE_SALE_HAIRCUT_PCT`, `#MACHINE_SERVICE_INTERVAL_HOURS`, `#MACHINE_SERVICE_DISTANCE_KM`, `#GROUNDED_CONDITION`, `#COLD_WEAR_MULTIPLIER`, `#FUEL_TANK_RESERVE_L`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`, auction/commission/transport/relist constants.
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#applyMachineLayUp`, `#applyMachineColdExposure`, `#runScheduledMaintenance`, `#applyCalibrationConsequences`, `#applyMachineOdometer`, `#repossessExpiredLeases`, `#completeReadyRepairs`, `#pausedWorkOrderIdsForMachine`.
- `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents`, `#machineFlipNetCents`.
- `src/farmbench/engine/fuel-pricing.ts#fuelBulkDiscountRate`, `#fuelDeliveryCostCents`, `DIESEL_PRICE_CENTS_PER_L`, `FUEL_DELIVERY_FEE_CENTS_PER_L`, `FUEL_BULK_DISCOUNT_TIERS`.
- `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#tyreFuelUpliftPct`; `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`.
- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (roll branch), `#crustLossAccumulatorFor`, `#advanceCrustLossAccumulator`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`, `#crustingStandFactor`.
- `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `src/farmbench/engine/scheduler/index.ts` operator/skill gate; `src/farmbench/engine/labour-ramp.ts#FIELD_WORK_MIN_SKILL`.
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#isAgentAdmitted`, `#availableToolsForState`, `#exportToolSchemas`, `#findTool`; `src/farmbench/runner/dispatcher.ts` (`normalizeToolArgKeys`, `validateToolArgs`, `invokeToolCore`, post-invoke `assertStateInvariants`).
- `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `#get_machinery_status`, `#buy_machine`, `#lease_machine`, `#sell_machine`, `#duplicateEquipmentAcquisition`; `tools/registry/machinery-configure.ts#configureMachineToolEntry`; `tools/registry/machinery-repair.ts#repairToolEntries`; `tools/registry/machinery-auction.ts#auctionToolEntries`; `tools/registry/machinery-logistics.ts#layUpToolEntry`, `#unLayUpToolEntry`, `#calibrateToolEntry`; `tools/registry-work-orders.ts#createOperationWorkOrder`; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `#DEALER_HANDLER_ARG_KEYS`.
- `src/farmbench/engine/observe.ts#buildObservation` surface, `observe-views.ts`/`observe-alerts.ts` roll, trafficability, lay-up and breakdown readouts; `src/farmbench/engine/tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER`; `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#hasLedgerOnceKey`; `src/farmbench/engine/scoring.ts#scoreFarmRun` machinery NAV; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Probes and limits
- **No runtime probe:** no dispatcher invocation, no season run, no auction/wear/breakdown dice, no live model provider, no tests. Success-path reachability and terminal-state fault-freedom are therefore **not claimed** (stage 13 = Not verifiable).
- **No test commands run**, per operator constraint.
- **No source modified:** audit wrote only the report markdown files in `prompt_results/entity-readiness/equipment/roller/`.
- **Arithmetic limits:** the ROLL-USED-NAV figure (152,250 c) is source-derived from current constants and the current stamp site; it is not a runtime-observed NAV. The 100 h service interval and 6-night cold-exposure cap are source-present; whether a given seed crosses them was not probed.
- **Prior artifacts:** treated as historical leads only; all current findings re-derived from current source. Resolved items are listed in findings-and-fixes.md and were verified present in current source, not re-reported as open.

## Verdict reconciliation
- Overall: **Partially functional** — broad source-wired technical support; one Medium economic finding and one Low alias open; runtime verification absent.
- Technical support: source-verified for all 13 stages' seams; no source-level Critical/High blocker.
- Economic viability: not established (no fixed-seed season; ROLL-USED-NAV is an acquisition-side economic gap, not a profitability proof).

Back to the [pack index](README.md).
