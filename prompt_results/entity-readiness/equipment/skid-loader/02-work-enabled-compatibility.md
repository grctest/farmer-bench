# Stage 2 — Work enabled and compatibility (power, mount, crop scope, attachments)

**Stage verdict: Fully functional**

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| Loader carries only `construct`; non-construction work is refused | catalog row (line 429); `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (lines 112–479) | source-verified | Pass |
| `checkMachineConfigure` binds only compatible work and runs loader suitability/overload gate | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (lines 849–981) | source-verified | Pass |
| Attachment switch = 0.5 h at 8 kph (4 km) | `machinery.ts#ATTACH_SWITCH_HOURS = 0.5`, `#SWITCH_TRAVEL_KMH = 8` (lines 778, 783); configure handler lines 959–974, 726–750 | source-verified | Pass |
| Configured attachment is persisted, not a free caller label | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` stamped `attachmentId` / `configure.attachmentId` (lines 645–688) | source-verified | Pass |
| Ownership of the attachment is required | `#resolveFleetBinding` (lines 46–141) called at lines 252–260; returns `UNKNOWN_MACHINE` + `buy_machine` | source-verified | Pass (prior SKL-F01 resolved) |
| Bound `construct` order changes persisted structure condition/resale | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (lines 1605–1613) → `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` (lines 1550–1609) | source-verified | Pass |
| `CONSTRUCT_CONDITION_GAIN_PCT = 10`, idempotent on `lastConstructWorkOrderId` | `infrastructure-assets.ts` line 111; construct function lines 1567–1572, 1604 | source-verified | Pass |
| Required attachment / sub-task / load / operator gate at activation and dispatch | `machine-capability.ts` lines 385–479; `src/farmbench/tools/registry-work-order-activation.ts` line 924 | source-verified | Pass |
| A non-construct order cannot be bound to a loader and a construct job cannot be done by a non-construct machine | `machineCapabilityVerdict` capability join; `checkMachineConfigure` `implementCapabilities.includes(operation)` (lines 928–939) | source-verified | Pass |

## Complete loop trace

- **Exposed.** `configure_machine` is `configureMachineToolEntry` (order 47.5, phase `M/A/E`, domain `machinery`); work-order creation/activation are `createOperationWorkOrder` / `activateOperationWorkOrder` in `src/farmbench/tools/registry-work-orders.ts` and `src/farmbench/tools/registry-work-order-activation.ts`. Schemas are generated from the handler keys (registry canonicalizes provider schemas at construction).
- **Reachable.** `resolveFleetBinding` requires an owned fleet record that is not grounded, out of service, laid up, lease-expired, undelivered, or overdue for service (each with a specific code and enabling tool: `repair_machine`, `schedule_maintenance`, `buy_machine`, `unlay_machine`). The loader is T1/`self_propelled`, so no power-unit HP gate applies; a tractor-drawn implement would fail `required_power_hp` at `checkMachineConfigure` lines 913–927.
- **Executed.** The handler resolves the attachment from state, builds `effectiveAttachmentRec` from the catalog, and calls `checkMachineConfigure` with the live order's `operation`, the persisted `subTask`, `actualLoadT` and catalog `ratedLoadT`. On a construct sub-task, `constructAttachmentGate` (application-constraints.ts line 2001) enforces suitability, overload and tip hazard. With no live order the switch is a yard preview (`plannedOnly: true`); with a live active/reserved order it stamps `switchHoursPending` and `totalDistanceKm/remainingDistanceKm` and charges the operator's day.
- **Effective.** `stamped` persists `attachmentId` and `configure.attachmentId`, plus ballast, tyre pressure, options and installed options. A completed `construct` order with `effectData.kind === 'construct_structure'` calls `applyStructureConstruction`, which raises `condition` by 10 (capped at 100), recomputes `resaleValueCents` from a stable basis, clears storm damage at full condition, and stamps `lastConstructWorkOrderId` / `lastConstructMachineId` — an actual persisted effect, not a notice.
- **Observable and recoverable.** Refusals: `UNKNOWN_MACHINE` (unowned attachment → `buy_machine`), `IMPLEMENT_INCOMPATIBLE` (wrong sub-task / overload / wrong operation), `MACHINE_OUT_OF_SERVICE`, `MACHINE_LAID_UP`, `DUE_SERVICE`, `MACHINE_NOT_DELIVERED`, each non-destructive. `data.attachChanged`, `switchHours`, `switchKm`, `preWorkQuote` and `loaderMisuse` disclose what will happen. The activation verdict names `configure_machine` / `buy_machine` as the next tool.
- **Settled and durable.** Switch hours land on the bound order (`switchHoursPending`, distance) and on worker pay/fatigue; condition/resale uplift lands in `state.structures` and the `structures` NAV bucket (`scoring.ts#environmentalQualityBreakdown` / structure valuation). Registry invariants and post-invoke `assertStateInvariants` guard the result.
- **Repeatable and economical.** Switching A→B→A re-applies the 0.5 h/4 km charge each time; `lastConstructWorkOrderId` prevents the same work order from restoring a structure twice. A second construct order can restore condition again. No runtime probe was performed.

**Bottom line:** The loader is a real construct-capable machine; attachment state, switch cost, catalog-derived gates and the persisted structure-condition effect are all present and caller-proof.
