# Gate 2 — Immediate and stateful (loaders/attachments)

The first effect of every reachable trigger changes persisted loader, attachment, asset, field, crop, worker, safety or liability state; no first effect is advisory-only.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `configure_machine` writes `configure.attachmentId`; construct work order binds machine + asset | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`, `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` |
| Registration/availability predicate | Capability/power check before binding; grounded machines cannot bind | `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `#machineGrounded` |
| Handler | Configure handler persists stamps; scheduler binds `workingMachineId` | `src/farmbench/engine/machinery-system.ts#workingMachineId` |
| Engine mutation | `applyMachineWear` persists condition/hours; `machineFuelBurnL` + `fuelBurnAgainstReserve` persist fuel; construct writers persist asset condition + idempotency stamps | `src/farmbench/engine/machinery.ts#applyMachineWear`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` |
| Scheduler/Night caller | Order completion posts construct effect; Night tick posts wear/fuel/cold | `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder`, `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Persisted state | `MachineState.condition/engineHours/fuelLitres/configure`; asset `condition/failureFlags/lastConstructWorkOrderId/lastConstructMachineId`; field compaction via `compactionUplift`; worker fatigue via `fatigueGainForHours`; violations via `recordViolation` | `src/farmbench/engine/soil-grading.ts#compactionUplift`, `src/farmbench/engine/labor.ts#fatigueGainForHours`, `src/farmbench/engine/compliance.ts#recordViolation` |
| Observation/alert | First actionable alert reads the same persisted seam (service/grounded/breakdown) | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Every persisted mutation has a paired recovery writer (service, refuel, repair, rework) | `src/farmbench/engine/machinery.ts#repairMachine` |
| Buyer/disposal gate | Resale reads persisted condition, not a transient label | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | Mutations settle through ledger into NAV in the same tick/run | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Unreachable triggers (fire, spill, contamination, overload-magnitude) have no first mutation by definition; see Gate 1.

Verdict: **Fully functional**

Evidence class: source-verified
