# Stage 2 — Advice shaping

**Question:** does `advisorAdvice` weight advice by that standing without exposing hidden truth?

## What works (including a now-fixed item)

- **Now fixed:** `src/farmbench/engine/advisories.ts#advisorAdvice:60-104` no longer ignores standing. It accepts an optional `standing`, falls back to `standingRating({cashCents, debtCents, operatingLineCents})`, derives `STANDING_WEIGHT` (`good:1, watch:1.25, poor:1.5`, `:53-57`), and appends a qualifier line containing the band and weight to `lines`; it returns `standing` and `standingWeight` on `AdvisorReport`. The "no weighting at all" seam is partially resolved. **[source-verified]**
- No hidden truth in this path: `advisorAdvice` returns only qualitative lines, band and weight. **[source-verified]**

## What is broken / missing

- The caller `src/farmbench/tools/registry/info-advice.ts:331-334` passes only `{cashCents, fieldCount}`, so the debt/line-derived standing used by `get_standing` is not the one `advisorAdvice` sees; the weight is computed from cash alone. **[source-verified]**

## How to fix

- Pass `standingRating({cashCents, debtCents, operatingLineCents}).standing` (and debt/line inputs) from `get_advice` into `advisorAdvice`, so both tools agree on the band.
