# Stage 8 - Resale and NAV

Verdict: **Pass** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Direct sale from engine state | `src/farmbench/tools/registry/machinery.ts#sell_machine` -> `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` -> `#realisticResaleValueCents`; caller price keys echoed | source-verified |
| Auction 3% + 15,000c | `#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`, `#auctionSettlement` | source-verified |
| Relist 7,500c once | `#AUCTION_RELIST_COST_CENTS`; `relist_machine_auction` | source-verified |
| Hammer from book/condition/hours/age/noise | `#auctionRealisedGrossCents`, `#auctionMeetsReserve` | source-verified |
| Failed reserve leaves cash untouched | settlement `not_sold` path | source-verified |
| Lien gate | `sell_machine` + auction settlement/relist -> `src/farmbench/engine/lender.ts#lienSaleGuard` | source-verified |
| Leased unsellable | `LEASED_MACHINE` | source-verified |
| NAV counts once | `src/farmbench/engine/scoring.ts#collectRawSums` + `#assembleNav` | source-verified |

## Trace

`sell_machine` / auction tools (`M/A/E`) -> guards -> quote -> `auctionSettlement`
-> balanced ledger -> asset removed -> `computeNav`.

## Gaps

None. Listing alone skips the lien guard; settlement refuses pledged kit, so no
pledged value moves.
