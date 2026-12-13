# Stage 10 — Sale economics by florist grade and bunch price

**Stage question:** Is the price per bunch, does the persisted grade price every outlet, and can no buyer override grade or price?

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
| Base price is 650¢ per bunch | `cut_flowers.json#base_price` (`unit: "bunch"`) | source-verified | confirmed |
| Engine quote authority | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified | confirmed |
| Grade discounts | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` (florist grades) | source-verified | confirmed |
| Settlement ticket | `src/farmbench/engine/elevator.ts#buildSettlementTicket` | source-verified | confirmed |
| Florist demand settlement prices persisted grade | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (~500-600) | source-verified | confirmed |
| Demand cap 120–480 bunches per crop-year | `#FLORIST_DEMAND_MIN_BUNCHES`, `#FLORIST_DEMAND_MAX_BUNCHES`, `#floristDemandCapBunches` | source-verified | **CF-01 (High, economic)** |
| Surplus goes to cull at a discount | `settleFloristDemand` (leftover culled, `grade: 'cull'`) | source-verified | confirmed |
| Cull outlet via `sell_direct` | `enablingTool: 'sell_direct'` in the QUALITY_REFUSED refusal | source-verified | confirmed |
| Paid disposal for refused lots | `src/farmbench/engine/flower-enterprise.ts#disposeFlowerLot`, `#FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH` | source-verified | confirmed |
| Caller cannot pass price or grade | `settledLotPriceCents` input grade is `effectiveSaleGrade(lot)`, price from market state | source-verified | confirmed |
| Failed cooler forces cull sale grade | `#flowerLotHoldingFailed` | source-verified | confirmed |
| Spot outlet refuses ornamental lots | `src/farmbench/engine/markets.ts#spotQuoteForLot` (`bushelOnlyLotBlock`) | source-verified | confirmed |

## Trace

Cut → bunch lot with persisted grade → `settleFloristDemand` takes up to the demand cap at the grade-adjusted engine quote → leftover culled → cull lot sold via `sell_direct` or disposed at a per-bunch cost → ledger posts revenue/cull loss. Caller arguments cannot set the price.

## Gaps

- CF-01: demand cap far below production capacity makes the premium channel scarce by design. Whether that is intended scarcity or a calibration defect is an economic judgment; arithmetic says one acre at the 12,000 bunch ceiling is 25–100× the annual florist cap while the cooler holds 2,400 bunches.
- No runtime probe.
