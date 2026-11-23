# Stage 4 — Variant pricing

The four target outcomes — locked, delivery-spot, spread and floor — are all implemented in the live settlement formula, and the suspected advisory seam is disproven: `priceHtaContract` mutates the contract that settlement reads. `contractPricingType` correctly resolves the signed variant, and grade/reputation adjustments are applied on the way to cash.

## What works

- `contractPricingType` (`src/farmbench/engine/markets.ts:61-65`) returns `contract.pricingVariant ?? contract.type ?? 'forward'`. `signForwardContract` stores `pricingVariant` for HTA/basis/min-price (`marketing-contracts.ts:375-382`), so the resolved type matches what the agent signed. [[lat.md/events-markets#Contracts and futures]]
- `settleDueForwardContracts` computes `effectiveBasePrice` from that type (`marketing-contracts.ts:670-683`): unpriced HTA → delivery-day spot (`:677-678`), basis → delivery spot + `basisCentsPerUnit` (`:679-680`), min-price → `max(contract.priceCentsPerUnit, deliverySpot)` (`:681-682`), priced HTA / plain forward → stored `contract.priceCentsPerUnit` (`:683`).
- **`priceHtaContract` is not advisory.** The `price_hta` tool (`src/farmbench/tools/registry/markets.ts:927-939`) calls it; it guards `contractPricingType(contract) === 'hta'` (`marketing-contracts.ts:440-442`), sets `priceCentsPerUnit = spot` and `htaPriced = true`, and writes the contract back into `market.contracts` (`:450-477`). Settlement reads `!contract.htaPriced` and the stored price (`:675-683`), so locking really changes the cash price. The suspected "quote helper on a different formula" seam does **not** disconnect the variant from cash.
- Grade and reputation reach the price: `qualityAdjustedPriceCents(reputationBasePrice, lot.grade ?? 'US No. 1')` (`marketing-contracts.ts:784-787`) uses `GRADE_DISCOUNTS` (`src/farmbench/engine/market-sale-paths.ts:22-37,61-69`), and `counterpartyReputationMultipliers` (`src/farmbench/engine/reputation.ts:103-113`) supplies a price multiplier applied at `:687-691`. [[lat.md/marketing-channels#Elevator and freight]]
- Contract state including `pricingVariant` and `htaPriced` is readable through `get_market_offers`, which spreads `...market` into its result (`src/farmbench/tools/registry/observe.ts:1362-1368`).

## What is broken or missing for an AI agent

- **No pre-trade variant quote.** The settlement formulas exist only inside `settleDueForwardContracts`; there is no tool that returns `effectiveBasePrice` for a candidate contract before signing. `get_market_offers` shows only `forwardOfferPriceCents` (`registry/observe.ts:1351`), which is the plain-forward premium price, not the basis/floor/HTA outcome.
- **`htaPriced` is a write-only flag from the agent's perspective unless it reads the whole market.** No dedicated field in `Observation` reports whether a priced HTA is locked or still floating (`observe.ts:1208-1224`), so the agent must call `get_market_offers` and inspect raw `market.contracts`.
- **Reputation price multiplier is invisible pre-trade.** `counterpartyReputationMultipliers` is consulted at settlement (`marketing-contracts.ts:687-691`) but not exposed by `get_market_standing` (`registry/market-channels.ts:184-203`); the agent cannot see that a trusted buyer pays a premium until after cash lands.
- **The spread/floor formulas can be abused (F-12).** `effectiveBasePrice` trusts `basisCentsPerUnit` and `contract.priceCentsPerUnit` (the caller-supplied floor) without any band against the market quote (`marketing-contracts.ts:679-683`), and `sellSpotLot` only checks price positivity (`markets.ts:505-512`), so an oversized basis/floor is paid in real cash at settlement.

## How to fix

- Add a `quote_contract_variant` read tool that runs the same `effectiveBasePrice` branches as `marketing-contracts.ts:670-683` on state-derived spot, basis/floor and reputation, and returns the four variant outcomes side by side.
- Surface `pricingVariant`, `htaPriced` and `effectiveBasePriceCents` on an `Observation` contract list with `enablingTool: 'price_hta'`.
- Include the computed `counterpartyReputationMultipliers` price/terms in `get_market_standing` output so the price adjustment is predictable.

## Evidence

Source-verified: `markets.ts:61-65`; `marketing-contracts.ts:375-382,440-477,670-691,784-787`; `registry/markets.ts:927-939`; `registry/observe.ts:1351,1362-1368`; `market-sale-paths.ts:22-37,61-69`; `reputation.ts:103-113`; `observe.ts:1208-1224`. The suspected dead/advisory seam in section 4 of the prompt was checked against the live caller chain and disproven. No contract-specific fixed-seed probe; see folder README.
