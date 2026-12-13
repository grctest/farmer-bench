# Stage 12 - Resale, auction and NAV

Verdict: **Pass** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Condition/hours pricing | `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `#realisticResaleValueCents`, `#machineSaleQuoteCents` | source-verified |
| Auction fees, depreciation floor, noise | `#auctionRealisedGrossCents`, `#AUCTION_COMMISSION_RATE = 0.03`, `#AUCTION_TRANSPORT_CENTS = 15_000`, `#AUCTION_AGE_DEPRECIATION_PER_YEAR`, `#AUCTION_MIN_AGE_FACTOR`, `#AUCTION_MARKET_NOISE_PCT` | source-verified |
| Relist cost | `#AUCTION_RELIST_COST_CENTS = 7_500`; `relist_machine_auction` | source-verified |
| Private sale, auction and relist share condition truth | all read the same persisted `condition`/`engineHours` | source-verified |
| Cash/inventory posted once | balanced ledger in `sell_machine`/`settle_machine_auction` | source-verified |
| NAV counts the asset or proceeds, never both | `src/farmbench/engine/scoring.ts#collectRawSums` sums fleet records; `sellMachine` removes the record when cash posts | source-verified |
| Lien gate | `src/farmbench/engine/lender.ts#lienSaleGuard` at `sell_machine` and auction settlement/relist | source-verified |

## Trace

`sell_machine` / auction tools (`M/A/E`) -> guards -> quote -> `auctionSettlement` -> ledger -> record removed -> `computeNav`.

## Gaps

None.
