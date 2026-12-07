# Stage 02 — Work enabled and compatibility

**Stage question:** Must a `till` order bind the plow, a >=150 hp tractor, an operator and an eligible field, with a specific underpowered rejection, a 0.5 h attach charge, no shadow `till` registration, and no way to work unattached?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| `till` is one work-order operation | `engine/scheduler/work-orders.ts:70` (`WORK_ORDER_OPERATIONS`) | source-verified | true |
| One `start_work_order` entry (no shadow till tool) | `tools/registry/scheduler.ts:341` | source-verified | true |
| Activation binds machine + operator | `tools/registry-work-order-activation.ts:165-182` | source-verified | true |
| Underpowered tractor refused with hp reason | `engine/machinery.ts:885-900` (`checkMachineConfigure`) | source-verified | true |
| Till/roll require a mounted implement | `tools/registry-work-order-activation.ts:1281-1307`; `engine/scheduler/machine-capability.ts:563-583` | source-verified | true |
| Implement cannot power its own order | `engine/scheduler/machine-capability.ts:585-607` | source-verified | true |
| Attach/switch time 0.5 h | `engine/machinery.ts:761` (`ATTACH_SWITCH_HOURS`) | source-verified | true |

## Trace

`start_work_order` (`tools/registry/scheduler.ts:341`) -> `createOperationWorkOrder` (`tools/registry-work-orders.ts`) validates field, tillage policy, depth/pass, capacity from 3.7 m -> order appended with plan -> `activate_work_order` (`scheduler.ts:373`) -> `activateOperationWorkOrder` -> `resolveMachineBinding` (`registry-work-order-activation.ts:1249`) resolves power unit + attachment, calls `checkMachineConfigure` -> scheduler dispatch re-checks with `machine-capability.ts` -> persisted order `machineId`/`configuredAttachmentId` -> attach hours charged to the order.

## Specifics and gaps

- A till order with the tractor as `machineId` and no `attachmentId` is refused because `boundEquip.capabilities` (tractor) lacks `till` and a tractor-mounted till implement exists in the catalog.
- A till order with the plow itself as `machineId` and no attachment is refused at dispatch: `boundEquip.mount === 'tractor'` and `required_power_hp` is non-null (`machine-capability.ts:585-607`).
- No second `till` registration was found.
