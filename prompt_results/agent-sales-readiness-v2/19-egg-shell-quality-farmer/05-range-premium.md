# Stage 5 — Range premium

**Question:** check `RANGE_EGG_PREMIUM_PCT`; is it applied to eggs sold, or only
scored on paper?

## What the source shows

- `src/farmbench/engine/grazing.ts#RANGE_EGG_PREMIUM_PCT` is
  `eggPremiumMultiplierFor('freerange') - 1` = 0.12 (the matrix value is 1.12).
- It is applied at `grazing.ts` line ~1055:
  `Math.round(eggBase * (1 + RANGE_EGG_PREMIUM_PCT))` for the free-range leg of
  a pasture/range egg accrual (contrasted with the confined leg at `eggBase`).
- The product sale separately applies `eggHousingPremiumMultiplier`, which reads
  the same matrix through `eggPremiumMultiplierFor`.

## Verdict

**Works.** The range premium is derived from the guide (not a second literal) and is applied on both the accrual and sale sides.

## Evidence

Source-verified: `engine/grazing.ts#RANGE_EGG_PREMIUM_PCT`,
`engine/housing.ts#eggPremiumMultiplierFor`,
`tools/livestock/registry-livestock-sales.ts#eggHousingPremiumMultiplier`.
