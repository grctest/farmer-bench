# Stage 10 — Sale economics by florist grade and bunch price

**Stage question:** Is the reference price per bunch, does the persisted grade price every outlet, and can no caller override grade or price?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial (demand cap) | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Bunch price 900¢ | `sunflower_flowers.json#base_price`; `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES.sunflower_flowers` | source-verified | confirmed |
| Quote unit is bunch | `markets.ts#MARKET_PRICE_UNITS` | source-verified | confirmed |
| Engine quote authority | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified | confirmed |
| Grade discounts | `#GRADE_DISCOUNTS` | source-verified | confirmed |
| Florist settlement prices persisted grade | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` | source-verified | confirmed |
| Demand cap | `#FLORIST_DEMAND_MIN_BUNCHES` constants (see `#FLORIST_DEMAND_MIN_BUNCHES`) | source-verified | **OS-01 (High)** |
| Surplus culled / cull outlet | `settleFloristDemand`; `sell_direct` enabling tool | source-verified | confirmed |
| Paid disposal | `#disposeFlowerLot` | source-verified | confirmed |
| Caller cannot pass grade/price | grade from `effectiveSaleGrade(lot)`; price from market | source-verified | confirmed |
| No 25¢/lb oilseed price on a bunch lot | `bushelOnlyLotBlock` + bunch unit | source-verified | confirmed |

## Trace

Cut → bunch lot with grade → florist settlement capped by demand → leftover culled → cull sale or disposal → ledger.
