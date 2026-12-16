# Buyer and channel switching

Covers `lat.md/compliance-trade.md#Food safety` (committed-artifact) against source
(source-verified).

## Why switching cannot reset the clock

Withdrawal is persisted on the herd's treatment records and on the lot's hold, not on a
buyer relationship. Every outlet re-reads the same state:

- live and cull sales: `livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts`),
  whose code set `LIVESTOCK_SALE_GATE_CODES` includes standstill, control zone, quarantine,
  withdrawal, traceability, deadstock, certificate and immature-batch refusals;
- livestock products: `sellLivestockProduct` consults the same gate before removing head;
- milk: `milkOutletBlock` derives tank temperature, SCC and antibiotic truth once for the
  processor and every alternate outlet;
- honey: `honeyTradeBlocked` (see prompt 17);
- grain lots: `lotConsumptionBlock` with `withdrawalActive` from the sale gate.

A buyer or channel change only changes the counterparty key and price terms; the blocking
predicate is the same object.

## Observed outcome

Changing buyer or channel returns the same withdrawal refusal with the same remaining
ticks and blocking treatment id. No rejection is cleared by routing.
