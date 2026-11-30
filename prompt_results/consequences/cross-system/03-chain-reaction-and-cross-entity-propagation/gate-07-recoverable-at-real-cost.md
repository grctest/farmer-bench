# Gate 7 — Recoverable at real cost

Each break in the chain is reachable, priced once, and bounded; residual damage remains.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Treat, dry, repair, contain, remediate tools registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Recovery tools phase-gated | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Dispatcher validates recovery args | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Treatment records course; drying regrades bounded | `src/farmbench/engine/herd-health-programme.ts#recordTreatment`, `src/farmbench/engine/drying.ts#dryGrainLot` |
| Scheduler/Night caller | Repair restores capacity without rewinding hours | `src/farmbench/engine/machinery-system.ts#applyMachineWear` |
| Persisted state | Withdrawal and hold stamps retained after recovery | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` |
| Observation/alert | Recovery options named with costs | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Recovery action | Duplicate treatment/drying/repair idempotent or fails closed | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Buyer/disposal gate | Residual damage still gated after recovery | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Ledger/NAV settlement | Single charge per break; NAV keeps residual | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Partially functional**
Evidence class: source-verified
