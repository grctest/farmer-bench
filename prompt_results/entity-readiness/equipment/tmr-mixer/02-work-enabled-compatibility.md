# Stage 2 — Work enabled and compatibility

**Stage verdict: Fully functional**

The advertised `construct` capability is reachable through the scheduler's generic work-order path, and the specialized ration work is reachable through the dedicated `mix_tmr` tool. No shadow `construct` registration exists.

## Complete trace

| Element | Current reality | Evidence class / source symbol |
|---|---|---|
| Operation registration | `construct` is in `EQUIPMENT_OPERATIONS` and `WORK_ORDER_OPERATIONS`; `tmr_mixer` lists it in `capabilities`. | source-verified — `catalog/equipment.ts#EQUIPMENT_OPERATIONS`; `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`. |
| Public tool / schema | `start_work_order` (domain `scheduler`, phase M/A/E) accepts `operation`, `field_id`, `structure_id`/`asset_id`, `required_attachment_id`, `attachment_kind`. `activate_work_order` binds an owned machine and an available operator. | source-verified — `tools/registry/scheduler.ts#start_work_order`, `#activate_work_order`. |
| Work-order handler | `createOperationWorkOrder(state, 'construct', ...)` requires a `structureId` or `assetId` and a resolvable field; publishes `CONSTRUCT_CONDITION_GAIN_PCT`, never a caller number. `repair_infrastructure_asset` consumes a completed `construct` order. | source-verified — `tools/registry-work-orders.ts#createOperationWorkOrder` lines 822–906; `tools/registry/infrastructure.ts` lines 316–353. |
| Compatibility gate | `machineCapabilityVerdict` checks out-of-service, grounded, lease expiry, lay-up, due service, delivery, fleet capability (`fleetCaps.has('construct')`), attachment/kind match and loader sub-task suitability. | source-verified — `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` lines 112–491. |
| Configure gate | `checkMachineConfigure` validates power, attachment capabilities, header mount and switch hours; a T1 specialist wagon is not tier-gated (`machineTierAllowedFor` T1=true). | source-verified — `engine/machinery.ts#checkMachineConfigure`; `engine/equipment-acquisition.ts#machineTierAllowedFor`. |
| Ration work (dedicated) | `mix_tmr` is a separate public tool (domain `inputs`, phase M/A/E, `LIVESTOCK_ONLY_TOOLS` — available when any herd exists). Its schema admits every alias the handler reads (hay/silage/grain-or-protein/mineral lot + kg, machine, herd, pad and feed condition, `trafficOverride`). | source-verified — `tools/registry/inputs.ts#inputsToolEntries` (`mix_tmr` lines 595–644); `tools/registry.ts#availableToolsForState`, `#LIVESTOCK_ONLY_TOOLS`; `engine/active-domains.ts#activeDomains`. |
| Dispatcher normalization | `normalizeToolArgKeys` mirrors snake_case aliases; `validateToolArgs` enforces the canonical schema before invoke. | source-verified — `runner/dispatcher.ts#invokeToolCore` lines 1361–1362; `tools/registry-types.ts#normalizeToolArgKeys`. |
| No second registration | `TOOL_REGISTRY` asserts unique tool names at construction; only one `operation: 'construct'` call site and no tool named `construct` exists. | source-verified — `tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME`. |

## Evidence matrix

| Claim | Class | Result |
|---|---|---|
| `construct` is a real, reachable work-order operation | source-verified | Pass |
| `checkMachineConfigure` admits a T1 specialist wagon | source-verified | Pass |
| `mix_tmr` is provider-visible and schema-complete with a live handler | source-verified | Pass |
| No shadow/duplicate `construct` registration | source-verified | Pass |

## Stage findings

- None at this stage. Note for completeness: `mix_tmr` is a direct ration tool, not a scheduler work order, so it does not require or bind an operator id; this is consistent with the T1 (unqualified) design and is not a dead advertised capability. The generic `construct` work-order path can bind any machine carrying `construct` (including the wagon) to build/repair structures.

Back to [README index](README.md).
