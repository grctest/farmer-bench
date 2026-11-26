# Stage 2 — Work enabled and compatibility

**Stage verdict: Partially functional.** A `till` order can be created, no-till/strip-till fields are refused, and the horsepower/capability check exists — but it is only invoked when the caller explicitly supplies `attachmentId`, so the 4.6 m implement can work unattached and an underpowered tractor can be bound.

## Persona trace

The agent creates `start_work_order operation=till`, binds a 150 hp tractor with the cultivator attached and an operator, and expects a specific rejection for an underpowered tractor or an unattached/fobbidden implement.

### Evidence matrix

| Trace element | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Public tool / action + schema | `start_work_order` (`tools/registry/scheduler.ts:269-287`) with `operation='till'` default; schema keys include `operation`, `fieldId`, `acres`, `implementWidthM`, `speedKmh`, `attachmentId`, `machineId`, `operatorId` (`input-schema-fallbacks.json:start_work_order`); `activate_work_order` (`scheduler.ts:288-355`) keys `workOrderId`, `machineId`, `operatorId`, `attachmentId`; `configure_machine` (`machinery-configure.ts:19-425`) | source-verified | Exposed | Pass |
| Registration / availability predicate | `schedulerToolEntries` and `configureMachineToolEntry` spread once (`tools/registry.ts:133,169`); `WORK_ORDER_OPERATIONS` includes `till` (`scheduler/work-orders.ts:16-39`); `EQUIPMENT_OPERATIONS` includes `till` (`catalog/equipment.ts:8-29`); no second `till` registration (`hire_contractor service='till'` is a separate contractor-capacity path, `machinery.ts:896-1426`) | source-verified | Exposed | Pass |
| Handler | `createOperationWorkOrder` (`registry-work-orders.ts:184-420`) rejects no-till/strip-till via `tillageSystemForbids` (`:203-213`); `activateOperationWorkOrder` (`registry-work-order-activation.ts:611-696`) resolves binding and stamps attachment | source-verified | Executed | Pass |
| Engine mutation | `createWorkOrder` (`work-orders.ts:378-458`) stores plan, field, acres, status `proposed`; `reserveWorkOrder`/`activateWorkOrder` (`:509-543`) bind machine+operator; `configure_machine` stamps `attachmentId` on machine state (`machinery-configure.ts:315-336`) | source-verified | Effective | Pass |
| Scheduler / Night caller | `machineCapabilityVerdict` (`scheduler/machine-capability.ts:68-220`) gates activation (`:562-570`) and auto-dispatch (`scheduler/index.ts:698-710`); for `till` it checks only fleet-level till capability (`:108-118`) and bound-machine serviceability, **not** bound-machine capability or attachment; `checkMachineConfigure` (`machinery.ts:463-524`) enforces hp floor and operation capability only when `attachmentId` is supplied (`registry-work-order-activation.ts:764-862`) | source-verified | Executed / Effective | Fail (FC-01, FC-14) |
| Persisted state + invariants | `WorkOrderState` (`work-orders.ts:258-328`) stores `machineId`, `operatorId`, `configuredAttachmentId`, `trafficOverride`; `assertStateInvariants` requires active/proposed bindings (`invariants.ts:462-466`) | source-verified | Settled | Pass |
| Observation / alert | `buildObservation` surfaces proposed orders with `activate_work_order`, machine and operator (`lat.md/tools#Observations`; `observe.ts`); `get_action_capacity` reports bindable slots (`scheduler.ts:175-266`) | source-verified | Observable | Pass |
| Ledger / NAV settlement | Attach switch `check.switchKm` added to order distance only (`machinery-configure.ts:361-391`, `registry-work-order-activation.ts:642-654`); 0.5 h `switchHours` is reported but never charged as labor/fuel (FC-12) | source-verified | Settled | Fail (FC-12) |
| Exact rejection codes | `TILLAGE_SYSTEM_CONFLICT` with `tillageSystem`+`reason` (`registry-work-orders.ts:203-213`); `IMPLEMENT_INCOMPATIBLE` with reason `implement needs N hp but the power unit offers M hp` (`machinery.ts:488-497`) or `implement cannot perform <operation>` (`:498-509`) | source-verified | Observable | Pass |

## Full trace

1. **Public tool/action + schema**: `start_work_order` is the sole till-order creation path in normal play; `configure_machine` is the standalone attach/switch path. Both schemas admit the documented arguments.
2. **Registration/availability**: `TOOL_REGISTRY` asserts unique names (`registry.ts:432-441`). No duplicate `till` tool exists; the contractor `till` service is a distinct paid capacity path that calls `applyFieldOperationCompletion` with a synthetic order (`machinery.ts:1283-1309`).
3. **Handler → engine mutation**: `createOperationWorkOrder` checks no-till/strip-till (`tillage-policy.ts:75-103`), computes plan via `planForZoneRequest`/`planOperation` with caller `implementWidthM` default 6 (FC-05), and appends a `proposed` order. Activation binds a machine and operator.
4. **Scheduler/Night caller**: `machineCapabilityVerdict` is the *one* gate shared by activation and dispatch. For `till`, it passes when any fleet machine has `till` and the bound machine is serviceable/delivered; it does not verify that the bound machine is the tractor or that the cultivator is attached. The stronger `checkMachineConfigure` hp/capability check runs only if `attachmentId` was passed to activation.
5. **Persisted state/invariants**: `configuredAttachmentId` is stamped when an attachment is supplied; no invariant requires it for `till`.
6. **Observation/alert**: no-till refusal returns a specific code, not a silent accept; untrafficable fields are handled at Stage 3.
7. **Ledger/NAV settlement**: no cash moves on bind; attach switch adds distance only, not hours (FC-12).
8. **Evidence class**: all source-verified; no runtime probe.

## Gate assessment

- **Exposed** Pass. **Reachable** Pass (with 150 hp tractor + attachment). **Executed** Pass. **Effective** Fail — the implement can be omitted and the hp floor bypassed (FC-01/FC-14). **Observable/recoverable** Pass (specific codes). **Settled/durable** Fail (FC-12). **Repeatable/economical** source-pass, runtime not re-probed.
