# Gate 10 — Repeatable and economical

A second season terminates without harness faults and guard paths fail safely, with
support costs separated from viability and spill/fire paths excepted.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Wrong tractor/attachment, stale depth and missing calibration rejected or priced | `src/farmbench/engine/application-constraints.ts#weedToolDecision`, `src/farmbench/engine/calibration.ts#calibrationOverdue` |
| Registration/availability predicate | Skill, calibration and condition predicates gate orders before charging | `src/farmbench/engine/scheduler/index.ts#stone_pick`, `src/farmbench/engine/machinery.ts#machineGrounded` |
| Handler | Misconfigured orders rejected with codes and unchanged state | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` |
| Engine mutation | Grounded machines progress at rate 0 instead of faulting the run | `src/farmbench/engine/machinery.ts#machineWorkRateFactor` |
| Scheduler/Night caller | Fixed canonical system order; multi-season projection terminates | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/soil.ts#projectWeedSeedbank` |
| Persisted state | Terminal state carries bankruptcy/owner-death short-circuit | `src/farmbench/engine/facade.ts#endPhase` (per `lat.md/navigation.md`) — committed-artifact |
| Observation/alert | Guard rejections name the enabling tool for the next round | `src/farmbench/engine/observe-alerts.ts` (enabling-tool map) |
| Recovery action | Treatment, lay-up and repair support costs publish separately from crop margin | `src/farmbench/engine/pests.ts#weedSpeciesTreatmentChargeCents`, `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` |
| Buyer/disposal gate | Forced-liquidation NAV reported separately from holding NAV | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Ledger/NAV settlement | Score carries opening and terminal bases across seasons | `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Spill/fire economy | MISSING — no implement-spill/fire cost path exists to separate | MISSING |

Verdict: Partially functional
Evidence class: source-verified
