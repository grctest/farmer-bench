# Gate 02 — Immediate and stateful

The first effect of neglect changes persisted condition, hours, debt, fuel, out-of-service, or work-order state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Condition write | wear/persisted condition mutated in place | src/farmbench/engine/machinery.ts#applyMachineWear |
| Hour clock | engine hours advance toward service interval | src/farmbench/engine/machinery.ts#machineHoursUntilService |
| Overdue flag | overdue derived from hours and distance clocks | src/farmbench/engine/machinery.ts#machineServiceOverdue |
| Distance clock | 500 km service threshold persisted on odometer | src/farmbench/engine/machinery.ts#MACHINE_SERVICE_DISTANCE_KM |
| Fuel state | reserve floor enforced on burn math | src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L |
| Grounding | grounded predicate persisted on machine record | src/farmbench/engine/machinery.ts#machineGrounded |
| Rate effect | work rate scaled by persisted condition | src/farmbench/engine/machinery.ts#machineWorkRateFactor |
| Cold risk | start failure risk from winter diesel plus freeze | src/farmbench/engine/machinery.ts#coldStartFailureRisk |
| Work-order pause | broken unit pauses bound order | src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder |
| Snapshot | mutated machine state persisted and hashable | src/farmbench/engine/facade.ts#stateHash |

Verdict: Pass

Evidence class: source-verified
