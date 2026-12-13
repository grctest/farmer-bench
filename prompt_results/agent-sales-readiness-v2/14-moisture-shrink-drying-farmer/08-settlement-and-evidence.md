# Stage 8 - Settlement and evidence: does the value land in cash, receivables, NAV or buyer standing?

## What the loop needs

A full-season run should show moisture-driven value actually landing in the books, with persisted evidence an auditor can replay - not a notice.

## Source trace

- **Cash:** `src/farmbench/engine/markets.ts#sellSpotLot` posts `cash` (or `receivables` for deferred-pay forward contracts, `marketing-contracts.ts:1272`) and reduces inventory. `src/farmbench/tools/registry/logistics.ts` `settle_elevator` additionally posts queue idle and grade dockage to `marketing`, and reconciles before persisting.
- **Persisted evidence:** `src/farmbench/engine/elevator.ts#persistElevatorSettlement` writes `ElevatorSettlementRecord {ticketId, lotId, yearIndex, day, netCents, workOrderId}` into `state.elevator.settlements`; the id is state-derived (`elevatorSettlementTicketId`) and replay-safe.
- **NAV:** inventory drops by the delivered quantity while cash rises by the net; `src/farmbench/engine/scoring.ts#computeNav` reads the same books, so the shrink/fee loss is a real NAV reduction.
- **Buyer standing:** `recordBuyerSale` is called on the spot and elevator paths (`markets-tool-sell-spot.ts:780`, `logistics.ts:1945`), and delivery-window misses move standing (`deliveryWindowStandingDelta`).
- **Night path:** `src/farmbench/engine/market-system.ts` settles limit orders with the same shrink/drying terms, so value flow is not limited to manual sales.

## What works

- All four value sinks exist and are wired: cash, receivables, NAV and buyer standing.
- The elevator receipt is persisted with a deterministic id, giving replayable evidence for the season.
- Drying at home also posts real cash (fee + fuel) and regrades the lot, so the alternative path is evidenced too.

## What is broken or missing

- Evidence is incomplete for the non-elevator outlets: `sell_spot`, co-op and neighbour sales report aggregate `revenueCents`/`scaleShrinkQuantity` but persist no ticket record (`state.elevator.settlements` is elevator-only), so an auditor cannot replay a spot sale's shrink/fee lines from state.
- The `--seed 1` season-level outcome (does the wet-grain farm turn a profit and how much value goes to shrink/fees) **was not re-probed** under the rerun rules; this document only verifies the settlement wiring.

## Fix

Persist a common `GrainSaleReceipt` for every outlet (ticket id, delivered bu, paid bu, shrink bu, drying cents, price, net) on the extended-systems seam, and expose it from `get_observation`/`get_financial_report` so the season can be reconciled lot by lot.
