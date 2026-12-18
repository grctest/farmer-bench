# Verification — The row hoe (`row_hoe`)

## Evidence classes used

Every material claim in this pack is labelled with one class:

| Class | Used for here |
|---|---|
| **source-verified** | Registry entries, handlers, engine math, gates, constants, Night callers, ledger/scoring/invariants — read directly from current `src/`. |
| **committed-artifact** | `equipment.json` `row_hoe` row and published constants with a checked-in basis. |
| **runtime-probed** | **Nothing.** No dispatcher run was executed. |
| **historical** | Prior report IDs and prompt-note caveats (HOE-01, WEED-01, RH-COLD-CAP, COMMON-*), treated as leads only. |

## Persona and non-probe declaration

- **Seed:** `row-hoe-audit-seed-2026` (recorded for the persona; not executed).
- **Ruleset:** `realism_v1` (`engine/run-config.ts#rulesetId`).
- **Opening scenario:** standard 365-day farm with no `row_hoe` in the opening fleet; buy/lease one and run inter-row weed passes on a row crop.
- **Horizon:** 365 days / 1,460 phase ticks / four phases per day.

The operator forbade tests and live model calls, and the optional fixed-seed public-dispatcher probe was **skipped**. No `bun test`, no full check chain, no CI check and no live model provider were run. **Runtime behavior was not re-probed**; source-derived arithmetic can establish a defect or an impossibility, but this pack never claims a dispatcher path succeeds.

## Sources inspected (source-first)

Design corpus (non-test Markdown directly under `lat.md/`, excluding `tests/**` and `.cache/**`), plus root `README.md` and `CHANGELOG.md`. Emphasis: `machinery-labor.md`, `scheduler.md`, `crops.md`, `crop-operations.md`, `land-water.md`, `weather.md`, `finance.md`, `events-markets.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `catalog-*.md`, `scoring.md`, `invariants.md`, `state-model.md`, `state-seams.md`, `simulation.md`, `design-decisions.md`, `error-model.md`, `runner-internals.md`, `season-workflows.md`, `engine-support.md`, `finance-night.md`. `plans/` and `deferred/` were not used to establish status.

Code traced, in dispatcher order:

- `catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`, `catalog/data/equipment.json` (`row_hoe` row).
- `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#fallbackInputSchema`; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `#handlerArgSurfaceFor`; `tools/registry-types.ts#TOOL_ARG_ALIASES`.
- `runner/dispatcher.ts#invokeToolCore` (`normalizeToolArgKeys`, `validateToolArgs`, post-call `assertStateInvariants`); `runner/tool-validation.ts`.
- `tools/registry/machinery.ts#machineryToolEntries` (`buy_machine`, `lease_machine`, `sell_machine`, `get_machinery_status`); `engine/equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents`.
- `engine/machinery.ts` wear/rate/hazard/grounding/fuel/cold/resale/auction helpers and `#checkMachineConfigure`, `#applyMachineWear`, `#weatherWearMultiplier`, `#breakdownHazard`, `#machineBreakdownProbability`, `#machineWorkRateFactor`, `#machineGrounded`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#dieselQuoteCentsPerL`, `#repairQuoteCents`, `#repairDowntimeDays`, `#machineRepairQuote`, `#resaleValueAtCondition`, `#realisticResaleValueCents`, `#auctionRealisedGrossCents`, `#auctionSettlement`, `#coldStartFailureRisk`, `#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`.
- `engine/machinery-system.ts#createMachinerySystem` and its Night passes (`applyCalibrationConsequences`, `applyMachineOdometer`, `runScheduledMaintenance`, `applyMachineLayUp`, `applyMachineColdExposure`, `applyFuelReserveNotices`).
- `tools/registry/machinery-configure.ts`, `machinery-repair.ts`, `machinery-logistics.ts#lay_up_machine/#refuel`, `machinery-auction.ts#auctionToolEntries`.
- `engine/scheduler/work-orders.ts#activateWorkOrder`, `#WORK_ORDER_OPERATIONS`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `engine/scheduler/capacity.ts#capacityResourcesForState`; `engine/scheduler/index.ts#runScheduler`, `#operatorQualifiedForOperation`; `tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `tools/registry-work-orders.ts#createOperationWorkOrder`, `#resolveOperationSeams`.
- `engine/application-constraints.ts#weedToolDecision`, `#weedToolForOrder`, `#weedPassTimingOutcome`, `#mechanicalSeedbankAfter`, `#weedPassChargeCents`, `#resistanceStampAfterPass`; `engine/crop-operations.ts#applyFieldOperationCompletion`, `#weedResistanceForOrder`, `#applySprayWorkOrder`; `engine/crop-completion.ts#applyCropWorkOrderCompletion`; `engine/agronomy.ts`, `engine/agronomy-charges.ts`, `engine/pests.ts#pestTreatmentChargeCents`.
- `engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`; `engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`; `engine/observe.ts#buildObservation`, `engine/observe-views.ts` (weed/trafficability readouts).
- `engine/tick.ts#runTick`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants`; `engine/transaction-friction.ts#appraisalResaleCents`.

## Probes

None. No seeded dispatcher probe, no test command and no live model provider. The optional fixed-seed probe called for in the prompt was skipped per the operator instruction; all dynamic judgments are `not re-probed`.

## Limits

- Source inspection proves registration, wiring, arithmetic and single-authority settlement; it cannot prove that a seeded 365-day dispatcher path reaches terminal state without harness faults.
- Economic figures are arithmetic on current catalog/engine constants (used-unit NAV, prices, fees, multipliers), not a measured profitable season.
- Prior report files and prompt-note caveats were read only as historical leads; current status was re-derived from `src/` and `lat.md/` as instructed.

## Outcome of this verification

Open: **Medium 3** (RH-USED-NAV, HOE-01, WEED-01), **Low 1** (RH-DRY-ENABLER). Critical/High: none. Overall verdict **Partially functional**; technical support source-proven, economic viability not established. See [findings-and-fixes.md](findings-and-fixes.md) for exact fixes and regression scenarios, including the resolved-since-prior-audit ledger.

Back to the [pack index](README.md).
