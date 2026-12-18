# Verification — skid_loader_blade entity readiness

## Evidence classes used

| Class | Meaning | Used here |
|---|---|---|
| **source-verified** | Derived by reading current source/docs in this session | All stage traces and findings |
| **committed-artifact** | Committed dated evidence (catalog JSON, manifests) read as current source | Catalog values, tool registration, constants |
| **historical** | Prior-pack claim, used only as a lead | Prior `findings-and-fixes.md`, "Resolved since prior audit" |
| **runtime-probed** | Fixed-seed dispatcher run observed | **None** — not re-probed |

## Persona and recorded parameters

- **Fixed seed:** `3` (reference fallback seed). **Ruleset:** `standard`. **Opening scenario:** fresh opening farm; agent acquires a `skid_loader_blade` (new/used/lease), configures `subTask: grade`, binds a `construct` work order to a structure with `requiredAttachmentId: skid_loader_blade`, refuels, services, lays up for winter and resells. **Horizon:** 365 days × 4 phases = 1,460 ticks, plus a described (not executed) second-year persistence check.
- These parameters label every route described below. They do **not** establish that any dispatcher path succeeds.

## Probe status

- **Fixed-seed public-dispatcher probe: skipped.** The operator forbade tests and live model providers and required source-first verification; per the prompt's optional-probe clause, runtime behavior is marked **not re-probed**. No `bun test`, no check chain, no LLM API, no dispatcher run.
- Therefore no claim in this pack is labelled `runtime-probed`; a source-derived impossibility/defect is reported, but dispatcher success is not asserted.

## Design documents read (non-test `lat.md/**`, root README/CHANGELOG)

`machinery-labor.md`, `catalog-domains.md`, `tool-catalog.md`, `tool-domains.md`, `environmental-systems.md`, `land-water.md`, `finance.md`, `scoring.md`, `tool-plumbing.md`, `tools.md`, `simulation.md`, `catalog-loaders.md`, plus root `README.md` and `CHANGELOG.md`. Excluded: `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`.

## Source symbols inspected (source-verified)

### Catalog / identity
- `src/farmbench/catalog/data/equipment.json#skid_loader_blade` (470–497) and `#skid_loader` (412–439).
- `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` (8–30), `#MachineSchema` (88–152), `#parseEquipmentCatalog` (191–224), `#validateMachine` (227), `#assertOperationCoverage` (283).

### Acquisition / configuration / gates
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine` (48), `#sellMachine` (78), `#leaseMachineCostCents` (102).
- `src/farmbench/tools/registry/machinery.ts#get_machinery_status` (638), `#buy_machine` (831), `#sell_machine` (1460), `#lease_machine` (1681), `#loaderFuelStamp` (136), `#catalogFuelStamp` (153).
- `src/farmbench/tools/registry/machinery-configure.ts#resolveFleetBinding` (46), `#configureMachineToolEntry` (145), switch-time charging (726–781).
- `src/farmbench/engine/machinery.ts#checkMachineConfigure` (849), `#ATTACH_SWITCH_HOURS = 0.5` (778), `#SWITCH_TRAVEL_KMH = 8` (783), `#USED_MACHINE_CONDITION = 58` (654).
- `src/farmbench/engine/application-constraints.ts#ATTACHMENT_CONSTRUCT_SUITABILITY` (1972), `#constructAttachmentGate` (2001), `#CONSTRUCT_MISUSE_HOURS_UPLIFT_PCT` (1991), `#loaderOverloadWearUpliftPct` (2043).
- `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (112), attachment construct gate (382–479), `#COLD_START_REFUSED` (280).

### Work, wear, service, repair, lay-up
- `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (822), `src/farmbench/tools/registry/scheduler.ts#start_work_order` (342).
- `src/farmbench/engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT` (111), `#applyStructureConstruction` (1540), `#applyInfrastructureConstruction` (1066).
- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (1596).
- `src/farmbench/engine/machinery.ts#applyMachineWear` (265), `#weatherWearMultiplier` (179), `#GROUNDED_CONDITION = 40` (651), `#machineGrounded` (722), `#breakdownHazard` (301), `#repairQuoteCents` (1042), `#repairPartsDelayDays` (997), `#coldStartFailureRisk` (1589), `#COLD_START_UPSET_PCT` (1585), `#COLD_WEAR_MULTIPLIER` (167), `#MACHINE_SERVICE_INTERVAL_HOURS = 100` (237), `#MACHINE_SERVICE_DISTANCE_KM = 500` (657), `#defaultFuelCapacityL` (1534), `#machineFuelBurnL` (1552).
- `src/farmbench/engine/machinery-system.ts#workingMachineId` (205), machine pass (318–408), pause/notice paths (541–668), `#applyMachineLayUp` (2442), `#MACHINE_LAY_UP_COST_CENTS = 8_500` (2356), `#repossessExpiredLeases` (1618), `#applyMachineOdometer` (671).
- `src/farmbench/tools/registry/machinery-repair.ts` repair handler (`machineRepairQuote`, 309–478), `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (1517).

### Observation / settlement / invariants
- `src/farmbench/engine/observe.ts#buildObservation` fuel slice (266), `#infrastructure.machines` (3119), resale slice (2453).
- `src/farmbench/engine/observe-alerts.ts#machine machine alerts` (1097, 1668–1710), `#noticeEnablingTool` (4416–4468); `src/farmbench/engine/observe-views.ts#paused-order alerts` (4912–4943).
- `src/farmbench/engine/scoring.ts#computeNav` (780), `#structureNavBasisCents` (431), `#structureWriteDownCents` (439), `#environmentalQualityBreakdown` (569).
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` machine checks (1363, 1568, 799); `src/farmbench/runner/dispatcher.ts#invokeToolCore` post-invoke call (1620).
- `src/farmbench/tools/registry/machinery-auction.ts` list/settle/relist, `src/farmbench/tools/tool-codes.ts#COLD_START_REFUSED` (177), `src/farmbench/tools/input-schema-fallbacks.ts#buy_machine` keys (1367), `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` (313).

## What is proven, and what is not

- **Proven (source-verified):** catalog identity and distinctness; published prices/lead time; the acquisition, configuration, construct, wear, service, repair, lay-up, observation, resale and NAV call chains all have live callers; the flat construct gain and the used-NAV shortfall are computable from current constants.
- **Not proven:** that a fixed-seed dispatcher run reaches terminal state without harness faults; that a specific seed is profitable; that a second-year run preserves hours/condition in practice. These require a runtime probe, which was not authorized for this audit.

## Consistency with the prior pack

The prior 12-stage pack is treated as historical only. Its stage mapping folds into the prompt's 10 stages here. Its three findings were re-derived: EQ-C1 remains open Critical; BLF-CONFIGURE-BEFORE-BIND is resolved; BLF-USED-NAV remains open Medium. The prompt's "Resolved" list was each checked in current source and is recorded in [findings-and-fixes.md](findings-and-fixes.md#resolved-since-prior-audit-do-not-re-report-as-open).

Back to the [pack index](README.md).
