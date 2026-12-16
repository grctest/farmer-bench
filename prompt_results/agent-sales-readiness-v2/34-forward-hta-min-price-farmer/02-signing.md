# Stage 2 — Signing

Question: does `signForwardContract` accept each variant and mutate contract state through the
dispatcher?

## What works

- **source-verified** `sign_marketing_contract` (`src/farmbench/tools/registry/markets.ts:584-620`) calls `signForwardContract` with the resolved channel, catalog unit and the engine-derived price inputs.
- **source-verified** `signForwardContract` validates the variant against the closed set
  `['forward','deferred_pay','hta','basis','min_price']`, requires a positive integer base price and a valid delivery day/slot, and requires a payment day for deferred-pay (`marketing-contracts.ts:411-470`).
- **source-verified** It persists the contract in `state.market.contracts` with `type`, `pricingVariant`, `status: 'open'`, `shortfallQuantity` and `settlementCents` (`marketing-contracts.ts:690-700`).
- **source-verified** It refuses a blacklisted buyer with `BUYER_BLACKLISTED` and `appealTool: appeal_contract_default` (`marketing-contracts.ts:486-496`), and refuses a passed delivery slot.

## What is broken

- **source-verified** The tool passes `basePriceCentsPerUnit: crop.base_price.amount_cents`, but the engine ignores it for pricing and uses the market spot; the field is required and echoed in `NO_MARKET_QUOTE` errors, which can mislead an agent into thinking it sets the price.
- **source-verified** For `basis` without a signal, a caller `basisCentsPerUnit` is accepted (clamped). That is documented, but it is a caller number in contract terms.

Fix: rename the field to `catalogBasePriceCentsPerUnit` or drop it from the input, and echo the bounded basis with its band.
