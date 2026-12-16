# Stage 3 — SCC adjustment

**Question:** find live callers of `sccPriceAdjustmentCentsPerCwt`; does an SCC
tier change cash?

## What the source shows

- `src/farmbench/engine/calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt`
  returns a premium below 100k cells/mL, a penalty inside the 350-500k band, a
  zero adjustment between bands, and `rejected: true` at or above 750k or on a
  positive antibiotic screen.
- Live callers: `src/farmbench/engine/dairy-operations.ts#milkSettlementMultiplier`
  (line ~1224), which is called by `milkComponentPricing`, `milkGrade` and the
  collection path. The sale path consumes the resulting multiplier.
- A rejection sets `netMultiplier = 0`, and the sale path returns
  `ANTIBIOTIC_SCREEN_POSITIVE` or a blocked/zero-payable milk outcome.

## Verdict

**Works, with a shape caveat (F2, Low).** The adjustment is a three-band step
(premium / zero / penalty / reject) rather than a continuous SCC tier curve; a
herd at 300k gets the same price as one at 120k. The published doc describes it
as a tiered adjustment, so this is a modelling coarseness, not a dead seam.

## Evidence

Source-verified: `engine/calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt`,
`engine/dairy-operations.ts#milkSettlementMultiplier`.
