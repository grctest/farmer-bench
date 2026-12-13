# Stage 8 - Resale and NAV

Verdict: **Pass** (source-verified). Sale, auction and relist consume the persisted
condition/resale basis, the lien gate refuses pledged kit at settlement, and the
blade is a separate NAV line.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Direct sale from engine state | `src/farmbench/tools/registry/machinery.ts#sell_machine` -> `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` -> `#realisticResaleValueCents` | source-verified |
| Auction 3% commission + 15,000c transport | `#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`, `#auctionSettlement` | source-verified |
| Relist fee 7,500c once | `#AUCTION_RELIST_COST_CENTS`; `relist_machine_auction` | source-verified |
| Hammer from book/condition/hours/age/noise | `#auctionRealisedGrossCents`, `#auctionMeetsReserve` | source-verified |
| Reserve failure leaves cash untouched | settlement `not_sold` path; relist posts the fee | source-verified |
| Lien gate | `sell_machine` and auction settlement/relist call `src/farmbench/engine/lender.ts#lienSaleGuard` | source-verified |
| Leased kit unsellable | `LEASED_MACHINE` in `sell_machine` and `list_machine_auction` | source-verified |
| NAV once | `src/farmbench/engine/scoring.ts#collectRawSums` sums per-record `resaleValueCents`; forced basis applies the machinery haircut | source-verified |

## Trace

`machineryToolEntries` + `auctionToolEntries` (`M/A/E`) -> guards -> quote ->
`auctionSettlement` -> balanced ledger entry -> asset removal -> `computeNav`.

## Gaps

None. Listing does not run the lien guard (settlement/relist do), which is
non-destructive: a pledged machine cannot settle.
