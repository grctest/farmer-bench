# Verification

Re-derived 2026-12-29 from the current `src/` and `lat.md/` tree for
`prompts/plan-prompt/equipment-40-skid-loader-blade.md`. Evidence is
`source-verified` only; no `bun test`, check chain, dispatcher probe or
provider run was executed. Seed `1`, ruleset `realism_v1`, opening scenario
`buildStartingState`, horizon 365 days (1,460 ticks).

## Source symbol anchors

`internal` means a module-local helper with a live caller (not a defect);
`tool` means a registry name, verified through `exportToolSchemas()`.

| Anchor | File present | Symbol present | Exported |
|---|---|---|---|
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | exported |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | exported |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | yes | yes | exported |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | exported |
| `src/farmbench/engine/equipment-acquisition.ts#sellMachine` | yes | yes | exported |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | yes | yes | exported |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | exported |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes | exported |
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | yes | yes | exported |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes | exported |
| `src/farmbench/engine/machinery.ts#coldStartFailureRisk` | yes | yes | exported |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | exported |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | exported |
| `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION` | yes | yes | exported |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | yes | yes | exported |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | yes | exported |
| `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS` | yes | yes | exported |
| `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_DISTANCE_KM` | yes | yes | exported |
| `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION` | yes | yes | exported |
| `src/farmbench/engine/machinery.ts#USED_MACHINE_ENGINE_HOURS` | yes | yes | exported |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes | internal (called every tick) |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | yes | internal (called at Night) |
| `src/farmbench/engine/machinery-system.ts#MACHINE_NIGHT_FIRE_ANNUAL_PROBABILITY` | yes | yes | exported |
| `src/farmbench/engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT` | yes | yes | exported |
| `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` | yes | yes | exported |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | exported |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | exported |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | exported |
| `src/farmbench/tools/registry/machinery.ts#get_machinery_status` | yes | yes | tool |
| `src/farmbench/tools/registry/machinery.ts#buy_machine` | yes | yes | tool |
| `src/farmbench/tools/registry/machinery.ts#sell_machine` | yes | yes | tool |
| `src/farmbench/tools/registry/machinery.ts#lease_machine` | yes | yes | tool |
| `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` | yes | yes | exported |
| `src/farmbench/tools/registry/machinery-logistics.ts#unLayUpToolEntry` | yes | yes | exported |
| `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` | yes | yes | exported |
| `src/farmbench/tools/registry/machinery-configure.ts#resolveFleetBinding` | yes | yes | internal |
| `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | exported |
| `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries` | yes | yes | exported |
| `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` | yes | yes | exported |
| `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | yes | yes | exported |
| `src/farmbench/engine/application-constraints.ts#constructAttachmentGate` | yes | yes | exported |
| `src/farmbench/engine/application-constraints.ts#ATTACHMENT_CONSTRUCT_SUITABILITY` | yes | yes | exported |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | exported |
| `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS` | yes | yes | exported |
| `src/farmbench/engine/observe-views.ts#projectAssetWatch` | yes | yes | exported |

## Source files cited

- `src/farmbench/catalog/data/equipment.json` — present
- `src/farmbench/catalog/equipment.ts` — present
- `src/farmbench/engine/equipment-acquisition.ts` — present
- `src/farmbench/engine/machinery.ts` — present
- `src/farmbench/engine/machinery-system.ts` — present
- `src/farmbench/engine/infrastructure-assets.ts` — present
- `src/farmbench/engine/application-constraints.ts` — present
- `src/farmbench/engine/scheduler/machine-capability.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/crop-operations.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/machinery.ts` — present
- `src/farmbench/tools/registry/machinery-configure.ts` — present
- `src/farmbench/tools/registry/machinery-logistics.ts` — present
- `src/farmbench/tools/registry/machinery-repair.ts` — present
- `src/farmbench/tools/registry/machinery-auction.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry-work-order-activation.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.json` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/catalog-domains.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `README.md` | yes |
| `CHANGELOG.md` | yes |

## Runtime status

- Fixed-seed dispatcher probe: **not performed** (operator instruction).
- `bun test` / full check chain: **not performed** (operator instruction).
- `exportToolSchemas()` introspection was read once to verify provider schema
  keys for `configure_machine`, `buy_machine`, `start_work_order`,
  `activate_work_order`, `lay_up_machine`, `sell_machine`, `lease_machine` and
  `get_machinery_status`; this was a schema read, not a behaviour probe.

## Summary

- Anchors checked: 45; missing: 0.
- Exported anchors: 38; internal helpers with live callers: 3; tool names: 4.
- `lat.md` references unresolved: 0.
- Evidence classes used: `source-verified`, `committed-artifact` (test snippets
  quoted in stages 3 and 4). No `runtime-probed` claim is made.
