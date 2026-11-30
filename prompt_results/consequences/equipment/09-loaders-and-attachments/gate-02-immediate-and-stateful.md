# Gate 2 — Immediate and stateful

The first material effect of every live trigger changes persisted loader, asset, field, crop, worker, safety or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Construct work order executes against target asset/field | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` |
| Registration/availability | Work-order operations registry admits `construct` | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` |
| Handler | Completion applies construct condition gain to structure/asset | `src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction` |
| Engine mutation | Machine hours/fuel/condition mutate on work via wear | `src/farmbench/engine/machinery.ts#applyMachineWear` |
| Scheduler/Night caller | Night machinery pass applies wear, fuel burn, grounding | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Persisted state | Machine `condition`, `hours`, fuel reserve; asset `condition`/`failure` flags | `src/farmbench/engine/machinery.ts#machineGrounded` |
| Observation/alert | Condition/fuel/service alerts from upkeep views | `src/farmbench/engine/machinery.ts#machineHoursUntilService` |
| Recovery | Rework construct, refuel, service, repair all mutate state back | `src/farmbench/engine/machinery.ts#repairMachine` |
| Buyer/disposal | Post-effect condition feeds resale and auction quotes | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | Mutations settle to ledger and NAV exactly once | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass
Evidence class: source-verified
