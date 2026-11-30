# Gate 4 — Propagating

Real callers reach the whole herd, other rations/lots, shared milking/crew capacity, water, processors and liabilities.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Ration and milking work orders consume shared crew/equipment | `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight` |
| Registration/availability | Health programme schedules herd-wide tasks | `src/farmbench/engine/herd-health-programme.ts#scheduleHealthProgramme` |
| Handler | Due-task gates block or degrade herd work | `src/farmbench/engine/herd-health-programme.ts#dueHealthTasks` |
| Engine mutation | Head-weighted tank temperature couples the whole herd | `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC` |
| Scheduler/Night caller | Night work pass propagates missed windows herd-wide | `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight` |
| Persisted state | Herd ration/herd-work alerts persist per herd | `src/farmbench/engine/herd-work.ts#herdWorkAlerts` |
| Observation/alert | Work alerts disclose capacity misses and recovery | `src/farmbench/engine/herd-work.ts#herdWorkAlerts` |
| Recovery | Routine procedures gated by operator qualification | `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure` |
| Buyer/disposal | Processor standing reads herd-level milk truth | `src/farmbench/engine/dairy-operations.ts#milkSettlementMultiplier` |
| Ledger/NAV settlement | Shared-capacity losses settle to ledger/NAV once | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass
Evidence class: source-verified
