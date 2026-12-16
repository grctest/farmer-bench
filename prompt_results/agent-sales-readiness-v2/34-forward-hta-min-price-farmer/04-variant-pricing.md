# Stage 4 — Variant pricing

Question: do `priceHtaContract` and `contractPricingType` drive locked, spot, spread and floor
outcomes?

## What works

- **source-verified** `priceHtaContract` is live: the `price_hta` tool calls it (`src/farmbench/tools/registry/markets.ts:679`), it refuses a non-HTA or non-open contract and a second lock (`marketing-contracts.ts:726-770`), resolves the spot reference from market state, optionally applies a fresh persisted HTA advice signal with a crop check, and persists `priceCentsPerUnit` + `htaPriced: true` (`:770-820`).
- **source-verified** `contractPricingType` is used by settlement (`marketing-contracts.ts:1110`) and by the roll/cancel tools (`advanced-systems.ts:1432`, `:1533`), resolving `pricingVariant ?? type`.
- **source-verified** Settlement resolves the four variants (`marketing-contracts.ts:1105-1125`):
  - HTA unpriced → delivery-day spot; HTA priced → the locked `priceCentsPerUnit`;
  - basis → spot + agreed basis;
  - min_price → `max(floor, spot)`;
  - forward/deferred → the contracted price.
- **source-verified** Reputation scales the resolved base once (`standing.priceMultiplier`, `:1125-1132`).

## What is broken

- **source-verified** `settleDueForwardContracts` does not call `priceHtaContract` or any shared variant-pricing helper; the formula is re-implemented. A locked HTA is honoured only through the `htaPriced` flag and stored price, so a change to one formula can silently diverge from the other.
- **source-verified** An HTA priced through the tool uses the advice `appliedValue` (bounded), while an unpriced HTA at settlement uses the raw delivery spot with no advice bound.

Fix: extract `contractDeliveryPriceCents(contract, spot)` and call it from both `priceHtaContract` and settlement.
