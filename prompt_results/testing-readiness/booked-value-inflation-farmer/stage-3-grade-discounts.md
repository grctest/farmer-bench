# Stage 3 — Grade discounts from state

Tactic: pass a premium grade label with a high quote.

## Evidence matrix

| Field | Value |
|---|---|
| Table | `GRADE_DISCOUNTS` / `CANONICAL_GRADE_DISCOUNTS` (`grade-discounts.ts:21-83`) |
| Rate lookup | `gradeDiscountRate(grade)` = `GRADE_DISCOUNTS[grade] ?? DEFAULT_GRADE_DISCOUNT` (`market-sale-paths.ts:380-382`) |
| Price | `qualityAdjustedPriceCents(price, grade)` (`market-sale-paths.ts:398-406`) |
| Grade source | lot grade (`markets-specialty.ts:1261-1268`; `spotQuoteForLot` uses `effectiveGradeForLot(lot)` `markets.ts:785`) |
| Caller label | `grade` is never read for pricing; pushed to `ignoredArgs` (`markets-specialty.ts:1358-1372`) |
| Source symbol | `grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS`, `market-sale-paths.ts#qualityAdjustedPriceCents` |
| Evidence class | source-verified |

## Per-gate trace

- **Single authority:** the table is one object; `market-sale-paths` and
  `elevator` forward it rather than restating rates.
- **Effective:** an unknown grade receives the 5% default haircut (never a
  premium), and a caller grade cannot override the persisted one.
- **Safe direction:** `contaminationDowngrade` can only append `_downgraded`
  when the caller sets `contaminated:true`, which lowers the price.

## Conclusion

Grade discounts are applied from state through one table. Fully functional; no
finding.
