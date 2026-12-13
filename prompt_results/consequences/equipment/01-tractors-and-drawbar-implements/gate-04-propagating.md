# Gate 4 — Propagating

A tractor or implement failure must reach its paired unit, queued operations,
fields, crops, workers, contractor pool, fuel and shared capacity through actual
callers.

**Gate verdict: PASS (source-verified).**

## Propagation paths

| From | To | Mechanism | Source |
|---|---|---|---|
| Broken tractor | Same order paused | `broken.has(order.machineId)` → `pauseWorkOrder(..., 'operator', 'machine breakdown')` | [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]] |
| Broken implement | Same order paused | `workingMachineId(...)` resolved from persisted attachment stamps; `broken.has(workingId)` | same |
| Grounded machine | Order paused + notice | `machineGrounded`, `grounded` set, `MACHINE_GROUNDED` notice | same; [[src/farmbench/engine/machinery.ts#machineGrounded]] |
| Frozen field | Order paused | `soilTrafficabilityReason(field.soil) === 'frozen'` → `FROZEN_GROUND` notice | same |
| Dry tank | Order paused | `dry.has(order.machineId)` → `machine refuel — tank dry` | same |
| Machine fire | Order paused | `fireBurned.has(...)` → `machine fire — out of service` | same |
| Failed implement | Other orders using it | `attachmentMachine` out-of-service/grounded check in the shared verdict; attachment slot counted by `boundAttachmentIds` | [[src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict]], [[src/farmbench/engine/scheduler/work-orders.ts#boundAttachmentIds]] |
| Paused order | Crew/machine slot | `RESOURCE_HOLDING_STATUSES` keeps machine (and operator on operator-pause) held, so other orders cannot double-book | [[src/farmbench/engine/scheduler/work-orders.ts#RESOURCE_HOLDING_STATUSES]] |
| Repair downtime | Paused order resume | `repairResumeWorkOrderIds` persisted; `completeReadyRepairs` resumes exactly those ids | [[src/farmbench/engine/machinery.ts#pausedWorkOrderIdsForMachine]] |
| Soil damage | Later crop years | `compaction`, `deepCompaction`, `rootingDepthCm` persist on `FieldState`; deep compaction carries at 90%/crop-year | [[src/farmbench/engine/soil-grading.ts#deepCompactionCarryover]] |
| Tillage policy | Neighbouring operations | `tillageSystemForbids` refuses till/plow on strip/no-till fields at order creation | [[src/farmbench/engine/tillage-policy.ts#tillageSystemForbids]] |
| Machine capacity | Contractor fallback | `CAPACITY_SHORTFALL` notice names `hire_contractor`; contractor pool is separate physical capacity | [[src/farmbench/engine/scheduler/index.ts#createSchedulerSystem]], [[src/farmbench/engine/contractor-capacity.ts#bookContractor]] |

## Non-propagation (bounded, intentional)

- A weather/zone pause releases the operator but keeps the machine held.
- A repair completion resumes only persisted ids, so a stale list cannot resume
  an order the new job never paused (`repairResumeWorkOrderIds` rewritten on
  every repair).

## Evidence

Source-verified. No runtime probe was run to observe the seeded breakdown
sequence (**not re-probed**).
