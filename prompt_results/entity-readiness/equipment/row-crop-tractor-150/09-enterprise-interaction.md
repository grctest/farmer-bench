# Stage 9: Interaction with the enterprise it serves

**Stage verdict: Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `hire_contractor` gated by external-labor policy; capacity read tools present |
| Reachable | PASS | capacity derived from serviceable fleet; contractor from state quote |
| Executed | PASS | work orders bind the tractor or queue; contractor books real crew-days |
| Effective | PASS | planting/cultivation/haul work completes only with capable bound capacity |
| Observable and recoverable | PASS | binding refusals name enabling tools; paused orders surface alerts |
| Settled and durable | PASS | capacity snapshot and bookings persist; no free completion |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Trace

`capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:343`) derives machine slots from the serviceable delivered fleet (excluding yard-only specialists), so the tractor is real bindable capacity; `get_action_capacity` reports the same slots. `machineCapabilityVerdict` (`src/farmbench/engine/scheduler/machine-capability.ts:112`) is the single gate used by both `activate_work_order` and the scheduler; it refuses grounded/out-of-service/laid-up/lease-expired/undelivered/overdue-service machines, cold-start and empty-tank cases, and checks the bound implement's capability, `required_power_hp` and crop scope (`:765-799`, `:803-828`). `availableToolsForState`/`TOOL_REGISTRY` route the verdict into activation; `createSchedulerSystem` dispatches against the same capacity budget (`lat.md/scheduler.md#Scheduling loop`). A tractor-dependent job therefore fails safe: a grounded power unit pauses its active order with a named reason and cannot complete for free (`machinery-system.ts:541-569`).

`hire_contractor` (`src/farmbench/tools/registry/machinery/hire-contractor.ts:199`, `available: externalLaborAllowed`) books regional crew-days from a seeded per-service pool with a state-derived quote and writes real field effect for harvest/spray/till (hauling/baling/trucking are recorded-only with a locked cost), giving a genuine fallback while the tractor is out of service. `storageCapacityAvailable` (`src/farmbench/engine/storage-logistics.ts:762`) and `storedQuantityInStructure` (`:770`) bound grain entering a structure independently of personnel safety gates; grain movement uses `transport_machine`/`haul` binding on the tractor/truck fleet. Evidence class: source-verified.

## Entity-specific checks

- The tractor is a serviceable machine slot only when delivered, condition > 40 and not out of service/laid up/overdue.
- `hire_contractor` availability follows the run's external-labor policy and is a capacity substitute, not a management sim.
- `transport_machine` orders use the tractor's catalog capability; truck double-booking refusal applies to truck-fleet operations.

## Findings

- No stage-specific open finding.

Back to the [pack index](README.md).
