# Stage 6 — Settlement

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do auction/cull cash, processor receivables and `process_livestock` inventory lots reconcile through `sell_product` exactly once with consistent NAV?

## Trace

| Element | Value |
|---|---|
| Processor receivable | booked at sale by `processorPickupFromSale` (489); settled by `src/farmbench/engine/market-system.ts#settleDueProcessing` (1131, called at 550) in the Night pass
| Cross-year | scheduled item carries `dueYearIndex` from the absolute requested day, so day-365 rollover is handled
| Auction/cull | immediate cash settlement
| Inventory | `process_livestock` transfers removed livestock carrying value into inventory and records conversion gain/loss; `sell_product` recognizes margin
| Provenance | `src/farmbench/engine/livestock-value.ts#processedLotProvenance`, `#headAlreadyRemovedFromLot` prevent double head removal
| NAV | `src/farmbench/engine/scoring.ts#scoreFarmRun` / `computeDetailedNav` includes surviving herds, inventory and receivables without double counting
| Invariant | scheduled-item, livestock and ledger invariants
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass (once via item removal and ledger once keys); Repeatable pass.
