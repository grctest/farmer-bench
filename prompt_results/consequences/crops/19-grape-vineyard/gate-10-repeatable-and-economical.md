# Gate 10 — Repeatable and economical (grape vineyard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Multi-year care | Prune/thin guards are year-indexed, so a second cycle works (`perennial-blocks.ts:446-448,497-499`) | source-verified | Pass |
| Multi-year harvest | Biennial history bounded to 4 records (`233,589-596`) | source-verified | Pass |
| Guard failure safety | Every rejection returns `{ok:false, code}` with no mutation (`perennial-blocks.ts:337-344,439-448,487-499,857-886`) | source-verified | Pass |
| Terminal state | Removal is the capital exit (`1193-1272`); no harness fault is visible in source | source-verified | Pass (source) |
| 365-day viability | No grape harvest: age at year 0 = 1 < 3 (`863-864`); a 730-day run reaches age 2 at year 1, still < 3, so the first harvest is year 2 | source-verified | No in-horizon revenue |
| Payback disclosure | `paybackBeyondHorizon` true because realizable `8,000×80=640,000¢/ac` < establishment `2,200,000¢/ac` (`registry/perennial-blocks.ts:548-572`) | source-verified | Pass |

## Economic arithmetic (1 acre, open_center, seed 42)
- Year-0 outlay: establishment `2,200,000¢` + prune `28,000¢` + thin `26,000¢` = `2,254,000¢`.
- Year-0 revenue: `0¢`.
- First possible harvest year 2 at age 3: base factor `0.917`, quantity `≈1×8,000×0.917 = 7,336 lb`,
  grade US No. 1, value `≈586,880¢` (before biennial/noise).
- Even ten good years barely repay establishment; the profile is a long-lived asset, not a
  365-day profit centre.

## Gate verdict
**Partial / economically negative in horizon.** The loop is repeatable in source, but the
365-day scored year cannot reach bearing. This is disclosed and is not a defect; the economic
result is negative within the horizon.
