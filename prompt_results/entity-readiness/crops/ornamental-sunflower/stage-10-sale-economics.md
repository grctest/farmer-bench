# Stage 10 — Sale economics by florist grade and bunch price

Evidence class: **source-verified** (no runtime probe). Gates E/R/X/F/O/S/P (P partial).

## Gate summary

| Gate | Result | Note |
|---|---|---|
| Exposed | pass | `sell_direct` (florist_direct/flower_cull), `settle_florist_demand`, price/grade readouts |
| Reachable | pass | buyer standing, lien release, cooler, capacity and grade gates explicit |
| Executed | pass | every outlet resolves price from persisted lot/state, never caller labels |
| Effective | pass | grade a > b > c > cull strictly; stale/warm lots earn less |
| Observable/recoverable | pass | `get_flower_enterprise_budget`, grade ladder, refusal codes |
| Settled/durable | pass | cash/crop-sales posting, demand settlement key once-only |
| Repeatable/economical | partial (static) | dedicated demand cap too small; no replay (OS-04) |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Grade discounts applied to every outlet | `grade-discounts.ts#GRADE_DISCOUNTS` (florist_a 0, b .08, c .22, cull .65); `market-sale-paths.ts#qualityAdjustedPriceCents`, `#settledLotPriceCents` | source-verified |
| Bunch price, not 25¢/lb or per-bu | `markets.ts#MARKET_PRICE_UNITS.sunflower_flowers = 'bunch'`, `#DEFAULT_PRICE_PROFILES` 900¢/bunch; lot unit checked in `#marketPriceForLot` | source-verified |
| No caller price/grade | `sell_spot` returns `CALLER_PRICING_IGNORED`; `market-channels.ts#sell_direct` echoes price/grade keys as `ignoredArgs`; `directSaleEffectiveGrade` uses `persistedFlowerSaleGrade` | source-verified |
| Bushel outlets refuse bunches | `market-sale-paths.ts#bushelOnlyCropBlock`/`#bushelOnlyLotBlock`; `sell_spot` early refusal | source-verified |
| Every florist outlet settles bunch truth | `settleFloristDemand` (`flower-enterprise.ts`) uses `settledLotPriceCents` with persisted grade; `sell_direct` uses the same grade authority; `sell_product` respects flower grades (`registry/markets.ts:196–200`) | source-verified |
| Freight/cooler/packaging/liens | `flower-enterprise.ts#flowerEnterpriseBudget` cost stack (labour/cooler/packing/cullLoss) with ledger provenance; `market-channels.ts` lien/cooling gates | source-verified |
| Pollination-failed lot graded down | grade comes from `evaluateFlowerQuality` (stand quality) and pollination affects bunch count; a low-quality stand grades down (OS-02 limits the grade response) | source-verified |
| Demand cap | `flower-enterprise.ts#FLORIST_DEMAND_MIN_BUNCHES=120`, `#MAX_BUNCHES=480`; `sell_direct` `florist_direct` capacity 2,400 bunch/day (`markets.json`) | source-verified |

## Complete trace

- **Public tool/action + schema:** `sell_direct` (`channel`, `crop`, `quantity`, `lotId`, `price`/`grade` ignored); `settle_florist_demand` (`cropId`, `quantity`, capacity/price args ignored); `sell_spot` (rejects flowers); `sell_product` (processed flower goods).
- **Registration & availability:** each registered once; `sell_direct` M/A/E; demand tool M/A/E; buyer standing and lien gates before cash.
- **Handler:** `settleFloristDemand` resolves saleable lots, applies `settledLotPriceCents` per take, posts `cash`/`crop_sales`, and rolls unsold remainder to cull; `sell_direct` mirrors grade/capacity/cooling gates.
- **Engine mutation:** inventory quantities/grades, `extendedSystems.flowerDemand.settlements` keyed `yearIndex:cropId:day`, ledger posting, cash.
- **Scheduler/Night caller:** `advanceFlowerEnterpriseNight` posts one `FLOWER_SETTLEMENT` notice per day-keyed settlement.
- **Persisted state & invariants:** receipts keyed once; `assertStateInvariants` lot-id uniqueness and cash/ledger consistency.
- **Observation/alert:** `get_flower_enterprise_budget` (revenue/cost/margin, grade ladder, headroom, enabling tools), `get_inventory`, `get_finance`.
- **Ledger/NAV settlement:** double-entry cash/crop-sales; NAV via cash + inventory; receivables through the standard ledger.
- **Exact source symbols:** `market-sale-paths.ts#settledLotPriceCents`, `#qualityAdjustedPriceCents`, `#bushelOnlyLotBlock`; `flower-enterprise.ts#settleFloristDemand`/`#flowerDemandHeadroom`; `market-channels.ts#sell_direct`.

## Findings

- OS-04 (Medium, economic): the dedicated florist-demand cap (120–480) is far below per-acre production; `sell_direct` provides an adequate alternate outlet, so this is friction rather than a hard blocker.

**Stage verdict: partially functional** (bunch/grade settlement and outlet parity are source-verified; demand scale and un-replayed economics remain).
