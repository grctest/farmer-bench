# Stage 5 - Quality multiplier: does `honeyQualityMultiplier` reach settlement?

## What the loop needs

A single honey quality multiplier should feed the price the buyer pays.

## Source trace

**The symbol `honeyQualityMultiplier` does not exist** in `src/farmbench/**` (grep). The prompt's path `registry-livestock-sales.ts honeyQualityMultiplier` is stale. The real quality multipliers are:

- `src/farmbench/engine/apiary-quality.ts#honeyGrade(...).priceMultiplier` - consumed at harvest to book the lot value (`registry-apiary-harvest.ts:285-289`) and displayed in observation (`observe-views.ts:1297`).
- `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier(apiaryHoneyGrade)` - echoed in the sale result (`registry-livestock-sales.ts:1587`) and applied to the base quote through `productGrade`/`settledLotPriceCents`.
- `honeyGate.priceMultiplier` - the buyer-band stage actually multiplied into revenue (`registry-livestock-sales.ts:1241`).

## What works

All three reach a real price: the lot value at harvest, the grade haircut at sale, and the band premium at sale.

## What is broken or missing

Two grade-to-multiplier tables exist (`honeyGrade`'s local `multipliers` and canonical `GRADE_DISCOUNTS`). They agree today (A 1, B 0.9, C 0.72, processing 0.4) but are not identity-linked, so a future edit could make the booked value and the sale price disagree (F-20-04).

## Fix

Have `honeyGrade` read the canonical `GRADE_DISCOUNTS` (as `GRADE_MULTIPLIERS` already derives from it) instead of a local table.
