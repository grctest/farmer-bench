# Stage 2 — Work enabled and compatibility

**Stage verdict:** Partially functional. A `spray` work order is reachable and registry-exposed with no shadow registration, and `checkMachineConfigure` correctly refuses an underpowered tractor **when an attachment is explicitly supplied**; however the live auto-binding and direct `spray_field` paths never invoke that gate, so the 75 hp tractor requirement and implement attachment are not enforced in practice.

**Evidence class:** source-verified; no runtime probe.

## Evidence matrix

| # | Material claim | Class | Source symbol (file:line) | Gate | Result |
|---|---|---|---|---|---|
| 2.1 | `spray_field` registered once, phase `M/A/E`, `field_work` domain | source-verified | `registry/field-work.ts#spray_field:120-135`; name scan across `tools/` found one registration | Exposed | Pass |
| 2.2 | `configure_machine`, `repair_machine`, `manage_sprayer`, `calibrate_equipment` registered once each | source-verified | `machinery-configure.ts:19-27`; `machinery-repair.ts:29-38`; `sprayer-hygiene.ts`; `machinery-logistics.ts:41-48` | Exposed | Pass |
| 2.3 | `checkMachineConfigure` enforces tractor power ≥ `required_power_hp` with `IMPLEMENT_INCOMPATIBLE` | source-verified | `machinery.ts#checkMachineConfigure:463-497` | Reachable | Pass **only** on explicit attachment path |
| 2.4 | 0.5 h attach/switch charged as extra order travel | source-verified | `machinery.ts#ATTACH_SWITCH_HOURS:431`, `#SWITCH_TRAVEL_KMH:436`, `#checkMachineConfigure:510-521`; `machinery-configure.ts:416-417`; activation `:643-652` | Effective | Pass on explicit attach path |
| 2.5 | Activation auto-bind picks first free machine without `attachmentId` | source-verified | `registry-work-order-zones.ts#bindRunnableCropWorkOrder:269-340` (candidate loop :324-339) | Reachable | **Fail** — SPS-60-02 |
| 2.6 | Capability verdict accepts any bound machine when some owned machine can spray | source-verified | `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:119-140` | Reachable | **Fail** — SPS-60-02 |
| 2.7 | `spray_field` accepts `machine_id` directly; sprayer can be bound standalone | source-verified | `registry/field-work.ts:124-132`; `registry-work-orders.ts:939-941` | Reachable | **Fail** — SPS-60-02 |
| 2.8 | Operator certification + WPS handler gate enforced at activation | source-verified | `registry-work-order-activation.ts:193-252` | Executed | Pass |
| 2.9 | Work-order completion requires a real `spray_field` effect and a labelled product | source-verified | `registry-work-orders.ts:236-245`; `work-order-label-checks.ts:86-114` | Executed | Pass |
| 2.10 | No crop to treat: scouting threshold / resistance block on booking | source-verified | `registry/field-work.ts#sprayThresholdBlock:127-131` | Reachable | Pass |
| 2.11 | No second shadow `spray` registration; duplicate names throw at registry build | source-verified | `registry.ts#TOOL_BY_NAME:432-441` | Exposed | Pass |

## Full end-to-end trace

**Public tool/action + exact schema.** `spray_field` action `spray` (`registry/field-work.ts:120-125`) accepts `product_id`, `rate_l_ac`, `machine_id`, `operator`, optional `implementWidthM`/`speedKmh`, nozzle/pressure/boom/water-volume, `tankMixIds`, ticket fields; generated schema admits aliases (`input-schema-fallbacks.ts:404-436,774`). `configure_machine` accepts `machineId`, `attachmentId`, `headerId`, `options`, `cropId` and previews via `preview` (`machinery-configure.ts:22-27,59-60`).

**Registration / availability predicate.** Both in `TOOL_REGISTRY` via `fieldWorkToolEntries` and `machineryToolEntries` (`registry.ts:169`); phase and state filters at `registry.ts#availableToolsForState:498-516` do not restrict them; no placeholder/shadow entry (source-verified name scan).

**Handler.** `spray_field.invoke` calls `sprayThresholdBlock` then `createSprayWorkOrder` (`field-work.ts:126-134`). `createSprayWorkOrder` validates product category/unit, rate, changeover, acres, setup bounds, tank mix, inventory, labels, then creates and optionally activates the order (`registry-work-orders.ts:893-1207`). `activateOperationWorkOrder` resolves optional attachment binding (`registry-work-order-activation.ts:146-149`) and calls `checkMachineConfigure` only when an attachment argument exists (`resolveMachineBinding:753-884`, invoked check at :852-869).

**Engine mutation.** An accepted spray creates a `WorkOrderState` with `effectData.kind: 'spray_field'` (`registry-work-orders.ts:1148-1168`); activation reserves/activates it with `machineId`/`operatorId` (`registry-work-order-activation.ts:611-652`) and stamps `configuredAttachmentId`/`configuredHeaderId` and switch travel when an attachment is given.

**Scheduler/Night caller.** `runScheduler` and `activate_work_order` share `machineCapabilityVerdict` (`machine-capability.ts:68-220`; scheduler call `scheduler/index.ts` via the same gate per `lat.md/v6-remediation.md#Night and work-order wiring`), but the verdict's `capableOwned` fallback (`:119-140`) lets any machine pass.

**Persisted state + invariants.** `order.machineId`, `operatorId`, `configuredAttachmentId`, `effectData.sprayerMachineId`, `operation`/`effectData.kind` coupling are persisted and checked by `assertStateInvariants` (`invariants.ts:462`, `:795-896`). Machine `attachmentId`/`configure.attachmentId` stamped on activation (`registry-work-order-activation.ts:658-674`).

**Observation/alert.** `buildObservation` surfaces proposed orders naming `activate_work_order`, machine and operator; `NOT_CERTIFIED`, `IMPLEMENT_INCOMPATIBLE`, `MACHINE_NOT_DELIVERED` are specific rejection codes carrying machine/reason data (`registry-work-order-activation.ts:98-149,216-252`).

**Ledger/NAV settlement.** No cash posts at spray booking; inventory is reserved and debited at completion (`crop-operations.ts:500-529`). Attached-switch travel adds distance to the active order, not cash (`registry-work-order-activation.ts:643-652`).

**Exact source symbols.** `tools/registry/field-work.ts#spray_field:120`; `tools/registry-work-orders.ts#createSprayWorkOrder:893`; `tools/registry-work-order-activation.ts#activateOperationWorkOrder:80`, `#resolveMachineBinding:753`; `tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder:269`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:68`; `engine/machinery.ts#checkMachineConfigure:463`, `#ATTACH_SWITCH_HOURS:431`; `tools/registry/machinery-configure.ts#configureMachineToolEntry:19`.

## Findings raised here
- **SPS-60-02 (High)** — 75 hp floor and tractor+implement binding not enforced on the live spray path.
- SPS-60-03 (High) — implement width/capacity hard-coded (carried to stage 5).
