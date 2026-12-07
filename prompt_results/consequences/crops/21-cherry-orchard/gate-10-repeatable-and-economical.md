# Gate 10 — Repeatable and economical (cherry orchard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Multi-year care | Year-indexed guards allow repeated cycles (`perennial-blocks.ts:446-448,497-499`) | source-verified | Pass |
| Multi-year harvest | Biennial history bounded to 4 (`233,589-596`) | source-verified | Pass |
| Guard safety | Rejections return `{ok:false}` without mutation (`337-344,439-448,487-499,857-886`) | source-verified | Pass |
| Terminal state | Removal is the capital exit (`1193-1272`) | source-verified | Pass (source) |
| 365-day viability | No harvest: age 1 < 5 (`863-864`) | source-verified | No in-horizon revenue |
| 730-day viability | year 1 → age 2 < 5; first harvest year 4 (day ≈1460) | source-verified | No in-horizon revenue |
| Payback disclosure | `paybackBeyondHorizon` true: realizable `10,000×90=900,000¢/ac` < establishment `2,000,000¢/ac` (`registry/perennial-blocks.ts:548-572`) | source-verified | Pass |

## Economic arithmetic (1 acre, open_center)
- Year-0 outlay: `2,000,000 + 26,000 + 28,000 = 2,054,000¢`; year-0 revenue `0¢`.
- First harvest year 4 at age 5: factor `0.917`, quantity `≈9,167 lb`, US No.1, value `≈825,000¢`.
- The 365-day scored year is a guaranteed loss unless the block is removed for salvage.

## Gate verdict
**Partial / strongly negative in horizon.** Repeatable in source, but neither the 365- nor the
730-day horizon can reach bearing. Disclosed, not a defect.
