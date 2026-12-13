# Stage 8 - Resale and NAV

Verdict: **Pass** (source-verified). Direct sale, auction and relist all consume
the same persisted condition/resale truth, the lien gate refuses pledged kit at
settlement, and the bucket contributes its own NAV line as a separate fleet
record rather than folding into the loader.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Direct sale prices from engine state | `src/farmbench/tools/registry/machinery.ts#sell_machine` -> `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` -> `#realisticResaleValueCents`; caller price keys echoed in `ignoredArgs` | source-verified |
| Auction commission 3% + 15,000c transport | `#AUCTION_COMMISSION_RATE = 0.03`, `#AUCTION_TRANSPORT_CENTS = 15_000`, `#auctionSettlement` | source-verified |
| Relist posts 7,500c once | `#AUCTION_RELIST_COST_CENTS = 7_500`; `relist_machine_auction` in `src/farmbench/tools/registry/machinery-auction.ts` | source-verified |
| Auction hammer from book x condition x hours x age x noise | `#auctionRealisedGrossCents`, `#AUCTION_MARKET_NOISE_PCT`, `#AUCTION_AGE_DEPRECIATION_PER_YEAR`, `#AUCTION_MIN_AGE_FACTOR` | source-verified |
| Reserve failure touches no cash | `#auctionMeetsReserve`; settlement leaves cash untouched on `not_sold`; the relist fee is posted only by relist | source-verified |
| Lien gate | `sell_machine` calls `src/farmbench/engine/lender.ts#lienSaleGuard` -> `SALE_REQUIRES_LIEN_RELEASE`; auction settlement and relist call the same guard | source-verified |
| Leased kit cannot be sold/auctioned | `sell_machine` -> `LEASED_MACHINE`; `list_machine_auction` -> `LEASED_MACHINE` | source-verified |
| NAV counts the record once | `src/farmbench/engine/scoring.ts#collectRawSums` sums `machine.resaleValueCents` per fleet record; `#assembleNav` applies the machinery haircut; `#FORCED_LIQUIDATION_HAIRCUTS.machinery` is the forced basis | source-verified |
| Sale removes the asset and closes listings | `src/farmbench/engine/equipment-acquisition.ts#sellMachine` filters the record; `closeMachineAuctionListings` closes open listings | source-verified |

## Trace

`sell_machine` / `list_machine_auction` / `settle_machine_auction` /
`relist_machine_auction` (`machineryToolEntries` + `auctionToolEntries`,
domain `machinery`, phase `M/A/E`) -> ownership/lien/in-use checks ->
`machineSaleQuoteCents` or `auctionRealisedGrossCents` -> `auctionSettlement`
(commission + transport) -> balanced `cash` / `equipment` / gain-loss ledger
entry -> `sellMachine` removes the record -> `computeNav` no longer sums it.

Listing alone does not run the lien guard (only settlement and relist do), but a
pledged machine cannot settle, so no pledged value moves; the listing is a
non-destructive pending record.

## Gaps

None. NAV-versus-quote basis differences are already documented in
`lat.md/scoring.md#Single-authority valuation adjustments` and are not
re-reported as a new finding.
