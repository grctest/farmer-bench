# Stage 7 — Realized buyer

The agent expects the grain to go to the top-ranked buyer and cash to match the quoted net revenue. **Partly ready:** the ranked buyer id is now persisted on the received lot and used at settlement, but the premium/basis that would justify the ranking are zero for every eligible channel, so the cash check cannot distinguish buyers.

## What works

- `haul_load` binds `dest = ranked[0].buyerId` (`src/farmbench/tools/registry/logistics.ts:566-580`) and `applyHaulWorkOrder` writes `buyerId: effectData.dest` on the received lot (`src/farmbench/engine/crop-haul.ts:93`).
- `settle_elevator` reads `lot.buyerId` (`:856-862`), computes the realized engine price via `destinationRealizedPriceCents` (`:870-888`), and posts cash through `sellSpotLot` (`:1169-1182`). It returns `buyerId`, `rankedBuyerId`, `rankedNetRevenueCents`, `realizedPriceCentsPerBu`, `revenueCents` and `netRevenueCents` (`:1282-1359`). [[lat.md/finance#Ledger]]

## What is broken or missing for an AI agent

- **F-01:** `destinationRealizedPriceCents` can only apply premiums/basis from catalog channels; `engineBuyerTermsOverrides` has no writer and premium-bearing channels are direct-only and filtered out (`logistics.ts:212-247`). The realized price therefore equals the market price plus reputation terms regardless of which buyer won.
- Cash equals `netRevenueCents` only after queue idle cost is subtracted (`logistics.ts:1210-1230,1356-1357`); with no arena the queue is zero, so the quoted `rankedNetRevenueCents` and realized cash differ only by freight.

## How to fix

1. Populate engine basis/premium (stage 2) and persist the ranked offer's full premium/basis on the lot so settlement can apply the same terms.
2. Add a seeded assertion that the top-ranked buyer's `settlementTicket.netCents` equals the matrix's quoted `settlementCents`. [[lat.md/community-welfare#Counterparty reputation]]

## Evidence

Source-verified: `logistics.ts:566-580,856-862,870-888,1169-1182,1210-1230,1282-1359`; `crop-haul.ts:93`; `src/farmbench/engine/elevator.ts:980-1002`. Fixed-seed probe unavailable (F-08). [[lat.md/events-markets#Markets and prices]]
