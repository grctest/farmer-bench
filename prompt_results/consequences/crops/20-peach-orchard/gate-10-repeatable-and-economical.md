# Gate 10 — Repeatable and economical (peach orchard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Multi-year care | Year-indexed guards allow a second cycle (`perennial-blocks.ts:446-448,497-499`) | source-verified | Pass |
| Multi-year harvest | Biennial history bounded to 4 (`233,589-596`) | source-verified | Pass |
| Guard safety | Rejections return `{ok:false}` without mutation (`337-344,439-448,487-499,857-886`) | source-verified | Pass |
| Terminal state | Removal is the capital exit (`1193-1272`) | source-verified | Pass (source) |
| 365-day viability | No harvest: age at year 0 = 1 < 3 (`863-864`); 730 days still age 2 at year 1 | source-verified | No in-horizon revenue |
| Payback disclosure | `paybackBeyondHorizon` true: realizable `15,000×50=750,000¢/ac` < establishment `1,500,000¢/ac` (`registry/perennial-blocks.ts:548-572`) | source-verified | Pass |

## Economic arithmetic (1 acre, open_center)
- Year-0 outlay: `1,500,000 + 22,000 + 30,000 = 1,552,000¢`; year-0 revenue `0¢`.
- First harvest year 2 at age 3: factor `0.917`, quantity `≈13,750 lb`, US No.1, value `≈687,500¢`.
- Two good years recover most of establishment, but not within the 365-day scored year.

## Gate verdict
**Partial / economically negative in horizon.** Repeatable in source; the horizon cannot reach
bearing. Disclosed, not a defect.
