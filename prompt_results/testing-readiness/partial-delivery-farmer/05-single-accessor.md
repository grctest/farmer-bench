# Single accessor

## Scope

All standing reads must go through the one `getBuyerStanding` accessor with neutral compliance weight.

## Design intent

- [doc] `lat.md/community-welfare.md#Counterparty reputation`: "Regulator standing ... folds the compliance score into every priced buyer's multipliers" and reputation is a bounded, banded buyer relationship.
- [source-verified] `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` (line 144) is the single snapshot: `score`, `band`, `priceMultiplier`, `termsMultiplier`, `blacklisted`, `blacklistCause`, `reputationScore` and `deliveryStanding`. It blends reputation with delivery standing (average), applies `regulatorComplianceFactor(state)` (line 114) and folds both into `priceMultiplier` / `termsMultiplier`.
- [source-verified] `src/farmbench/engine/buyer-standing.ts#regulatorComplianceFactor` uses `reputationPriceMultiplier(getReputationScore(state, COUNTERPARTY.regulator))` weighted `REGULATOR_COMPLIANCE_WEIGHT = 0.25`; a neutral regulator score (50) yields exactly `1`.
- [source-verified] `src/farmbench/engine/buyer-standing.ts#standingKeyForBuyer` (line 50) is the single key resolver for elevator aliases, `spot_elevator` and processor keys, and `buyerStandingBlock` (line 208) delegates to `getBuyerStanding`.

## Runtime observations (seed 1)

- [runtime-probed] Neutral opening state: `getBuyerStanding(state, 'elevator')` → `{ score: 50, reputationScore: 50, band: 'neutral', priceMultiplier: 1, termsMultiplier: 1, blacklisted: false, blacklistCause: null }`. `reputationPriceMultiplier(50) === 1`.
- [runtime-probed] With regulator score 0: `getBuyerStanding(state, 'elevator').priceMultiplier === 0.9875` and `termsMultiplier === 0.9875`, i.e. the compliance weight is applied (0.95 at weight 0.25 → 0.9875).
- [runtime-probed] `sell_spot` uses `destStanding.priceMultiplier` (`markets-tool-sell-spot.ts:470-477`), so its settled price changes with the regulator score (neutral 460 cents/bu vs low regulator 454 cents/bu for the probe lot), consistent with the single accessor.

## Gaps found

### 1. `spotQuoteForLot` bypasses `getBuyerStanding`

- [source-verified] `src/farmbench/engine/markets.ts#spotQuoteForLot` (line 860) calls `getReputationScore(state, buyerId)` (line 883) and passes `counterpartyScore` into `settledLotPriceCents`, where `reputationPriceMultiplier(input.counterpartyScore)` is applied (`market-sale-paths.ts:801`).
- Consequences: no delivery-standing blend, no regulator compliance factor, no blacklist check.
- [runtime-probed] With `regulator.score = 0`, `getBuyerStanding('elevator').priceMultiplier` is `0.9875` but `spotQuoteForLot(state, lot, 'elevator').priceCentsPerUnit` stays `450` (the un-adjusted `source: 'lot-value'` price) — the quote and the settled price disagree.
- [runtime-probed] `get_spot_quote` still returns a quote (`ok: true`, `priceCentsPerUnit: 450`) when `elevator` is on `blacklistedBuyers`, even though `buyerStandingBlock` returns `BUYER_SUSPENDED`.
- Callers that rely on `spotQuoteForLot`: `src/farmbench/tools/registry/quotes.ts#getSpotQuote` (line 107), `src/farmbench/engine/observe-views.ts` (line 1690), `src/farmbench/engine/market-system.ts` (line 1962), `src/farmbench/tools/registry/community.ts` (line 703) and `market-rhythm.ts` (line 164).

### 2. Settlement paths that read `.score` and re-apply `reputationPriceMultiplier` themselves

- [source-verified] `src/farmbench/tools/registry/logistics.ts` sets `const buyerScore = standing.score` (line 1696) and passes `counterpartyScore: buyerScore` into `settledLotPriceCents` (line 1917). This re-applies `reputationPriceMultiplier(score)` and therefore drops the `regulatorComplianceFactor` (and the already-floored multiplier from `standing.priceMultiplier`).
- [source-verified] `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (line 796-801) is the only place that consumes `counterpartyScore` directly.

### 3. Outlets that never read standing at all

- [source-verified] `src/farmbench/tools/registry/markets.ts#sell_product` (line 1372, livestock-product branch) never calls `getBuyerStanding` or `buyerStandingBlock`. Pricing is catalog-based; `channel: processor` is accepted without consulting processor standing.
- [source-verified] `src/farmbench/tools/registry/animal-care.ts#cull_livestock` (line 997) never reads standing; culls settle at the engine default price.
- [source-verified] `manage_livestock action=sell` reads `getBuyerStanding(state, 'livestock_buyer')` only for `commissionBps` (`registry-livestock.ts:2865`) and never calls `buyerStandingBlock`.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **PARTIAL / FAIL** — the single accessor exists and is neutral at score 50, but `spotQuoteForLot` (and hence `get_spot_quote`) and two settlement helpers still read raw reputation / `.score` and bypass the compliance and delivery-standing blend; three outlets do not read standing at all.
- See [findings-and-fixes.md](findings-and-fixes.md).