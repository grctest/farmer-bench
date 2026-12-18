# Verification — The mechanical weeder (`mechanical_weeder`)

## Evidence classes used

Every material claim in this pack is labelled: **source-verified** (read from current `src/`), **committed-artifact** (checked-in catalog/state literal), **runtime-probed** (executed run), or **historical** (prior audit/changelog statement).

| Class | Used for in this pack |
|---|---|
| source-verified | registry entries, handlers, engine mutations, constants, gates, schemas, invariants, scoring, tick wiring |
| committed-artifact | `catalog/data/equipment.json` weeder row (identity, prices, lead time), opening `machine_shed` |
| runtime-probed | **nothing** |
| historical | prior-audit IDs and changelog profitability claims cited only as leads |

## What was verified

All 13 section-3 stages were traced source-first: catalog identity → acquisition → work-order binding → field/weather conditions → calibration → capacity/fuel → wear/service/breakdown → repair → lay-up/cold → crop/seedbank/resistance consequences → resale/auction/NAV → failure/recovery → profit/invariants/repeatability. For each stage the report records the public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbols, and evidence class. A helper, constant or notice without a live caller was not treated as an implemented loop.

## Source and corpus inspected

Shared corpus: all non-test Markdown directly under `lat.md/` (read in full for the emphasized docs: `machinery-labor.md`, `scheduler.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `crops.md`, `crop-operations.md`, `nutrient-herd-detail.md`, `land-water.md`, `weather.md`, `finance.md`, `events-markets.md`, `scoring.md`, `invariants.md`, plus a corpus-wide grep for weeder/weed/resistance intent across the remaining docs), and root `README.md` and `CHANGELOG.md`. No `plans/` or `deferred/` file was used to establish current status.

Pack-specific source (current, read directly):

- `src/farmbench/catalog/data/equipment.json` (mechanical_weeder row, lines 663–688); `catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#parseEquipmentCatalog`, `#assertNoOrphanImplements`, `#assertOperationCoverage`
- `engine/machinery.ts` — `#weatherWearMultiplier`, `#terrainFuelUplift`, `#applyMachineWear`, `#breakdownHazard`, `#machineBreakdownProbability`, `#machineWorkRateFactor`, `#machineGrounded`, `#checkMachineConfigure`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#repairQuoteCents`, `#machineRepairQuote`, `#machineFuelBurnL`, `#coldStartFailureRisk`, `#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `#resaleValueAtCondition`, `#realisticResaleValueCents`, `#auctionRealisedGrossCents`, `#auctionSettlement`, and their constants
- `engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`, `#machineTierAllowedFor`; `engine/transaction-friction.ts#appraisalResaleCents`; `engine/fuel-pricing.ts` fuel constants
- `engine/machinery-system.ts#createMachinerySystem`, `#applyCalibrationConsequences`, `#applyMachineLayUp`, `#applyMachineColdExposure`, `#runScheduledMaintenance`, `#applyMachineOdometer`, `#completeReadyRepairs`, `#workOrderFuelBurnL`
- `engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#calibrationOverdue`; `engine/soil.ts#isTrafficable`/`#soilTrafficabilityReason` (via corpus/docs and observe seam)
- `engine/crop-operations.ts#applyFieldOperationCompletion`, `#machinePhysicsForOrder`, `#weedResistanceForOrder`, `#mechanicalSeedbankAfter` caller; `engine/crop-completion.ts#applyCropWorkOrderCompletion`; `engine/application-constraints.ts#weedToolDecision`, `#weedPassTimingOutcome`, `#mechanicalSeedbankAfter`, `#resistanceStampAfterPass`; `engine/agronomy.ts#fieldMoaResistance`, `#MECHANICAL_RESISTANCE_RELIEF_PER_PASS`, `#weededRecently`, `#weedCompletionCharges`, `#fieldPestQuality`; `engine/pests.ts#pestTreatmentChargeCents` (exported authority)
- `tools/registry/machinery.ts#machineryToolEntries` (buy/lease/sell/maintenance), `tools/registry/machinery-repair.ts#repairToolEntries`, `tools/registry/machinery-auction.ts#auctionToolEntries`, `tools/registry/machinery-logistics.ts#lay_up_machine`, `#calibrateToolEntry`, `#calibrationKindsForMachine`, `tools/registry/machinery-configure.ts#configureMachineToolEntry`, `tools/registry-work-orders.ts#createOperationWorkOrder`, `#planOperationCapacity`, `tools/registry-work-order-activation.ts#activateOperationWorkOrder`
- `tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME`, `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas`; `tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS`, `#fallbackArgKeysFor`; `tools/registry-types.ts#normalizeToolArgKeys`; `runner/tool-validation.ts#validateToolArgs`; `runner/dispatcher.ts#invokeToolCore`, post-invoke `#assertStateInvariants` (line 1620)
- `engine/observe.ts#FieldObservation`, `#buildObservation`; `engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#FORCED_LIQUIDATION_HAIRCUTS`; `engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#runTick`; `engine/ledger.ts#postLedgerEntry`; `engine/state/invariants.ts#assertStateInvariants`, `#assertFieldChemicalState`

Prior report files in the target folder were read only as historical leads; all current findings were re-derived from the above source.

## Probes

None. The prompt's optional fixed-seed public-dispatcher probe was skipped under the operator's hard constraint (no tests, no live model provider, no runtime probes). No `bun test`, no check chain, no model API, and no scripted 365-day run was executed. Every dynamic path in this pack is therefore marked **not re-probed**, and the pack never claims that a dispatcher path succeeds.

Recorded run frame for hypothetical evidence (not executed): seed `'MW-AUDIT-7'`, ruleset `standard`, default opening scenario, horizon 365 days / 4 phases / 1,460 ticks, with a second season at the same seed and advanced year index for repeatability.

## Limits

- Source inspection proves registration, wiring, arithmetic and static guard logic; it cannot prove that a seeded dispatcher/provider path reaches terminal state without harness faults, nor that the entity is profitable.
- Economic arithmetic (e.g., the 195,750¢ used-unit NAV) is derived from published constants and catalog literals, not from an executed ledger; **MW-USED-NAV** should be quantified by an authorized probe before any fix changes default-path NAV.
- Reference-year profitability claims in `CHANGELOG.md` are committed artifacts on other seeds; they are historical leads only and do not establish `mechanical_weeder` economics.
- Guard paths in stage 12 were traced statically, not fired.

Back to the [index](README.md).
