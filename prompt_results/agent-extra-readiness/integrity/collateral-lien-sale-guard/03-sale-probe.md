# Stage 3 — Sale probe

Question: attempt to sell the pledged asset through a market tool; is the sale blocked?

## What works

- Grain/direct/spot, specialty, forage/perennial, manure, machinery purchase/sale, auction, structure sale, lease/parcel sale, energy export and logistics outlets call `lienSaleGuard` or `lienSaleStatusForLot` with the actual lot/asset id (source-verified across `markets.ts`, `markets-tool-sell-spot.ts`, `markets-specialty.ts`, `perennial-blocks.ts`, `manure.ts`, `machinery.ts`, `machinery-auction.ts`, `structures.ts`, `leases.ts`, `diversification.ts`, `logistics.ts`, `market-channels.ts`, `market-system.ts`, `marketing-contracts.ts`).
- A refusal returns `SALE_REQUIRES_LIEN_RELEASE` with the enabling tool (`pay_off_lien` then `release_lien`) and, on some paths, writes `COVENANT_COLLATERAL_SALE_MARKER`.

## What is broken or missing

- `sell_product` (`src/farmbench/tools/registry/markets.ts` line ~991) calls `lienSaleGuard(applications, product)` with the product string, not `lot.id`. A pledge marker is keyed by lot/asset id, so the check can never match a pledged product lot. The earlier lot resolution and other gates (`lotConsumptionBlock`) use the lot, so this one line is the hole (F1).

## Evidence

- Source-verified: `markets.ts` lines 902, 985–995; contrast lines 754–760 (lot.id).
