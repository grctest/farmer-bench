# Stage 2 - Acquisition and tenure

**Stage question:** Do buy/sell post cash, NAV and mortgage once, flip tenure, and preserve the pivot identity of this A+ parcel?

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
| Field created | handler fields append | source-verified | confirmed |
| Field carries `parcelFeatures` | **not set** | source-verified | **IR-01 (High)** |
| Auction-won field carries features | `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` - also not set | source-verified | **IR-01** |
| NAV owned vs leased | `src/farmbench/engine/scoring.ts#landMarketValueCents`, `#contractedLeaseRentCents` | source-verified | confirmed |
| Bounded revaluation | `parcel-transfers.ts#revaluedLandQuoteCents` | source-verified | confirmed |
| Sale requires owned | `registry/leases.ts#sell_land` | source-verified | confirmed |

## Trace

`buy_land` → 81,600,000¢ + 1,632,000¢ closing → down payment/mortgage → ledger → owned parcel with market value → new field (no features) → NAV. Field-side water readers then see no pivot.

## Gaps

- IR-01.
