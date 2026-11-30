# Gate 07 — Recoverable at real cost

Chores, service, repair, re-test, and disposal are reachable, priced once, and bounded; history remains.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Treatment reachable with real cost | `src/farmbench/engine/livestock-health.ts#recordTreatment` |
| Schema | Same-tick retry detected and stopped | `src/farmbench/engine/care.ts#careTaskClaimedThisTick` |
| Registration | Same-day retry detected and stopped | `src/farmbench/engine/care.ts#careTaskClaimedThisDay` |
| Handler | Custom-work key enforces exactly-once | `src/farmbench/engine/finance.ts#customWorkCompletionKey` |
| Engine mutation | Settlement check blocks duplicate pay | `src/farmbench/engine/finance.ts#isCustomWorkSettled` |
| Scheduler caller | Resume gated on met conditions | `src/farmbench/engine/scheduler/carry-over.ts#resumeConditionsMet` |
| Persisted state | Service hours persist after repair | `src/farmbench/engine/machinery.ts#machineHoursUntilService` |
| Observation | Recovery tool named by notice | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Buyer gate | Residue test gates re-entry to sale | `src/farmbench/engine/livestock-sale-gate.ts#livestockResidueTest` |
| Settlement | Single ledger post per recovery | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass. Evidence class: source-verified.
