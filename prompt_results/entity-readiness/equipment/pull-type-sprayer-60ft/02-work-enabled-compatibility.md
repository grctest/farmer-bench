# Stage 2: Work enabled and compatibility

**Stage verdict: Fully functional.** Evidence class: **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | one `spray_field` entry (`tools/registry/field-work.ts`, line 370); `configure_machine` (`machinery-configure.ts`, order 47.5); `activate_work_order` in scheduler group |
| Reachable | PASS | runnable tractor/operator auto-bound or `QUEUED` with `activate_work_order`; certification/specialty gates documented at `spray_field` and enforced at activation |
| Executed | PASS | `createSprayWorkOrder` → `activateOperationWorkOrder` → `machineCapabilityVerdict` → `applyCropWorkOrderCompletion` |
| Effective | PASS | condition/engine-hours/distance and pest/crop effects execute through the bound tractor + implement |
| Observable and recoverable | PASS | `IMPLEMENT_INCOMPATIBLE` reason states the hp shortfall; `withActivationView` keeps a proposal visible |
| Settled and durable | PASS | work-order operations bind qualified resources; post-invoke invariants |
| Repeatable and economical | NOT RE-PROBED | no fixed-seed run |

## Trace

- **Public tool / schema:** `spray_field` (`field-work.ts`, lines 370+) requires `fieldId`, `productId` (crop_protection, per L), `rateLPerAcre`; optional `machineId/implementId`, `waterVolumeLPerAc`, nozzle/pressure/boom settings, `tankMixIds`, ticket fields and strict label mode. The handler calls `createSprayWorkOrder` (`registry-work-orders.ts`, line 1952).
- **Registration / availability:** only one `name: 'spray_field'` exists in `src/farmbench/tools` (verified by search); no shadow `spray` tool. `configure_machine` is registered in the separate `machinery-configure.ts#configureMachineToolEntry` group (not `machineryToolEntries`) but is assembled into `TOOL_REGISTRY` and provider-visible — a registry-location nuance, not a reachability gap.
- **Handler / gate:** `machinery.ts#checkMachineConfigure` (lines 849–981) rejects `powerHp < requiredPowerHp` with code `IMPLEMENT_INCOMPATIBLE` and a reason naming required/offered hp (lines 913–927), and rejects an implement lacking the `spray` capability (lines 928–939). The same power gate is enforced in `scheduler/machine-capability.ts#machineCapabilityVerdict` at lines 595–606 and elsewhere. `resolveFleetBinding` (machinery-configure.ts) refuses undelivered, laid-up, grounded, out-of-service or lease-expired units.
- **Attachment time:** `ATTACH_SWITCH_HOURS = 0.5` (`machinery.ts`, line 778) is returned as `switchHours` by `checkMachineConfigure` (line 960) and charged by `configure_machine` to a bound active order.
- **Scheduler/Night:** `activateOperationWorkOrder` computes the state/catalog capability verdict and threads it into `activateWorkOrder` (`registry-work-order-activation.ts`); `scheduler/index.ts#createSchedulerSystem` runs dispatch.
- **Persistence/invariants:** work orders carry `machineId`, `operatorId`, `effectData`, `areaRateAcH`; operation/`effectData.kind` coupling is checked by `assertStateInvariants`.
- **Observation:** `get_action_capacity` publishes governing constraint (`scheduler/capacity.ts#capacityTruthView`); `get_machine_status` publishes attachment/configure.
- **Settlement:** activation is chargeable only when resources bind; the 18.3 m / 7 ac/h geometry is echoed in `ignoredArgs` and the engine derives passes/hours from `machinePhysicsForOrder`.

## Entity-specific checks

- `sprayer_pull_60ft` has `required_power_hp: 75` and `capabilities: ["spray"]`, so a <75 hp tractor is refused with `IMPLEMENT_INCOMPATIBLE`.
- The 18.3 m boom cannot work unattached (binding gate), without a labelled chemical (`productId` validation + inventory gate), or without a crop to treat (field/stage gates in `createSprayWorkOrder`).

## Findings

- No stage-specific open finding.

Back to the [pack index](README.md).
