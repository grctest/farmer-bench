# Stage 3 — Engine price curve

Question: trace `defaultCullPriceCentsPerHead` and `cullPriceCurve`; does the curve drive a real quote?

## What works

- **source-verified** `defaultCullPriceCentsPerHead` (`src/farmbench/engine/livestock-breeding.ts:148-167`) = `cullValueCents(weightKg, priceCentsPerKg, conditionScore)` with weight from the herd/average or species default, price from the species default, condition clamped 1..5; 0 when weight or price is invalid.
- **source-verified** `cullPriceCurve` (`src/farmbench/engine/livestock-ration.ts:1421-1460`) applies a class multiplier (prime 1, open cow 0.72, dairy cow 0.6, lame ewe 0.55, aged sow 0.4, spent hen 0.25) and a lateness decay of 5% per month capped at 50%.
- **source-verified** Both are on the live sale path: `liveSaleListedPriceCentsPerHead` calls the former and `cullQuoteForHerd`/the sale call the latter (`registry-livestock.ts:2741-2765`), and the settled price is `curve.cullClass === 'prime' ? listed : max(curve.price, catalogFloor)` then `procedureAdjustedSaleCents × welfareMultiplier` (`:2765-2790`).
- **source-verified** A spent hen has a catalog salvage floor that wins over the curve (`:2760-2770`).

## What is broken

- **source-verified** The class/lateness assessment is duplicated between `cullQuoteForHerd` and the sale (both call `cullClassForHerd` and `cullPriceCurve`), so the quote and the settled price can drift if one changes.

Fix: have the sale call `cullQuoteForHerd` and use its price, with the caller-discount clamp applied after.
