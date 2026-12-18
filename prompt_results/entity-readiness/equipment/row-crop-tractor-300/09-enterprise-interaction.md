# Stage 9: Interaction with the enterprise it serves

**Stage verdict: Fully functional** — evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `transport_machine` is a registered operation; `hire_contractor`, `get_action_capacity`, work-order tools registered once. |
| Reachable | PASS | `capacityResourcesForState` derives machine slots from the delivered serviceable fleet; `hire_contractor` gated by external-labor policy. |
| Executed | PASS | Scheduler binds qualified resources or queues with actionable activation; `machineCapabilityVerdict` gate shared. |
| Effective | PASS | Tractor-dependent jobs persist crop/haul outcomes; grounded/laid-up units fail safe. |
| Observable and recoverable | PASS | `capacityTruthView` governing constraint, `WORK_ORDER_REASSIGNED`, `hire_contractor` fallback. |
| Settled and durable | PASS | Work-order/completion effects and ledger postings persist; invariants check capacities. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Trace

- **Capacity.** `scheduler/capacity.ts#capacityResourcesForState` derives machines from the delivered, serviceable fleet (excluding yard-only `construct` implements) and trucks from serviceable `grain_truck*` units; `DEFAULT_CAPACITY_RESOURCES` is a floor, not a phantom slot. `get_action_capacity` publishes the same slots used by dispatch. Buying/delivering the 300 hp tractor raises binding capacity; a grounded, laid-up, undelivered, lease-expired or overdue-service unit is excluded.
- **Work-order binding.** `activateOperationWorkOrder` (`registry-work-order-activation.ts`) computes `machineCapabilityVerdict` from state+catalog (including the bound implement) and threads it into `activateWorkOrder`; a failing verdict routes to a queued order with an actionable activation path (`withActivationView` stamps `workOrderId`/`workOrderStatus`/`enablingTool`). `scheduler/index.ts#runScheduler` binds qualified operators, honors daylight, and checks the same verdict at dispatch and weather-paused resume.
- **Storage/haul.** `storage-logistics.ts#storageCapacityAvailable`/`storedQuantityInStructure` bound produce entering a structure; `transport_machine`/`haul` work orders use the bound tractor/truck as real capacity. `operatorQualifiedForOperation` applies the CDL gate for `haul`/`transport_machine` using `FARM_CDL_EXEMPT_MILES`.
- **Contractor fallback.** `hire_contractor` (`registry/machinery/hire-contractor.ts#hireContractorToolEntry`) books capacity-limited custom work (`contractor-capacity.ts#bookContractor`, per-service crew-day pools, `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek`), available when external labor is allowed (`availableToolsForState` line 1071). It is a genuine capacity substitute, not a management sim.
- **Fail-safe.** A grounded, broken, dry, laid-up or unbound tractor cannot complete a tractor-dependent job for free: `createMachinerySystem` pauses the order and emits a notice with `repair_machine`/`refuel`/`configure_machine` enabling tool; `applyCropWorkOrderCompletion` only fires on completed work.
- **Symbols.** `scheduler/capacity.ts#capacityResourcesForState`, `#phaseCapacity`, `#capacityTruthView`; `scheduler/index.ts#createSchedulerSystem`, `runScheduler`, `#operatorQualifiedForOperation`; `scheduler/machine-capability.ts#machineCapabilityVerdict`; `registry-work-order-activation.ts#activateOperationWorkOrder`; `work-order-planning.ts#withActivationView`; `contractor-capacity.ts#bookContractor`; `registry/machinery/hire-contractor.ts#hireContractorToolEntry`; `storage-logistics.ts#storageCapacityAvailable`.

## Entity-specific checks

- The tractor's `transport_machine` capability is consumed by real work-order operations, not a catalog string.
- `storageCapacityAvailable` and scheduler binding see the tractor as real capacity once delivered/serviceable.
- `hire_contractor` is a genuine fallback when the unit is out of service (subject to external-labor policy and crew-day pool).
- Tractor-dependent high-capacity jobs fail safe when grounded — source-verified.

## Findings

- No stage-specific finding.

Back to the [pack index](README.md).
