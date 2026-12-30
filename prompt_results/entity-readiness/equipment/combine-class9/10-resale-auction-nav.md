# 10 — Resale, auction and NAV value

## Scope

`sell_machine`, `list_machine_auction`, `settle_machine_auction`,
`relist_machine_auction`, resale/auction valuation, commission/transport,
noise, relist fee, lien release and single posting of cash/NAV.

## Evidence matrix

| Gate | Detail | Source | Evidence |
|---|---|---|---|
| Direct sale | `sell_machine` uses `machineSaleQuoteCents` → `realisticResaleValueCents`; `auctionSettlement` nets 3% + 15,000¢; books `equipment` credit capped by the live balance and `cash` debit; caller price keys are echoed in `ignoredArgs` | `tools/registry/machinery.ts#sell_machine`, `engine/machinery.ts#auctionSettlement` | source-verified |
| Auction list | `list_machine_auction` refuses leased, in-use, herd-bound, liened and over-limit; creates `MA-…` listing | `tools/registry/machinery-auction.ts#auctionToolEntries` | source-verified |
| Auction settle | `machineryAuctionQuoteFor` = `auctionRealisedGrossCents` capped at `navMarkCents × 1.10`; compares reserve against gross; on sale nets commission + transport and removes the machine; on failure posts the flat 7,500¢ failed-sale fee once and marks `not_sold` | same | source-verified |
| Noise | `AUCTION_MARKET_NOISE_PCT = 0.10`; draw `(u − 0.5) × 2 × 0.1` from the `machinery.auction` stream | `engine/machinery.ts#auctionRealisedGrossCents` | source-verified |
| Depreciation | live `appraisalResaleCents`: age 5%/yr floor 0.6, `engineHours/5000` wear floor 0.4, 25% haircut; the exported `AUCTION_AGE_DEPRECIATION_PER_YEAR (0.04)` and `AUCTION_MIN_AGE_FACTOR (0.4)` have no live caller | `engine/transaction-friction.ts#appraisalResaleCents`, `engine/machinery.ts` | source-verified (C9-10) |
| Relist | `relist_machine_auction` only from `not_sold`; reports `relistFeeCents: 0`; optional new reserve; checks lien and use | `tools/registry/machinery-auction.ts` | source-verified |
| Lien | `lienSaleGuard` checked on direct sale, list, settle and relist; refusal `SALE_REQUIRES_LIEN_RELEASE` with `release_lien` | `engine/lender.ts#lienSaleGuard` | source-verified |
| No buyer price | `settle_machine_auction` ignores price-like args; quote is engine-derived | `tools/registry/machinery-auction.ts` | source-verified |
| NAV | holding `machinery` = Σ `resaleValueCents`; forced haircut `0.75`; leased machines `resaleValueCents = 0` | `engine/scoring.ts#collectRawSums`, `#FORCED_LIQUIDATION_HAIRCUTS` | source-verified |
| Used basis | used purchase mints `resaleValueCents = 5,220,000` vs 12,600,000 price | `tools/registry/machinery.ts#buy_machine` | source-verified (C9-01) |
| New basis | new purchase mints `resaleValueCents = costCents`; first `withRecomputedResale` applies the 25% haircut | `engine/machinery.ts#withRecomputedResale` | source-verified (C9-09) |

## Findings

- **C9-01 (Medium):** used NAV basis gap.
- **C9-09 (Medium):** new-machine NAV cliff at first wear.
- **C9-10 (Low):** 4%/0.4 auction constants are dead; live terms are 5%/0.6.
- Note: the prompt says “charge 7,500¢ to relist”; the engine charges the
  7,500¢ failed-sale fee at settlement and relisting is free thereafter.

## Status

- Direct sale, auction list/settle/relist, commission/transport, noise, lien
  and single NAV posting: **source-verified**.
- Valuation basis caveats: C9-01, C9-09, C9-10.
- Runtime: not probed.
