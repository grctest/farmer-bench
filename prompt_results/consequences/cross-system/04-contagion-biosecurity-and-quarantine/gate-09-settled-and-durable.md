# Gate 9 — Settled and durable

**Verdict: Fully functional (source-verified).**

Head/lot removal, fine, payable and NAV post once and survive replay/year rollover.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `sell_product`, processor delivery, `manage_waste`, `end_phase` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore`, `facade.ts#endPhase` |
| Engine mutation | `ledger.ts#postLedgerEntry`; `livestock-processing.ts#processorSlotLedgerKey`; `waste-system.ts#chargeWasteDuty` |
| Scheduler / Night caller | `runTick` |
| Persisted state | `processorSlotLedger`, `LedgerState.postings`, `finance.cashCents` |
| Observation / alert | `previousDayResult` |
| Recovery action | n/a |
| Buyer / disposal gate | processor capacity |
| Ledger / NAV settlement | `computeNav`, `forcedLiquidationNav`, `scoreFarmRun` |
| Exact source symbol | `src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey` |
| Evidence class | source-verified |

## Notes
`processorSlotLedgerKey` (`processor:year-day`) makes a second booking for the same processor/day visible to `processorBookedHead`, so capacity cannot be double-booked (`livestock-processing.ts:180-219`). `cullSettlementCents` is one settlement breakdown for every cull outlet (`:589-640`). `postLedgerEntry` is balanced and once-keyed.
