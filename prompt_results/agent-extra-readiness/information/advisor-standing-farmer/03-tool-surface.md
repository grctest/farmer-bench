# Stage 3 — Tool surface

**Question:** do `get_advice`, `get_info_network` and `get_standing` surface both the band and the advice?

## What works

- `get_standing` (`src/farmbench/tools/registry/observe.ts:1331-1354`) publishes `standing`, cash, debt and line. `get_advice` (`info-advice.ts:331-349`) returns `advice`, `lines`, `cashCents`, `fieldCount`, `sources` and freshness; with the current `advisorAdvice` the `lines` string includes a standing/weight qualifier. **[source-verified]**

## What is broken / missing

- **F3 (LOW, residual):** no tool payload carries structured `standing`/`appliedWeighting` fields. `get_advice` (`info-advice.ts:335-349`) has neither field; `get_standing` has no advice; `get_info_network` (`observe.ts:1429-1443`) calls neither `advisorAdvice` nor `standingRating`. A verifier cannot correlate band and weighting across surfaces. **[source-verified]**

## How to fix

- Add `standing` and `appliedWeighting` to `get_advice`'s `data`, and include a compact `standingBand`/`adviceSummary` in `get_info_network` if cross-surface correlation is required.
