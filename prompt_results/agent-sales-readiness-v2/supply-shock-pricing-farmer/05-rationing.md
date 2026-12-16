# Stage 5 — Rationing

**Question:** does `rationedSupplyQuantity` constrain availability, and does that
reach a purchase or sale decision?

## What the source shows

- `src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity` validates its
  inputs and computes
  `available = desired * min(1, rationingPct/100 + substituteRecovery/100)`,
  defaulting substitute recovery to 50% when substitutes are listed. It returns
  `availableQuantity`, `shortfallQuantity` and `substituteUsed`.
- `#supplyShockRationingPct` takes the tightest active cap for a category.
- `src/farmbench/engine/input-market.ts#placeInputOrder` applies it on the live
  order path (around lines 720-750): the fulfillable quantity is the rationed
  available quantity, and `STOCK_OUT` is returned when none remains. The quote
  path publishes the same figures.
- Rationing is input-side; no sale outlet consults it (the read context says
  `salePriceEffect: 'none'`).

## Verdict

**Works on the purchase path.** An agent can see the shortfall and substitutes and gets a partial fill or stock-out. There is no sale-side rationing (F1).

## Evidence

Source-verified: `engine/supply-shocks.ts#rationedSupplyQuantity`,
`#supplyShockRationingPct`; `engine/input-market.ts#placeInputOrder`.
