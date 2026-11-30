# Gate 07 — Recoverable at real cost

Treatment, diagnostic, isolation, disposal, and depopulation are priced once and bounded; history remains.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Paid treatment stamps record | `src/farmbench/engine/livestock-health.ts#recordTreatment` |
| Schema | Exactly-once chore claims | `src/farmbench/engine/care.ts#careTaskClaimedThisDay` |
| Registration | Custom-work key blocks double pay | `src/farmbench/engine/finance.ts#customWorkCompletionKey` |
| Handler | Settlement check blocks retry | `src/farmbench/engine/finance.ts#isCustomWorkSettled` |
| Engine mutation | Cull settlement posts once | `src/farmbench/engine/livestock-processing.ts#cullSettlementCents` |
| Scheduler caller | Processor slot key blocks double-book | `src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey` |
| Persisted state | Waste duty charged for disposal | `src/farmbench/engine/waste-system.ts#chargeWasteDuty` |
| Observation | Recovery tool named per block | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` |
| Buyer gate | Residue test gates re-entry | `src/farmbench/engine/livestock-sale-gate.ts#livestockResidueTest` |
| Settlement | Single ledger post per event | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass. Evidence class: source-verified.
