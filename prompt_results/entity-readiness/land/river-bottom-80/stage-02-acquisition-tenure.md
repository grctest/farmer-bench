# Stage 2 - Acquisition and tenure

**Stage question:** Do buy/sell post cash, NAV and the mortgage once, flip tenure, and preserve the parcel identity of this A-class flood-prone ground?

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
| `buy_land` purchase at catalog price | `src/farmbench/tools/registry/leases.ts#buy_land` (~830-900) | source-verified | confirmed |
| Closing costs 2% | `src/farmbench/engine/parcel-transfers.ts#PARCEL_CLOSING_COST_PCT`, `#parcelClosingCostsCents` | source-verified | confirmed |
| LTV floor 80% | `#parcelMinimumDownPaymentCents`, `#PARCEL_MAX_LTV_PCT` | source-verified | confirmed |
| Mortgage loan and ledger posted once | `buy_land` handler (`term_loan`, `landMortgageLoanId`) | source-verified | confirmed |
| Tenure owned and market value recorded | handler (`tenure:'owned'`, `marketValueCents: revaluedLandQuoteCents(...)`) | source-verified | confirmed |
| New field created | handler (`fields: [...state.fields, { id, parcelId, acres, soilClass, soil, ... }]`) | source-verified | confirmed |
| New field carries `parcelFeatures` | **not set** in `buy_land` field literal | source-verified | **RB-01 (Medium)** |
| Auction-won field carries `parcelFeatures` | `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` - also not set | source-verified | **RB-01** |
| Owned parcel enters NAV at market value | `src/farmbench/engine/scoring.ts#landMarketValueCents` (~1526) | source-verified | confirmed |
| Leased parcel contributes contracted rent only | `#contractedLeaseRentCents` | source-verified | confirmed |
| Bounded revaluation 3%/yr for 10 years | `parcel-transfers.ts#LAND_MARK_APPRECIATION_PCT`, `#LAND_MARK_MAX_YEARS`, `#revaluedLandQuoteCents` | source-verified | confirmed |
| Sale requires owned tenure | `registry/leases.ts#sell_land` | source-verified | confirmed |

## Trace

`buy_land{parcelId:'river_bottom_80'}` → 41,600,000¢ + 832,000¢ closing → down payment/mortgage → ledger → parcel owned with market value → new field without features → NAV gains market value. A rent-auction win instead adds lease + parcel + field (also without field features).

## Gaps

- RB-01: the acquired field loses `flood_risk`, so setback and alert consumers see generic distances.
