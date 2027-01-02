# Verification

Re-derivation on 2026-12-29 from the current `src/` and `lat.md/` tree for
`skid_loader_forks`. No state-mutating dispatcher probe, test suite, check chain
or live model provider was run.

## Evidence classes used

- `source-verified`: every check below.
- `committed-artifact`: `tests/unit/entity-readiness/equipment-skid-loader.test.ts`
  and `tests/unit/final-equip-skidloader.test.ts` were read as intent evidence
  only.
- `runtime-probed`: none.
- `historical`: prior report notes used only for finding IDs.

## Source anchors verified (file present, symbol present)

| Anchor | Purpose | Evidence |
|---|---|---|
| `src/farmbench/catalog/data/equipment.json` (`skid_loader_forks`) | identity, prices, lead, capabilities | source-verified |
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | catalog load/validation | source-verified |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | `construct` listed | source-verified |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | purchase state mutation | source-verified |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | lease pricing | source-verified |
| `src/farmbench/engine/equipment-acquisition.ts#sellMachine` | sale state mutation + detach | source-verified |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | switch time/loading/power gate | source-verified |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | condition/weather/overload wear | source-verified |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | mud/frost/forced multipliers | source-verified |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | breakdown hazard | source-verified |
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | repair pricing | source-verified |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | resale basis | source-verified |
| `src/farmbench/engine/machinery.ts#machineGrounded` / `#GROUNDED_CONDITION` | grounding | source-verified |
| `src/farmbench/engine/machinery.ts#coldStartFailureRisk` / `#COLD_START_UPSET_PCT` | cold start | source-verified |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | cold wear | source-verified |
| `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION` / `#USED_MACHINE_ENGINE_HOURS` | used mint | source-verified |
| `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS` / `#MACHINE_SERVICE_DISTANCE_KM` | service clocks | source-verified |
| `src/farmbench/engine/machinery.ts#MACHINE_LEASE_MONTHS` | lease term | source-verified |
| `src/farmbench/engine/machinery.ts#auctionSettlement` / `#AUCTION_COMMISSION_RATE` / `#AUCTION_TRANSPORT_CENTS` | auction settlement | source-verified |
| `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` | construct condition write | source-verified |
| `src/farmbench/engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT` | +10 gain | source-verified |
| `src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction` | asset construct write | source-verified |
| `src/farmbench/engine/application-constraints.ts#constructAttachmentGate` / `#ATTACHMENT_CONSTRUCT_SUITABILITY` | attachment suitability/overload | source-verified |
| `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | binding capability/scope gate | source-verified |
| `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` | `construct` operation | source-verified |
| `src/farmbench/engine/scheduler/capacity.ts#isYardOnlyMachine` | loader excluded from field machine count | source-verified |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | unconditional odometer | source-verified |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | lay-up pass | source-verified |
| `src/farmbench/engine/machinery-system.ts#workOrderFuelBurnL` | fuel burn | source-verified |
| `src/farmbench/engine/machinery-system.ts#fuelCapacityFor` | tank authority | source-verified |
| `src/farmbench/tools/registry/machinery.ts` (`buy_machine`, `lease_machine`, `sell_machine`, `get_machinery_status`, `schedule_maintenance`) | tool handlers | source-verified |
| `src/farmbench/tools/registry/machinery-configure.ts#configure_machine` / `#resolveFleetBinding` | configure handler | source-verified |
| `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` / `#unLayUpToolEntry` | lay-up/unlay | source-verified |
| `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` (`repair_machine`, `repair_structure`) | repair handler | source-verified |
| `src/farmbench/tools/registry/machinery-auction.ts` | auction tools | source-verified |
| `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` | construct booking | source-verified |
| `src/farmbench/tools/registry-work-order-activation.ts` | activation / `checkMachineConfigure` call | source-verified |
| `src/farmbench/tools/registry/infrastructure.ts` (`repair_infrastructure`) | asset construct claim | source-verified |
| `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | construct completion dispatch | source-verified |
| `src/farmbench/engine/observe.ts#buildObservation` | observation | source-verified |
| `src/farmbench/engine/observe-views.ts#projectInfrastructureView` | observation machine view | source-verified |
| `src/farmbench/engine/observe-alerts.ts` | alerts / service deadline | source-verified |
| `src/farmbench/engine/scoring.ts#computeNav` | NAV machinery bucket | source-verified |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | invariants | source-verified |
| `src/farmbench/runner/dispatcher.ts` | post-invoke invariant call | source-verified |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | schema fallback | source-verified |
| `src/farmbench/tools/registry.ts#providerVisibleTools` / `#exportToolSchemas` / `#availableToolsForState` | registration/visibility | source-verified |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | boundary validation | source-verified |

## Static schema check (no state mutation)

Run against current source, importing `exportToolSchemas` and `validateToolArgs`:

| Call | Result (after implementation) |
|---|---|
| `configure_machine { machineId, attachmentId: 'skid_loader_forks' }` | ok |
| `configure_machine { ..., subTask: 'lift' }` | ok (advertised) |
| `configure_machine { ..., actualLoadT: 1.4 }` | ok (advertised) |
| `configure_machine { ..., misuseOverride: true }` | ok (advertised) |
| `configure_machine { ..., attachmentKind: 'loader' }` | ok |
| `start_work_order { operation: 'construct', structureId, requiredAttachmentId }` | ok |
| `start_work_order { operation: 'construct', structureId, subTask: 'lift' }` | ok (advertised) |
| `buy_machine { equipmentId: 'skid_loader_forks', used: true }` | ok |
| `buy_machine { equipmentId: 'skid_loader_forks', recommendationId: 'r' }` | ok — schema admits it; handler returns `UNKNOWN_ID` for an unknown id (F-SLF-08) |

The `exportToolSchemas` output confirms `buy_machine`/`configure_machine`/
`start_work_order` are exported closed schemas (`additionalProperties: false`).

## Implementation verification (2026-01-02)

| Finding | Verification |
|---|---|
| F-SLF-01 | `equipment-skid-loader-implementation.test.ts` EQ-C1 positive/negative pass (work-priced gain) |
| F-SLF-02 | schema probe plus BLF-H1/BLF-02 tests pass |
| F-SLF-03 | `equipment-skid-loader-forks-implementation.test.ts` observation tests pass |
| F-SLF-04 | forks acquire without tank; base loader keeps 70 L; bucket SLB-L2 still passes |
| F-SLF-05 | coded `CONSTRUCT_ALREADY_APPLIED_THIS_YEAR` notice emitted at the annual cap |
| F-SLF-06 | `fuelBurnLPerHour` published; `pumpRateLPerHour` only for irrigation |
| F-SLF-07 | catalog `suitableConstructTasks` overrides the table and drives the gate |
| F-SLF-08 | `buy_machine` schema accepts `recommendationId`, handler consumes it |

## lat.md references consulted

- `lat.md/machinery-labor.md` (Machinery wear; Acquisition and auctions; Shop,
  parts and preventive maintenance; Equipment cross-cutting behavior)
- `lat.md/catalog-domains.md`
- `lat.md/environmental-systems.md`
- `lat.md/land-water.md`
- `lat.md/finance.md`
- `lat.md/scoring.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-domains.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tools.md`

## Checks not performed

- No fixed-seed 365-day public-dispatcher run (no end-to-end profitability
  claim).
- No full-repo check chain, repo-wide `tsc`, or live provider.
- No source, test, catalog, config or `lat.md/` modifications outside the
  targeted fixes listed in `findings-and-fixes.md`.
