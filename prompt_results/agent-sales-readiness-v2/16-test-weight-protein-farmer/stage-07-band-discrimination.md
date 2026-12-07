# Stage 7 - Band discrimination

Under a fixed seed, compare a low-protein and high-protein lot; the price gap must
be real.

## Trace (source-derived, not re-probed)

Two cases:

1. **Across the malting boundary** (e.g., 8% vs 11% protein on barley): the low
   lot fails `maltingBarleyQuality` (`crop-quality.ts:1918-1922`) -> grade `feed`;
   the high lot -> `malting`. At settlement `feed` takes a 12% haircut and
   `malting` takes 0% (`grade-discounts.ts:33,40`), so the gap is real
   (about 12% of the quote at spot, or a 190c/bu swing on a contract: +150 vs -40).
2. **Within the malting band** (e.g., 10% vs 12% protein): both grade `malting`,
   so the settlement *rate* is identical. Only the harvest `valueFactor`
   (`crop-quality.ts:1932-1934`) differs, folded into the lot value and capped by
   the quote (`market-sale-paths.ts:687-700`). The gap is therefore bounded and
   can be zero when the quote caps the lot.

Test weight discriminates through `harvestGrade` (`harvest.ts:294-296`): below the
minimum is `light test weight` (8% haircut, `grade-discounts.ts:39`).

No runtime comparison was executed, so exact seeded prices are **not re-probed**.

## Evidence matrix

| Comparison | Expected effect | Source | Evidence |
|---|---|---|---|
| 8% vs 11% protein | feed vs malting, 12% gap | crop-quality.ts:1918-1934; grade-discounts.ts:33,40 | source-derived |
| 10% vs 12% protein | rate equal; lot value differs | crop-quality.ts:1932-1934; market-sale-paths.ts:687-700 | source-derived |
| Low test weight | `light test weight` 8% | harvest.ts:294; grade-discounts.ts:39 | source-verified |
| Seeded prices | - | - | not re-probed |

## Assessment

The band gap is real across the acceptance boundary, weak within it.
