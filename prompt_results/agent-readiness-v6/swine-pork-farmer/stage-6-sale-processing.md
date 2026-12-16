# Stage 6 - Sale and processing

Verdict: **Fully functional**.

Goal: live cull/auction, `send_to_processing`, raw pork product collect, `sell_product product=pork`, and optional curing through processing lines - identical gates, integer quantities, processor capacity, receivables.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Live sale/auction | `manageLivestockDepth` (`src/farmbench/tools/livestock/registry-livestock-depth.ts`) with engine-owned reserve/shrink; `manage_livestock action=sell` quote via `cullQuoteForHerd` | source-verified |
| Carcass delivery | `send_to_processing` (`src/farmbench/tools/registry/markets.ts`) prices weight-graded meat species per head, applies processor acceptance (`processorDeliveryAcceptance`), slot ledger before head removal | source-verified |
| Product collect | `manage_livestock action=collect product=pork unit=kg` mints gate-valid raw lots (`registry-livestock.ts`) | source-verified |
| Product sale | `sellLivestockProduct` (`registry-livestock-sales.ts:461`), species via `speciesForLivestockProduct` (`:128`); caller price keys ignored | source-verified |
| Unified gate | `livestockSaleGate` (`livestock-sale-gate.ts:471`), `checkLivestockSaleAllowed` (`livestock-health.ts`), movement certificate `issueMovementCertificate` | source-verified |
| Processor capacity | `processorDeliverySlots` + `processorSlotLedgerKey`/`withProcessorSlotBooking` | source-verified |
| Curing | `PROCESSING_LINES.curing` (`value-added-processing.ts:129`) accepts `pork` (`:141`); `processValueAddedBatch`, `consumeInventoryQuantity`, Night `advanceProcessingNight` with cure deadline notice (`:1279-1285`); finished lot sold by `sell_product` at register price | source-verified |
| Receivables | scheduled pickups and forward/deferred contracts settle at Night (`settleDueProcessing`) | source-verified |

## Gate results

- Exposed: pass - each outlet one entry.
- Reachable: pass - lot/head plus market window.
- Executed: pass - all gates run before cash/inventory removal.
- Effective: pass - one price authority, one head/value write-down with conservation.
- Observable: pass - specific codes plus enabling tool.
- Settled/durable: pass - once-keyed settlement.
- Repeatable: pass - second batch/cycle.

No findings at this stage.
