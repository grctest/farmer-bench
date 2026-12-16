# Stage 7 — Realized buyer

Question: does the grain go to the top-ranked buyer and the cash match the quoted net revenue?

## What works

- **source-verified** `haul_load` selects `ranked[0].buyerId` (unless overridden or booked) and echoes `rankedBuyerId` and `rankingBypassed` (`logistics.ts:1050-1070`).
- **source-verified** Settlement prices from `destinationRealizedPriceCents(quoteCents, ranked, chosenBuyerId, quantityBu)` (`logistics.ts:1560-1600`), which uses the chosen buyer's premium and basis from the same ranked offer list, and the ticket prints the lines.
- **source-verified** `settle_elevator` reconciles the ticket net to posted cash and fails closed on a variance (`logistics.ts:1996-2020`).

## What is broken

- **source-verified** The ranked `netRevenueCents` includes drying, transport and queue cost, but the settlement ticket is built with `dryingFeeCents` from the chosen offer and `queueCostCents`, and freight is a separate line; the two totals are not asserted equal anywhere, so "cash matches quoted net revenue" is true by construction of shared inputs, not by an explicit reconciliation.
- **source-verified** If the destination is overridden to an unranked buyer, `destinationRealizedPriceCents` gets an empty offer list (`ranked.some(...) ? ranked : []`), so basis/premium fall to zero while the buyer is still used.

Fix: assert `ticket.netCents` equals the chosen offer's `netRevenueCents` (up to shrink/grade), and refuse an unranked destination override.
