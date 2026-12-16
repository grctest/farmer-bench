# Stage 6 - Sale and grade

## What works (source-verified)

- Honey lots sell through the apiary buyer channel with `buyerChannelGate` and `BUYER_BAND_PREMIUM_PCT` (one band table for gate and sale), a default 500 lb per sale and a suspended-buyer block.
- Lot grade and the price multiplier feed settlement; `honeyTradeBlocked` is the shared hold.
- Value-added processing accepts honey lots, and the food-safety shared consumption gate refuses unsound lots.

## Gaps for an agent

- The grade applied at sale comes from the stored lot, which the `dry_storage` tool can regrade farm-wide from caller input (stage 3) - so the realized price is partly caller-controlled, a trust-boundary hole (High, same root as stage 3).
- Buyer band is published but the per-lot quote breakdown is not itemised in the sale result beyond the multiplier (Low).

## Verdict

**Functional**, but the grade authority is leaky.
