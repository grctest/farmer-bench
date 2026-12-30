# Stage 10 — Sale economics by quality grade

## What the source does

- **Channels**: `catalog/data/markets/markets.json` lists `spot_elevator`,
  `coop_contract`, `direct_csa` and `food_hub` all accepting `winter_wheat`
  (with their own premiums/capacity/slots).
- **Single price authority**: every outlet (`sell_spot`, `sell_product` redirect,
  `direct_csa`, `food_hub`, `coop_contract`, elevator tickets, lease/contract
  valuation, basis/forward) calls `market-sale-paths.ts#settledLotPriceCents`.
  Caller-supplied prices are ignored (`IGNORED_SALE_PRICE_ARGS`); the engine
  quote and persisted lot truth are authoritative.
- **Grade sensitivity**: `settledLotPriceCents` resolves
  `effectiveGradeForLot`/grade discounts (`GRADE_DISCOUNTS`), DON at/above the
  malting reject → `sample`, bruise caps, moisture above the 16% severe gate →
  `sample`, and a `sample` lot forces the engine quote (zero premium/floor).
  `elevator.ts#buildSettlementTicket` builds the itemized waterfall and
  reconciles to the posted cash.
- **Buyer standing / reputation**: `buyer-standing.ts` and
  `reputationPriceMultiplier` move price within published bands; freight and
  haul gates are in `crop-haul.ts`/`elevator.ts`.
- **Contract fallback**: `CONTRACT_DISCOUNTED_CROPS` includes `winter_wheat`;
  `contractSettlementMode`/`contractSaleMode` return `spot_fallback` without a
  signed buyer and `contractSaleFactor` applies `CONTRACT_FALLBACK_FACTOR = 0.8`
  (not a hard gate; no `no_contract` refusal for wheat).
- **`sell_spot` haul**: `scheduleHaul: true` books a haul booking rather than
  silently selling an undelivered lot; `sell_product` redirects harvested crop
  lots to the crop-sale path with a `VALIDATION_ERROR`/redirect payload.
- **Straw sale**: `straw-bedding` lots are sold at the catalog price
  (12¢/kg) via `sell_product`; `STRAW_INCOME_POST_KEY` and `incomePostedStamp`
  prevent double posting, so the straw lot and grain lot cannot both be paid for
  the same value.

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Channels include `winter_wheat` | `catalog/data/markets/markets.json` | source-verified |
| Every outlet uses the engine price | `market-sale-paths.ts#settledLotPriceCents`; callers in `markets-tool-sell-spot.ts`, `market-channels.ts`, `markets.ts`, `logistics.ts`, `markets-specialty.ts`, `lease-engine.ts`, `flower-enterprise.ts` | source-verified |
| Grades/DON/moisture affect payable | `settledLotPriceCents`, `elevator.ts#buildSettlementTicket`, `GRADE_DISCOUNTS`, `effectiveGradeForLot` | source-verified |
| Buyer standing moves price | `buyer-standing.ts`, `reputationPriceMultiplier` | source-verified |
| Contract fallback 0.8 for wheat | `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS`, `#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR` | source-verified |
| `sell_spot` scheduleHaul and `sell_product` redirect | `markets-tool-sell-spot.ts`, `markets.ts` | source-verified |
| Straw settled from persisted lot, no double post | `market-sale-paths.ts#STRAW_INCOME_POST_KEY`, `products/bedding.json` | source-verified |

## Findings

- **WW-02 (High)**: the seed price (1¢/seed) makes the whole enterprise
  uneconomic; this is the economics blocker for the crop, not a sale-path bug.
- No caller-price mint found; `settledLotPriceCents` is the single settlement
  authority.

## Regression scenarios

- Positive: a sprout-damaged or DON-flagged lot grades `sample` and earns less
  cash than a clean US No. 1 lot; a signed contract earns the contracted band
  and an unsigned wheat lot settles at 0.8× spot.
- Negative: a caller-supplied `priceCentsPerBu` above the engine quote is
  ignored; a straw lot already stamped `incomePostedStamp` cannot post twice.

