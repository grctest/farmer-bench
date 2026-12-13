# Stage 2 - Acquisition and tenure

**Stage question:** Do `buy_land`/`sell_land` post cash, NAV and the mortgage once, flip tenure to owned, and price this 40-ac parcel from state rather than a caller label?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| `buy_land` tool exists in leases domain | `src/farmbench/tools/registry/leases.ts` order 29 (~788) | source-verified | confirmed |
| Starting lease can be bought out once | same handler (`isBuyout = held.tenure === 'leased' && parcel.starting_lease`) | source-verified | confirmed |
| Buyout price comes from the catalog minimum purchase price when this parcel has none | `#startingLeaseBuyoutPricePerAcreCents` (min over all non-null prices; 180,000 from `crp_ready_strip_35`) | source-verified | **HP-01 (Medium)** |
| Quote source disclosed | handler `quoteSource: 'catalog_minimum_published_price'` | source-verified | confirmed |
| Closing cost 2% | `src/farmbench/engine/parcel-transfers.ts#PARCEL_CLOSING_COST_PCT`, `#parcelClosingCostsCents` | source-verified | confirmed |
| Financed purchase enforces the LTV floor | `#parcelMinimumDownPaymentCents`, `#PARCEL_MAX_LTV_PCT` (80) | source-verified | confirmed |
| Mortgage loan recorded | handler (`landMortgageLoanId`, `term_loan` credit) | source-verified | confirmed |
| Tenure flips to owned and lease retires | handler (`tenure: 'owned'`, lease `terminated: true`) | source-verified | confirmed |
| Owned parcel enters NAV at market value; leased adds only contracted rent | `src/farmbench/engine/scoring.ts#landMarketValueCents` (~1526), `#contractedLeaseRentCents` | source-verified | confirmed |
| Market value revalues at a bounded 3%/yr for at most 10 years | `parcel-transfers.ts#LAND_MARK_APPRECIATION_PCT`, `#LAND_MARK_MAX_YEARS`, `#revaluedLandQuoteCents` | source-verified | confirmed |
| `sell_land` requires owned tenure | `registry/leases.ts#sell_land` (`only owned parcels can be sold`) | source-verified | confirmed |
| Caller price/basis ignored | `sell_land` `ignoredArgs` | source-verified | confirmed |

## Trace

`buy_land{parcelId:'home_place_40'}` → held leased → buyout → price 40 × 180,000 = 7,200,000¢ → closing 144,000¢ → total 7,344,000¢ → down payment or mortgage → ledger (land debit, cash/term_loan credits) → parcel tenure owned with `marketValueCents` → lease terminated → NAV swaps contracted rent for market value. `sell_land` later posts the revalued quote net of closing costs and the capital gain against the recorded basis, paying off the mortgage.

## Gaps

- HP-01: the buyout quote is another parcel's price, not this parcel's value; the disclosed `quoteSource` makes it honest but not economic.
