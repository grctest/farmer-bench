# Stage 2 - Acquisition and tenure

**Stage question:** Do buy/sell post cash, NAV and mortgage once, flip tenure, and settle this 35-ac program-eligible strip from state?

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
| Purchase at catalog price | `src/farmbench/tools/registry/leases.ts#buy_land` | source-verified | confirmed |
| Closing 2% | `src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents` | source-verified | confirmed |
| LTV floor 80% | `#parcelMinimumDownPaymentCents`, `#PARCEL_MAX_LTV_PCT` | source-verified | confirmed |
| Mortgage + ledger | `buy_land` handler | source-verified | confirmed |
| Tenure owned + market value | handler | source-verified | confirmed |
| Field created without `parcelFeatures` | handler field literal | source-verified | **CR-04 (Low)** |
| Auction sale path also creates a featureless field | `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` | source-verified | **CR-04** |
| NAV owned vs leased | `src/farmbench/engine/scoring.ts#landMarketValueCents`, `#contractedLeaseRentCents` | source-verified | confirmed |
| Bounded revaluation | `parcel-transfers.ts#revaluedLandQuoteCents` | source-verified | confirmed |
| Sale requires owned | `registry/leases.ts#sell_land` | source-verified | confirmed |

## Trace

`buy_land` or sale-auction win → 6,300,000¢ + 126,000¢ closing → mortgage/ledger → owned parcel with market value → field (no features) → NAV. CRP eligibility still resolves because programs read the catalog parcel.
