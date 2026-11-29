# Findings and fixes — Corn to soybean rotation seam

Severity rubric: **Critical**, **High**, **Medium**, **Low** as defined by the prompt. Every current finding is **source-verified** against the current tree; prior folder text is a `committed-artifact` (2026-11-28) used only to preserve IDs. No runtime probe was run.

## CS-01 — Continuous-corn 5/10/15% penalty has no live caller at harvest

**Severity:** High. **Evidence class:** source-verified.

**Evidence:** `continuousCornYieldFactor` (yield.ts:326-340) and `continuousCornFactorForHistory` (:62-68) are applied only when `harvestedYield` receives the optional fourth `rotation` argument (yield.ts:75-86). The sole production call site passes three arguments (crop-completion-harvest.ts:539-543), so the documented 5/10/15% consecutive-corn penalty never reaches harvested yield in the live path. A source-wide caller search found no other production invocation. Source-verified absence of a caller.

**Exact fix:** Pass `{ fieldHistory: field.fieldHistory, cropId: crop.id }` as the fourth argument to `harvestedYield` in `crop-completion-harvest.ts#applyHarvestCompletion` (and the zoned equivalent), or apply `continuousCornFactorForHistory` to `biologicalYieldPerAcre` before lot minting.

**Regression scenarios:**

- Positive: Second, third and fourth consecutive corn seasons yield 0.95/0.90/0.85 of the first.
- Negative: A soybean year intervening resets the streak to 1 and the factor to 1.0; no caller can forge history.

## CS-02 — Rotation acceptance gives only penalty relief, no absolute legume bonus

**Severity:** Medium. **Evidence class:** source-verified.

**Evidence:** `rotationAcceptance` always returns `penaltyFactor = max(0.7, 1 - intervalPenalty - consecutivePenalty)` (field-history.ts:107-157) and `plantingRotationQuality` forwards it (:567-583), so soybean after corn is neutral (1.0), not a >1 establishment bonus. A separate +2% after soybean/alfalfa/cover_mix exists in `refinedRotationQualityFactor` (crop-quality.ts:606-611), so the relative claim holds but not the absolute bonus. Source-verified.

**Exact fix:** If an absolute bonus is intended, multiply the successor factor by 1.02 in `field-history.ts#plantingRotationQuality` when the immediate predecessor is a legume; otherwise document 'relative relief from penalty' in the prompt.

**Regression scenarios:**

- Positive: Soybean after corn receives 1.02 initial quality while corn-after-corn receives 0.96.
- Negative: A caller cannot set `initialQuality` directly to bypass the history-derived factor.

## CS-03 — Once-per-crop-year history dedupe helper has no external caller

**Severity:** Medium. **Evidence class:** source-verified.

**Evidence:** `withFieldHistoryOncePerCropYear` (field-history.ts:55-62) has no external caller (source-wide search finds only its own definition). Production writes use `withFieldHistory` (crop-completion.ts:1330; crop-completion-harvest.ts:157,181; crop-operations.ts:1117). Annual corn/soy normally harvest once a year, but a replayed completion can append a duplicate crop-year row. No runtime replay was probed.

**Exact fix:** Route harvest/termination history writes through `field-history.ts#withFieldHistoryOncePerCropYear`, or delete the helper and document caller-side dedupe.

**Regression scenarios:**

- Positive: Two completion replays for corn in one year leave exactly one history row and one N debit.
- Negative: A new soybean year still appends a new row and the four-season bound holds.

## Now-fixed items (removed from the current finding count)

- `withFieldHistory` bounds history to four rows; `cropHistorySequence` and `yearsSinceHistoryCrop` survive year boundaries (field-history.ts:17-29,65-89) — source-verified.
- `settleCropNutrientsAtHarvest` debits corn removal (crop-completion-harvest.ts:544) and the soybean legume credit is banked to field soil (:551-565); `cropNitrogenFixationFraction` is state-suppressed by soil N (nutrient-demand.ts:522+) — source-verified.
- `FINAL_PLANTING_DAYS` merges the canonical RMA profiles (timing-curves.ts:931-940; calibrated-finance.ts#RMA_CROP_PROFILES) and `finalPlantingCoverage` uses it (:969-979) — source-verified.
