# Stage 2 — Component pricing

**Question:** trace `milkComponentPricing`; do butterfat and protein units
actually change the payable amount?

## What the source shows

- `src/farmbench/engine/dairy-operations.ts#milkComponentPricing` calls
  `#milkSettlementMultiplier`, which computes
  `adjustmentCents = proteinPriceAdjustmentCentsPerCwt(protein) +
  butterfatPriceAdjustmentCentsPerCwt(fat)`, turns it into
  `componentMultiplier = clamp(1 + adjustment / MILK_CLASS_III_BASE_CENTS_PER_CWT,
  0.7, 1.25)`, and multiplies by the SCC discount and an optional skill factor.
- The sale path (`tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`)
  applies `milkSettlementValueCents(baseRevenueCents, milkPricing.netMultiplier)`,
  so the multiplier changes the posted revenue.
- For settled lots, the persisted `netPriceMultiplier` from collection is used
  (lot truth wins), so later herd changes cannot reprice a shipment.

## Verdict

**Works.** Components move the payable amount, from state, without a caller price.

## Evidence

Source-verified: `engine/dairy-operations.ts#milkComponentPricing`,
`#milkSettlementMultiplier`,
`tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.
