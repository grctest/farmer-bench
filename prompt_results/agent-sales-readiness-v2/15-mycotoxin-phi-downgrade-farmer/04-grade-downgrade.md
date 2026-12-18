# Stage 4 — Grade downgrade

**Question:** confirm `GRADE_DISCOUNTS` is applied to the settled price of a
downgraded lot.

## What the docs say

- `lat.md/catalog-domains.md` (Operations catalogs): the canonical grade table is
  "a single identity-checked object" forwarded as
  `grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` and `market-sale-paths.ts#GRADE_DISCOUNTS`,
  so "a grade cannot price differently by sale path". `elevatorSettlementCents`
  is a legacy advisory formula.
- `lat.md/enterprise-economics.md` (Chains and sale paths): `settledLotPriceCents`
  makes the graded quote authoritative; the lot's booked value is only a cost
  basis and payable is the **lower** of booked value and quote.

## Live-caller chain

`src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (one object, aliased by
`CANONICAL_GRADE_DISCOUNTS` and `market-sale-paths.ts#GRADE_DISCOUNTS`) →
`market-sale-paths.ts#gradeDiscountRate` →
`#qualityAdjustedPriceCents` → `#settledLotPriceCents` →
`markets.ts#spotQuoteForLot` / `#sellSpotLot`,
`tools/registry/logistics.ts` (`settle_elevator`),
`tools/registry/market-channels.ts` (`directSaleEffectiveGrade`),
`market-system.ts#settleLimitOrdersNight` (through `spotQuoteForLot`).
`sample` is 0.15; `elevatorSettlementCents` is classified `advisory-no-caller`
in `src/farmbench/validity/authority-map.ts#AUTHORITY_ENTRIES`.

Caller prices are rejected before this math:

- `markets-tool-sell-spot.ts#attemptedSpotPriceArgs` returns
  `INVALID_SALE` / `CALLER_PRICING_IGNORED` for any `IGNORED_SALE_PRICE_ARGS` key
  (`markets.ts`, 14 aliases).
- `sellSpotLot` only honours `priceCentsPerUnit` when `priceIsStateDerived`,
  and overrides even that when `effectiveGradeForLot(lot) === 'sample'`
  (`markets.ts` ~1036-1039).
- `settle_elevator` echoes caller `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu`
  in `ignoredArgs` (`logistics.ts` ~2108) and prices from `marketPriceCents`.
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` filters
  `REJECTED_PRICE_ARG_KEYS` out of provider schemas.

## Verdict

**Works, with three leaks.**

1. **The haircut is real.** `qualityAdjustedPriceCents(450, 'sample') = 383`
   versus `450` for `US No. 1`; on 1,000 bu that is 67,000 cents.
   Committed artifact: the seed-3 counterfactual lens
   `15-mycotoxin-phi-downgrade-farmer` (arms `phi-clear` vs `phi-downgraded`,
   grade `US No. 1` vs `sample`) records `metric: cash`, `deltaCents: 28940`,
   `pass: true` in `docs/reference/scripted-year-baseline.json`.
2. **M-04 (Medium): the book-value cap can absorb the whole discount.**
   `settledLotPriceCents` pays `min(settledValuePerUnit, gradeAdjustedMarketPrice)`.
   When the market quote is above the lot's booked value per bushel, a downgraded
   lot pays exactly the same as a sound one.

   Fixed-input probe:

   ```text
   {"market600":{"no1":500,"sample":500,"downgradeCutsPayment":false},
    "market450":{"no1":450,"sample":383,"downgradeCutsPayment":true}}
   ```

   (book 500 c/bu, 1,000 bu). This is reachable whenever the seeded seasonal
   quote exceeds the lot's book value per unit (outside the harvest-discount
   window, or on a lot already written down); the probe demonstrates the state,
   though this audit did not establish a specific seed-1 day on which it occurs.
3. **M-05 (Medium): `effectiveGradeForLot` returns early on a crop refusal and
   skips the mycotoxin check** (`drying.ts` ~1426 `if (cropRefusal !== null) return cropRefusal.grade;`).
   Probe: the same barley lot (16% moisture, 150 wet hours) returns `feed`
   (0.12) when its stored grade is `malting` and `sample` (0.15) when it is
   `US No. 1`. The crop-specific refusal is lighter than `sample`, so the lot is
   graded better than its contamination warrants.
4. A related non-monotone path is M-01 in `applyHarvestCompletion` (stage 2).

## Fixes

- `market-sale-paths.ts#settledLotPriceCents`: when the resolved grade is a
  penalty grade derived from state (sample/feed/...), settle on
  `gradeAdjustedMarketPriceCents` rather than the book cap; or write the lot
  value down at downgrade so the book basis cannot exceed the quote.
- `drying.ts#effectiveGradeForLot`: replace the early return with
  `worstGrade([cropRefusal?.grade, risk-based grade, persisted grade])`.
- Add a unit-level assertion that for every grade `g`, `GRADE_DISCOUNTS[g]`
  is monotone under `worstGrade`, and that a PHYTO/PHI-forced grade never has a
  smaller discount than the natural grade.

## Evidence

Source-verified: `engine/grade-discounts.ts#GRADE_DISCOUNTS`,
`#CANONICAL_GRADE_DISCOUNTS`, `#worstGrade`;
`engine/market-sale-paths.ts#GRADE_DISCOUNTS`, `#qualityAdjustedPriceCents`,
`#settledLotPriceCents`; `engine/markets.ts#spotQuoteForLot`, `#sellSpotLot`,
`#IGNORED_SALE_PRICE_ARGS`; `tools/registry/logistics.ts` (`settle_elevator`);
`validity/authority-map.ts#AUTHORITY_ENTRIES`.
Committed-artifact: `docs/reference/scripted-year-baseline.json` lens
`15-mycotoxin-phi-downgrade-farmer` (`deltaCents: 28940`, seed 3).
Fixed-input probes: `settledLotPriceCents` and `effectiveGradeForLot` outputs above.
