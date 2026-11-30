# Gate 07 — Recoverable at real cost

Each break in the chain is reachable, priced once, and bounded; residual damage remains.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Treatment breaks disease chain | `src/farmbench/engine/livestock-health.ts#recordTreatment` |
| Schema | Drying breaks wet-grain chain | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Registration | Exactly-once claim keys | `src/farmbench/engine/care.ts#careTaskClaimedThisDay` |
| Handler | Custom-work key blocks double pay | `src/farmbench/engine/finance.ts#customWorkCompletionKey` |
| Engine mutation | Repair keeps hours, removes grounding | `src/farmbench/engine/machinery.ts#machineHoursUntilService` |
| Scheduler caller | Resume gated on conditions | `src/farmbench/engine/scheduler/carry-over.ts#resumeConditionsMet` |
| Persisted state | Burst gate cleared only by paid fix | `src/farmbench/engine/water-rights.ts#applyBurstFromField` |
| Observation | Recovery tool named per block | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` |
| Buyer gate | Residue test gates re-entry | `src/farmbench/engine/livestock-sale-gate.ts#livestockResidueTest` |
| Settlement | Single ledger post per break | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass. Evidence class: source-verified.
