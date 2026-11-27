# Stage 2 — Grade truth from lot

The florist grade must be stamped onto the lot by harvest/cut quality, and the sale must read that stored field rather than a caller argument. The read side is correct; the flower write side is absent.

## What works

- `applyCropWorkOrderCompletion` stamps `grade` from persisted state at `crop-completion.ts:1991-2005` using `phiViolated`, `crackedDowngrade`, `maltingGrade`, `diseaseGrade`, `sproutGrade`, `quality.grade` and `harvestGrade(...)`; no caller grade is read.
- `spotQuoteForLot` resolves `effectiveGradeForLot(lot)` and passes it into `settledLotPriceCents` (`markets.ts:611,632-649`); `sell_direct` similarly uses `directEffectiveGrade` (`market-channels.ts:510-516,769`).
- `settledLotPriceCents` derives `grade` from `input.grade` and falls back to `'US No. 1'` only for an empty string (`market-sale-paths.ts:126-129`), so a missing grade cannot be upgraded by a caller.
- The honey analogue proves the pattern: `honeyGrade` (`apiary-quality.ts:123`) derives A/B/C/processing from persisted moisture/purity/residue/smoke, and `harvestApiaryHoney` writes the grade to the lot (`lat.md/enterprise-economics#Apiary quality`).

## What is broken or missing for an AI agent

- No cut-flower harvest path stamps any of the four florist grades; `crop-completion.ts` only handles catalog crops and the keyword sweep finds no flower grade string.
- Even if stamped, `gradeDiscountRate` would treat `florist_a` and `florist_cull` identically (5% default, `grade-discounts.ts:64`), so the stored grade would have no economic meaning.
- `gradeMultiplier` (`market-sale-paths.ts:234-238`) returns 0.95 for an unknown florist grade on product-style paths, so a cull lot could pay near full price.
- No `grade` caller alias is reported as ignored: `IGNORED_SALE_PRICE_ARGS` (`markets.ts:105-117`) omits it, and the ordinary `sell_direct` branch omits `ignoredArgs` entirely (`market-channels.ts:889`).

## How to fix

1. Extend the cut/harvest path to stamp `florist_a/b/c/cull` from cut quality on a flower inventory lot (`crop-completion.ts:1991-2005`).
2. Add the four grades to `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`) so the stored field prices differently.
3. Add `grade` to `IGNORED_SALE_PRICE_ARGS` (`markets.ts:105-117`) and echo ignored args on every sale result.

## Evidence

- `src/farmbench/engine/crop-completion.ts:1991-2005`; `engine/markets.ts:598-660`; `tools/registry/market-channels.ts:510-516,769,889`; `engine/market-sale-paths.ts:126-129,234-238`; `engine/apiary-quality.ts:123`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('sell_spot', { lotId: '<flower-lot>', grade: 'florist_a', quantity: 10 })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: no such lot; on an existing lot the caller `grade` is ignored at `markets.ts:632-649`. [[lat.md/crops#Crop quality and rotation memory]]
