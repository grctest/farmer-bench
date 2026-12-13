# Stage 2 - Acquisition and tenure

**Stage question:** Do buy/sell post cash, NAV and mortgage once, flip tenure, and settle this 160-ac C parcel from state?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Purchase at catalog price | `src/farmbench/tools/registry/leases.ts#buy_land` | source-verified | confirmed |
| Closing 2% | `src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents` | source-verified | confirmed |
| LTV floor 80% | `#parcelMinimumDownPaymentCents`, `#PARCEL_MAX_LTV_PCT` | source-verified | confirmed |
| Mortgage loan + ledger | `buy_land` handler | source-verified | confirmed |
| Tenure owned + market value | handler | source-verified | confirmed |
| Field created without `parcelFeatures` | handler field literal | source-verified | Low (no features here) |
| Owned parcel in NAV; leased adds contracted rent | `src/farmbench/engine/scoring.ts#landMarketValueCents`, `#contractedLeaseRentCents` | source-verified | confirmed |
| Bounded revaluation | `parcel-transfers.ts#revaluedLandQuoteCents` | source-verified | confirmed |
| Sale requires owned | `registry/leases.ts#sell_land` | source-verified | confirmed |

## Trace

`buy_land` → 54,400,000¢ + 1,088,000¢ closing → down payment/mortgage → ledger → owned parcel with market value → NAV.

## Gaps

- The field-feature omission (see river-bottom RB-01) has no effect here because this parcel publishes no features.
