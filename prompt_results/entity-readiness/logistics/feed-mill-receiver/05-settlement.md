# Stage 5 — Settlement

## Scope

Delivery consumes capacity once, posts freight and proceeds once, and NAV counts the lot once.

## Verdict

**Partially functional (source-verified; economic result not re-probed).**

- **Freight once:** `haul_load` computes `freightCents` from `haulsDistanceKm(dest)` and posts
  `Haul freight: <orderId> to <dest>` as a `marketing` debit / `cash` credit in the same call
  (`src/farmbench/tools/registry/logistics.ts:1282-1325`).
- **Handling once:** `applyHaulWorkOrder` posts the handling fee and mints the received lot behind
  `hasHaulReceipt(state, order.id)` (`src/farmbench/engine/crop-haul.ts:474-478,559-600`), so a
  second completion hook in the same tick cannot double-post.
- **Proceeds once:** `settle_elevator` derives `ticketId = elevatorSettlementTicketId(...)`, checks
  existing `state.elevator.settlements` for either the derived or echoed id before any lookup/post
  (`logistics.ts:1510-1553`), reconciles the ticket to posted cash with
  `settlementCashReconciliation` (`line 2137`), and records the ticket with
  `persistElevatorSettlement` (`line 2154`). Partial settlements get a settled-bushel/ticket
  suffix and their own replay guard (`lines 1744-1778`).
- **NAV once:** `sellSpotLot` consumes the settled quantity from inventory
  (`src/farmbench/engine/markets.ts:951+`), and `collectRawSums` sums `lot.valueCents` over the
  remaining inventory (`src/farmbench/engine/scoring.ts:847-856`). The received lot carried the
  source lot's value, so the haul does not change inventory value and settlement removes the lot
  while crediting cash — no double count.
- **Feed-mill-specific gap:** because `feed_mill` is not a market channel, `rankHaulDestinations`
  returns no feed-mill offer, so `destinationRealizedPriceCents` has no selected offer and pays
  the raw market quote with 0 premium and 0 basis (`src/farmbench/engine/elevator.ts:1232-1265`;
  `settle_elevator` passes `ranked.some(...) ? ranked : []` at `logistics.ts:1680-1684`). The
  settlement still names `feed_mill` as the buyer via `lot.buyerId`, and buyer standing/reputation
  still move (`recordBuyerSale` at `line 2092`), but there is no feed-mill grade premium.
- **Durability:** the ledger is persisted in `state.ledger`, the settlement record in
  `state.elevator.settlements`, and neither is reset on the year boundary; `applyDeliveryWindowMisses`
  removes a booking exactly once (`market-system.ts:1049`). Freight is posted when the haul is
  *scheduled*, not when the work order completes; a failed/cancelled haul keeps the freight charge
  (documented behavior; see `NOTICE-HAUL-SOURCE-UNAVAILABLE` in `crop-haul.ts`).

## Evidence matrix

| Item | Evidence |
|---|---|
| Public tool | `settle_elevator` (M/A/E), `haul_load` (M/A/E) |
| Handler | `settle_elevator` invoke (`logistics.ts:1486`); `haul_load` invoke (`logistics.ts:1019`) |
| Mutation | inventory consumed by `sellSpotLot`; `state.elevator.settlements` appended; `state.finance.cashCents` recomputed from ledger |
| Night caller | `applyDeliveryWindowMisses` (`market-system.ts:1049`); `futuresSettlementEntries` (`market-system.ts:1257`) is a separate futures seam near the same ledger, unchanged by this path |
| Observation | settlement result `ticketLines`, `settlementCents`, `dest`, `buyerId`, `realizedPriceCentsPerBu`, `ignoredArgs` |
| Ledger effect | haul: marketing debit / cash credit (freight); haul completion: storage debit / cash credit (handling); settlement: cash debit / crop_sales credit (proceeds) plus dockage adjustments |
| Exact source symbol | `buildSettlementTicket` (`src/farmbench/engine/elevator.ts:884`), `computeNav` (`src/farmbench/engine/scoring.ts:1141`), `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:645`) |
| Evidence class | `source-verified`; economic result not `runtime-probed` |

## End-to-end trace

1. `schedule_delivery dest='feed_mill' bushels=N` creates the day's delivery row, subject to the
   6000 bu/day band and `SLOT_FULL` gate.
2. `haul_load dest='feed_mill'` (or a booking-derived destination) requires a covering same-day
   booking, debits freight, creates a `haul` work order, consumes the booking, and (when a machine
   is bound) activates it.
3. On work-order completion, `applyHaulWorkOrder` moves the bushels into a received lot
   `L-<order>-ELEV` with `storageStructureId: 'elevator'`, `buyerId: 'feed_mill'`, carries quality
   facts, posts the handling fee once, and clears any matching delivery booking
   (`crop-haul.ts:467-700`).
4. `settle_elevator lotId=L-...` resolves `dest = requestedDest || lot.buyerId || 'elevator'`
   (`logistics.ts:1644-1652`), checks replay/standing/lien/graded/quality gates, computes
   `settledLotPriceCents` (raw market quote with the counterparty multiplier;
   `market-sale-paths.ts:645+`), applies drying/grade/DON dockage, posts proceeds via
   `sellSpotLot`, reconciles the ticket against posted cash, and persists the record.
5. NAV/end-of-run reads `collectRawSums` → `computeNav` (`scoring.ts:847,1141`): the settled lot is
   gone from inventory; the cash proceeds remain in `state.finance.cashCents` through the year
   boundary.

## Assessment

- **Settled and durable:** passes for once-only posting and NAV counting.
- **Buyer economics:** fails to price a buyer-specific feed-mill premium/basis (FM-01); source
  arithmetic shows 24 km versus 18 km freight with no offset.
- **Runtime:** not claimed; no fixed-seed dispatcher probe executed.
