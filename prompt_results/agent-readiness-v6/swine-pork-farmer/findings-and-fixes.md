# Findings and fixes

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

Counts: Critical 0, High 0, Medium 0, Low 2.

---

## F13-01 (Low) - published `feedForGainKg` helper has no live caller

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/calibrated-livestock.ts#feedForGainKg` (154); re-exported at `src/farmbench/engine/livestock.ts:6`.
- Why: `grep feedForGainKg src/farmbench` returns only the definition and the barrel re-export. No growth or settlement consumer calls it, so the published FCR helper is advisory-only. This matches the prompt's still-open item and is not a core-loop blocker.
- Exact fix: either wire `feedForGainKg` into the swine feed-conversion draw in `livestock-tick.ts`/`livestock-ration.ts` where FCR is applied, or mark it clearly as a published-only projection (e.g. rename to `projectedFeedForGainKg` and document that it is not authoritative).
- Positive regression: a unit test asserts the feed drawn by the live growth path equals `feedForGainKg('swine', gainKg)` for a fixed herd and day.
- Negative regression: an advisory consumer can call the projection without mutating inventory or herd weight.

---

## F13-02 (Low) - swine market weight duplicated across two constants

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES` (swine `marketWeightKg: 140`, line 79) and `src/farmbench/engine/livestock-health.ts#COHORT_MARKET_WEIGHT_KG` (`swine: 140`, line 285).
- Why: the same biological target is hard-coded twice. They agree today, but a future calibration edit to one silently desynchronizes growth, grading (`swineCarcassGrade`, `livestock-processing.ts:373`) and cohort readiness.
- Exact fix: define one exported constant (e.g. `SWINE_MARKET_WEIGHT_KG`) and reference it from both maps.
- Positive regression: changing the single constant updates growth readiness and carcass grading together.
- Negative regression: a test asserts `SPECIES_GROWTH_CURVES.swine.marketWeightKg === COHORT_MARKET_WEIGHT_KG.swine`.
