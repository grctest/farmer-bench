# Stage 4 - Milk grade: is `milkGrade` / `milkSettlementMultiplier` applied at settlement?

## What the loop needs

The grade should either price the milk or be clearly a label; it must not be applied twice.

## Source trace

- `src/farmbench/engine/dairy-operations.ts#milkGrade` (757-780) derives `premium`/`standard`/`utility` from the same `milkComponentPricing` multiplier and returns `multiplier` equal to `netMultiplier`. Its doc comment says it is "pure labeling over the priced multiplier - no second discount is applied".
- `milkSettlementMultiplier` is applied once at settlement (Stage 2).
- The milk sale deliberately excludes the grade label from the base-price table: `productGrade = productId === 'milk' ? null : worstGrade(...)` (`registry-livestock-sales.ts:681-693`), with a comment saying milk grade labels are component bands, not grade-table rows.

## What works

No double pricing: milk is priced by the component/SCC multiplier, and the grade label ('premium'/'standard'/'utility') is persisted for readout. The grade also drives no acceptance decision beyond the multiplier's own gates.

## What is broken or missing

The design is correct but fragile: the grade is stored in `lot.grade`, and any future outlet that reads a lot grade generically through `settledLotPriceCents` would hit the `DEFAULT_GRADE_DISCOUNT` (0.05) because 'premium'/'standard'/'utility' are not in `GRADE_DISCOUNTS` (F-18-03). The current milk path guards it explicitly, which should be pinned by a test.

## Fix

Either persist the milk grade in a separate `milkGrade` field (not `lot.grade`), or add the three labels to `GRADE_DISCOUNTS` at 0 so the generic path is neutral.
