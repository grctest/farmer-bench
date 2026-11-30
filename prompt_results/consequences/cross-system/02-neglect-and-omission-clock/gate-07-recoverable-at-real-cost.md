# Gate 7 — Recoverable at real cost

Chores, service, repair, re-test, and disposal are reachable, priced once, and bounded; history remains.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Chore, service, calibration, disposal tools registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Recovery tools phase-gated, not hidden | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Dispatcher validates recovery args | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Service and calibration restore capacity without rewinding hours | `src/farmbench/engine/machinery-system.ts#machineServiceOverdue` |
| Scheduler/Night caller | Scheduler resumes only when resume conditions hold | `src/farmbench/engine/scheduler/carry-over.ts#resumeConditionsMet` |
| Persisted state | Incident history and disability status retained | `src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing` |
| Observation/alert | Recovery options named with costs | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Recovery action | Free recovery fails closed; paid recovery charges once | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Buyer/disposal gate | Recovered-but-marked lots still gated on residual | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Ledger/NAV settlement | Single charge per recovery event | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Partially functional**
Evidence class: source-verified
