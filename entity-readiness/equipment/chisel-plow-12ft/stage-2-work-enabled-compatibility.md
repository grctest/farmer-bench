# Stage 2 — Work enabled and compatibility

**Verdict: Not functional.** The no-till refusal and duplicate-registration checks hold, but the core requirement that a `till` order bind the plow and a ≥150 hp tractor is not enforced: the order binds the alphabetically-first serviceable machine, the capability gate is fleet-wide, and `checkMachineConfigure` skips both checks when no `attachmentId` is supplied (CP12-002). The 0.5 h switch time is reported, not charged (CP12-009).

## Evidence matrix

| Material claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `till` in `EQUIPMENT_OPERATIONS` and in `WORK_ORDER_OPERATIONS` | `catalog/equipment.ts:9`; `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` | source-verified | Exposed | Pass |
| No second shadow `till` registration | `TOOL_BY_NAME` uniqueness `registry.ts:431-441`; machinery entries at `registry.ts:169` | source-verified | Exposed | Pass |
| `checkMachineConfigure` rejects an underpowered tractor with `IMPLEMENT_INCOMPATIBLE` reason | `engine/machinery.ts#checkMachineConfigure:463-497` | source-verified | Executed | Partial (only when `attachmentId` supplied) |
| `configure_machine` exposes attach + 0.5 h switch + 8 kph travel | `tools/registry/machinery-configure.ts:19-27`; `machinery.ts#ATTACH_SWITCH_HOURS:431`, `#SWITCH_TRAVEL_KMH:436` | source-verified | Exposed | Pass |
| 0.5 h switch charged to operator/fuel | `machinery-configure.ts:366-390`; `activation.ts:643-652` | source-verified | Effective | **Fail (CP12-009)** |
| `till` work order binds plow + tractor + operator + eligible field | `registry-work-order-zones.ts#bindRunnableCropWorkOrder:269-340`; `machine-capability.ts#machineCapabilityVerdict:68-118` | source-verified | Reachable | **Fail (CP12-002)** |
| 3.7 m plow cannot work unattached | `registry-work-orders.ts:330-345` (attachment only for weed/harvest); `machinery.ts:483-509` (skip when no attachment) | source-verified | Executed | **Fail (CP12-002)** |
| No-till field refuses `till` with specific code | `registry-work-orders.ts:203-213` (`TILLAGE_SYSTEM_CONFLICT` + reason); `tillage-policy.ts#tillageSystemForbids:98`; `invariants-extra.ts:1443` | source-verified | Executed | Pass |
| Operator requirement / capacity | `registry-work-order-zones.ts:296-302`; `scheduler/index.ts:524-546` | source-verified | Reachable | Pass |
| Grounded/broken plow blocks the order | `machine-capability.ts:74-92`; `machinery-system.ts:262-275` | source-verified | Recoverable | Partial (bound machine only, CP12-005) |

## Full trace

- **Public tool/action + schema.** `start_work_order` (`domain: scheduler`, `action: start`, `phase: M/A/E`, `order: 10`, `registry/scheduler.ts:272-285`) defaults `operation` to `till`; its generated schema admits `operation`, `fieldId`/`field_id`, `attachmentId`, `machineId`, `operatorId`, `implementWidthM`, `speedKmh`, `trafficOverride`, `zones`, `cellM` (`input-schema-fallbacks.json` key `start_work_order`). `activate_work_order` (`order: 12`, `registry/scheduler.ts:291-352`) admits the same binding keys plus `workOrderId`/`id`. `configure_machine` (`domain: machinery`, `action: configure`, `order: 47.5`, `machinery-configure.ts:19-25`).
- **Registration/availability predicate.** Three distinct tools (`start_work_order`, `activate_work_order`, `configure_machine`) registered once; no `till`-named tool exists, so no shadow registration. Phase gating via `toolsForPhase`/`availableToolsForState` (`registry.ts:481-517`).
- **Dispatcher path.** `invokeTool` → `validateToolArgs` → `normalizeToolArgKeys` → handler; argument aliases `machine_id`, `field_id`, `attachment_id` normalized at `registry-types.ts:206-276`.
- **Handler.** `createOperationWorkOrder` (`registry-work-orders.ts:184-399`) validates the field, rejects no-till (`tillageSystemForbids`, `:203-213`), builds the order with caller `implementWidthM` default 6 and `speedKmh` default 6 (`:316-320`) and attaches only for `weed`/`harvest` (`:330-345`). `bindRunnableCropWorkOrder` loops free machines × operators calling `activateOperationWorkOrder` (`registry-work-order-zones.ts:324-340`). `resolveMachineBinding` (`activation.ts:753-884`) calls `checkMachineConfigure` only when the caller supplies `attachmentId` (`:852-869`).
- **Engine mutation.** `createWorkOrder` builds a `proposed` order; activation stamps `machineId`, `operatorId`, `attachmentId` and sets `active`/`queued` (`activation.ts:643-686`); `configure_machine` stamps `attachmentId` on the machine and adds `switchKm` to a bound active order (`machinery-configure.ts:315-393`).
- **Scheduler/Night caller.** `runScheduler` (`scheduler/index.ts:...`) gates on `field.trafficable`/`trafficOverrideFor` (`:549-565`), machine availability (`:567-586`), operator qualification (`:524-546`) and productive hours via `machineWorkRateFactor(machine.condition)` (`:598-620`); `createMachinerySystem` applies wear/breakdown to `order.machineId` (`machinery-system.ts:159-260`).
- **Persisted state + invariants.** `workOrders[].machineId/operatorId/attachmentId/configuredAttachmentId`, `machinery.machines[].attachmentId`; `assertStateInvariants` (`invariants.ts:89`) enforces bound machine/operator identity and unique IDs.
- **Observation/alert.** Proposed orders surface as `work_order` alerts naming `activate_work_order` (`tools.md`, `observe.ts`); `buildObservation` (`observe.ts:1669`) reports work orders and alerts. No specific alert tells the agent that its `till` order lacks a plow (gap under CP12-002).
- **Ledger/NAV settlement.** No cash at creation/attachment; switch time produces no ledger post (gap CP12-009); scheduler later posts fuel/wear via `postWorkOrderCosts` (`scheduler/index.ts:1212-1254`).
- **Evidence class:** source-verified; runtime not re-probed.

## Gaps carried forward
CP12-002 (Critical), CP12-009 (Medium), CP12-005 (partial grounded coverage). See `findings-and-fixes.md`.
