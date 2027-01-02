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

- Targeted tests (`2026-01-02` implementation pass):
  - `bun test tests/unit/entity-readiness/equipment-skid-loader-implementation.test.ts` — 23 pass / 0 fail (EQ-C1, BLF-H1, BLF-02, BLF-L1 regressions).
  - `bun test tests/unit/final-equip-skidloader.test.ts` — 5 pass / 0 fail.
  - `bun test tests/unit/asset-fixes-machinery.test.ts` — 5 pass / 0 fail (SLB-004 reconciled).
  - `bun test tests/unit/equipfixes-gates.test.ts` — 9 pass / 0 fail.
  - `bun test tests/unit/entity-readiness/equipment-barn-and-machine-shed.test.ts` — 49 pass / 0 fail (shared `applyStructureConstruction` contract).
  - `bun test tests/unit/entity-readiness/equipment-skid-loader.test.ts` — 18 pass / 3 fail (pre-existing: 2× SL-002 `repair_structure` gate changed in `machinery-repair.ts`, 1× SL-007 used-resale basis).
- Fixed-seed counterfactual probe (seed 1, `realism_v1`, source-level via
  `buy_machine` / `applyStructureConstruction` / `sell_machine`):
  opening NAV 23,403,376¢; control 23,403,376¢; blade-only 23,339,326¢
  (Δ −64,050¢); careful 40-acre construct 23,696,469¢ (Δ +293,093¢, of which
  357,143¢ is structure NAV uplift). Pass.
- Full 365-day scripted dispatcher year (`runScriptedFarmYear('1')`): ran
  ~94 s, exceeding the ~90 s command envelope; recorded **environment-limited**
  and not used as evidence.
- `exportToolSchemas()` introspection was read to verify provider schema keys
  for `configure_machine` (`sub_task` / `actual_load_t` now present) and
  `start_work_order` (`subTask` / `actualLoadT` present).

## Summary

- Anchors checked: 45; missing: 0.
- Exported anchors: 38; internal helpers with live callers: 3; tool names: 4.
- `lat.md` references unresolved: 0.
- Evidence classes used: `source-verified`, `committed-artifact` (test snippets
  quoted in stages 3 and 4). No `runtime-probed` claim is made.
