# Gate 07 — Recoverable at real cost

Treatment, cleanup, repair, drying, or disposal is reachable, priced once, and bounded; history is retained.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Treatment action reachable with real cost | `src/farmbench/engine/livestock-health.ts#recordTreatment` |
| Schema | Drying request schema validated before charge | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Registration | Once-only claim keys stop double recovery | `src/farmbench/engine/care.ts#careTaskClaimedThisDay` |
| Handler | Custom-work settlement key enforces exactly-once | `src/farmbench/engine/finance.ts#customWorkCompletionKey` |
| Engine mutation | Settlement check blocks duplicate completion | `src/farmbench/engine/finance.ts#isCustomWorkSettled` |
| Scheduler caller | Resume conditions gate paid continuation | `src/farmbench/engine/scheduler/carry-over.ts#resumeConditionsMet` |
| Persisted state | Antibiotic screen retains treatment history | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation | Recovery tool named by the blocking notice | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` |
| Buyer gate | Withdrawal block persists until ticks expire | `src/farmbench/engine/livestock-sale-gate.ts#livestockLotWithdrawalBlock` |
| Settlement | Single ledger post per recovery event | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass. Evidence class: source-verified.
