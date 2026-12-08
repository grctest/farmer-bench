# Findings and fixes

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

Counts: Critical 0, High 0, Medium 0, Low 2.

Enhancement pass counts: confirmed 1, corrected 1, invalidated 0, new 0.

---

## F13-01 (Low) - published `feedForGainKg` helper has no live caller

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/calibrated-livestock.ts#feedForGainKg` (154); re-exported at `src/farmbench/engine/livestock.ts:6`.
- Why: `grep feedForGainKg src/farmbench` returns only the definition and the barrel re-export. No growth or settlement consumer calls it, so the published FCR helper is advisory-only. This matches the prompt's still-open item and is not a core-loop blocker.
- Re-verified: `src/farmbench/engine/calibrated-livestock.ts:154` and `src/farmbench/engine/livestock.ts:6` (source-verified). The grep still returns exactly the definition plus the barrel re-export; no consumer was added.
- Exact fix: either wire `feedForGainKg` into the swine feed-conversion draw in `livestock-tick.ts`/`livestock-ration.ts` where FCR is applied, or mark it clearly as a published-only projection (e.g. rename to `projectedFeedForGainKg` and document that it is not authoritative).
- Improved fix: the live FCR consumers are `src/farmbench/engine/livestock-tick.ts:1507` and `src/farmbench/engine/livestock-health.ts:392`, both calling `calibratedFeedConversionRatio`; `livestock-ration.ts` does not apply FCR, so wiring there would never reach the growth path. Either replace those two call sites with `feedForGainKg`, or delete `feedForGainKg` and its re-export. Any FCR fix must also reconcile `src/farmbench/engine/livestock-growth.ts#feedConversionAtWeight` (194-205), a third FCR authority derived from the growth curve, or the fix collides with other reports touching livestock feed conversion.
- Positive regression: a unit test asserts the feed drawn by the live growth path equals `feedForGainKg('swine', gainKg)` for a fixed herd and day.
- Negative regression: an advisory consumer can call the projection without mutating inventory or herd weight.

---

## F13-02 (Low, scope corrected) - swine market weight duplicated across two constants

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES` (swine `marketWeightKg: 140`, line 79) and `src/farmbench/engine/livestock-health.ts#COHORT_MARKET_WEIGHT_KG` (`swine: 140`, line 285).
- Why: the same biological target is hard-coded twice. They agree today, but a future calibration edit to one silently desynchronizes growth, grading (`swineCarcassGrade`, `livestock-processing.ts:373`) and cohort readiness.
- Re-verified: `src/farmbench/engine/livestock-growth.ts:79` and `src/farmbench/engine/livestock-health.ts:285` (source-verified). Both still read 140.
- Scope correction: the duplication is wider than market weight. `COHORT_DAILY_GAIN_KG.swine` 0.85 (`livestock-health.ts:277`) duplicates `peakDailyGainKg` 0.85 (`livestock-growth.ts:82`), and `COHORT_DAYS_TO_MARKET.swine` 120 (`livestock-health.ts:300`) duplicates `daysToMarket` 120 (`livestock-growth.ts:81`). `COHORT_MARKET_WEIGHT_KG.beef_cow_calf` already derives from `SPECIES_GROWTH_CURVES` (`livestock-health.ts:286`), so the derivation pattern exists in the same map.
- Exact fix: define one exported constant (e.g. `SWINE_MARKET_WEIGHT_KG`) and reference it from both maps.
- Improved fix: do not add a third constant. Derive the cohort entries from `SPECIES_GROWTH_CURVES` (market weight, peak daily gain and days to market) as `beef_cow_calf` already does at `livestock-health.ts:286`, so the growth curve stays the single authority. Consumers span markets (`markets.ts:1627`), the sale gate (`livestock-sale-gate.ts:645`) and processing grading (`livestock-processing.ts:373,906`), so a change here is shared across outlets - the regression test must cover all of them.
- Positive regression: changing the single constant updates growth readiness and carcass grading together.
- Negative regression: a test asserts `SPECIES_GROWTH_CURVES.swine.marketWeightKg === COHORT_MARKET_WEIGHT_KG.swine` (and the gain/day fields).

---

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| F13-01 | Confirmed; fix improved (original target `livestock-ration.ts` has no FCR consumer) |
| F13-02 | Corrected (scope extended to daily gain and days-to-market); fix improved to derive from `SPECIES_GROWTH_CURVES` |

No finding was invalidated and no new defect was found in this area.
