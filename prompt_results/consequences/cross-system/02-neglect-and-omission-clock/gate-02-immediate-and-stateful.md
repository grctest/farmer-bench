# Gate 2 — Immediate and stateful

The skip changes a persisted age, counter, severity, reserve, grade, or liability field.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Skipped chore: no call, no schema event | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | No predicate blocks the passage of time | `src/farmbench/engine/tick.ts#runTick` |
| Handler | No handler on omission | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Care ages and neglect flag recomputed each tick | `src/farmbench/engine/care.ts#careStatus`, `#herdIsNeglected` |
| Scheduler/Night caller | Dairy tank and reserve ticks run nightly | `src/farmbench/engine/dairy-operations.ts#dairyTankTick`, `#tankDumpNotice` |
| Persisted state | Missed milkings, cover-days, service hours, due-day counters | `src/farmbench/engine/automation-effects.ts#missedMilkings`, `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` |
| Observation/alert | Falling-trend and hunger/thirst tiers read reserves | `src/farmbench/engine/livestock-reserves.ts#conditionTrendIsFalling`, `#hungerTierForShare`, `#thirstTierForShare` |
| Recovery action | Paid chore re-stamps one task age only | `src/farmbench/engine/care.ts#recordCareTask` |
| Buyer/disposal gate | Grade and tank state already moved before recovery | `src/farmbench/engine/dairy-operations.ts#milkGrade` |
| Ledger/NAV settlement | Reserve alerts never mint; settlement reads same fields | `src/farmbench/engine/livestock-reserves.ts#reserveAlerts` |

Verdict: **Partially functional**
Evidence class: source-verified
