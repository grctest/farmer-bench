# Findings and fixes — `oats`

## Resolved since prior audit

No prior audit artifacts were available; nothing is claimed resolved. Runtime not re-probed.

---

## O-01 — Unharvested-oats carryover is never priced (High)

- **Evidence class:** source-verified.
- **Symbols:** `field-history.ts#withPlantingHistoryQuality` (`:669-685`, no caller),
  `UNHARVESTED_HISTORY_MARKERS` (`:694-698`), `unharvestedCarryoverFitnessFactor` (`:750-782`).
- **Why it matters:** abandoning an oats stand leaves no marker and no next-year fitness haircut.
- **Exact fix:** write a yield-less history row at planting and add oats (or a generic marker).
- **Positive regression:** abandon oats, cross boundary, replant → fitness ≤ 0.94.
- **Negative regression:** harvested oats → no haircut.
- **Re-verified:** still true at `field-history.ts:694-698` and `:750-782`. Oats is in the `sorghum_small_grain` host group (`crop-quality.ts:1612-1623`), while the only markers are `pumpkin` (ungrouped) and `dry_bean` (`sclerotinia`), so an oats successor always gets exactly 1. `withPlantingHistoryQuality` still has no caller anywhere in `src/` (grep: definition only). (source-verified)
- **Improved fix:** first call `withPlantingHistoryQuality` from `applyPlantCompletion` so a yield-less planting row exists at all (no current path writes one), then add `oats` to `UNHARVESTED_HISTORY_MARKERS`. Also fix the two-way marker ternary in `observe-alerts.ts:1063-1066`, which reports any marker other than `unharvested_pumpkin` as `dry_bean`, and the duplicated `pumpkinUnharvested`/`dryBeanUnharvested` booleans in `carry-over.ts:47-61`. Regression: plant oats, never harvest, cross the year boundary → the `unharvested` alert names oats and the next oats planting fitness is 0.94; negative: harvested oats → no marker and fitness 1.

## O-02 — Fractional seed rate on odd acres is rejected (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `registry-work-order-planting.ts:882-905` (requires a safe-integer `seedUnits`),
  `effectivePlantingSeedRate` (`crop-completion.ts:718-734`), `oats.json` (2.5 bu/ac).
- **Why it matters:** 2.5 bu/ac × an odd acreage is x.5 bushels; omitting `seedUnits` makes the default path throw `VALIDATION_ERROR` even though the rate is valid.
- **Exact fix:** round seed units up at the tool boundary (and record the rounding), or accept a fractional seed quantity for bu-based rates.
- **Positive regression:** plant 3 acres of oats with no `seedUnits` → accepted, 8 bu debited.
- **Negative regression:** 10 acres → 25 bu debited.
- **Re-verified:** the guard is current at `registry-work-order-planting.ts:882-905` and `effectivePlantingSeedRate` at `crop-completion.ts:718-734`; the failure is a returned `VALIDATION_ERROR` envelope, not a thrown error. (source-verified)
- **Improved fix:** round only at the tool boundary and persist the rounding in the order's `effectData` (`seedUnits` plus the unrounded target) so settlement can reconcile the debited bushels; reuse the same helper on the replant path (`registry-work-order-planting.ts:757-795`). Leave the transplant path alone: it already derives whole cells (`:866-884`).

## O-03 (Medium -> Low) — Oats has no harvest-window gate

- **Evidence class:** source-verified.
- **Symbols:** `registry-work-order-harvest.ts:326-370`.
- **Why it matters:** the Jul 5–25 window is advisory, so a mature stand can be combined in a later year.
- **Exact fix:** apply the dated-window gate to all `date_range` crops.
- **Positive regression:** harvest after Jul 25 → `OUTSIDE_HARVEST_WINDOW`.
- **Negative regression:** harvest Jul 10 → accepted.
- **Re-grade reason:** the dated-window gate is deliberately limited to `dry_bean`, `sugar_beet` and year-offset crops (`registry-work-order-harvest.ts:326-343`); oats' late harvest is already priced by `daysDelayed`, shatter and moisture (`crop-completion.ts:555-563`, `crop-completion-harvest.ts:576-608`), and the `outside_catalog_window` warning is still raised (`work-order-planning.ts:265-287`). The missing gate is an inconsistency with two crops, not an unpriced omission. (source-verified)

## O-04 (Medium) — Early planting before the optimum is unpriced (scope corrected)

- **Evidence class:** source-verified.
- **Symbols:** `timing-curves.ts:369-374`, `:433-450`; `crop-completion.ts:826-831`.
- **Why it matters:** the calibrated spring-grain curve prices only late tiers; the declared early slope (`timing-curves.ts:67-72`) is unused. Oats can be planted from Mar 20 with no early penalty beyond soil temperature.
- **Exact fix:** add an early tier and apply it.
- **Positive regression:** plant Mar 20 on warm soil → factor < 1.
- **Negative regression:** plant Apr 1–15 → factor 1.
- **Correction:** the declared early slope (`timing-curves.ts:67-72`) is not unused everywhere: zoned planting still calls `plantingDateYieldFactor` (`crop-zones.ts:480`). Only the whole-field settlement path (`crop-completion.ts:826-831`) resolves to the calibrated spring-grain window and skips the early tier. (source-verified)

## O-05 — Final planting day (Apr 30) is later than the catalog window (Apr 25) (Low)

- **Evidence class:** source-verified.
- **Symbols:** `timing-curves.ts:956-971` (`oats: 120`), `oats.json` planting window end Apr 25.
- **Why it matters:** Apr 26–30 planting is outside the catalog window but still insured.
- **Exact fix:** align the dates or document the difference.
- **Positive regression:** Apr 27 planting reports the warning and covered status with an explanation.
- **Negative regression:** Apr 10 planting unchanged.
- **Re-verified:** `FINAL_PLANTING_DAYS.oats = 120` (`timing-curves.ts:956-971`) is Apr 30 while `oats.json:11-21` ends Apr 25; `outsideCatalogWindowWarning` fires but `finalPlantingCoverage` still returns `covered` (`timing-curves.ts:1019-1029`). (source-verified)

## O-06 — Oats shares the spring-grain calibrated optimum (Low)

- **Evidence class:** source-verified.
- **Symbols:** `timing-curves.ts:369-374`, `:424`.
- **Why it matters:** the calibrated optimum is Apr 1–25 for oats and barley, while the oats catalog optimum is Apr 1–15; the late penalty begins at day 122 (May 2), after oats' own final planting day 120.
- **Exact fix:** give oats its own calibrated window keyed to its catalog optimum.
- **Positive regression:** Apr 20 planting for oats is penalized but for barley is not (or both are consistent).
- **Negative regression:** Apr 10 planting unchanged.
- **Re-verified:** `CALIBRATED_PLANTING_WINDOWS.spring_grain` is 91-115 with the first late tier at day 122 (`timing-curves.ts:369-374`), and `calibratedPlantingCropForCrop` maps oats and barley to it (`:424`); `oats.json:22-31` still publishes Apr 1-15. (source-verified)

## O-07 (Low) — Test-weight and moisture risk are only advisory until a lot exists (claim corrected)

- **Evidence class:** source-verified.
- **Symbols:** `drying.ts:905-909`, `grain-handling.json:71-92`.
- **Why it matters:** the 32 lb/bu basis is correct, but low test weight only affects the mycotoxin coefficient; there is no pre-harvest grade warning.
- **Exact fix:** surface projected test weight in field status.
- **Positive regression:** status shows a low-test-weight outlook for stressed oats.
- **Negative regression:** healthy oats show the catalog band.
- **Correction:** test weight is not only a mycotoxin input. The realized value drives `harvestGrade` (`harvest.ts:275-297`) through `harvestGradeForCrop` (`crop-completion-harvest.ts:1274-1354`), and the persisted band caps sample grade at settlement (`crop-quality.ts:2637-2673`). What remains true is the observation gap: the crop guide publishes only the catalog band (`observability.ts:1799`), not a projected pre-harvest grade. (source-verified)

## New findings (enhancement pass)

### NEW-01 — Replant window outlives the final planting day (Medium)

- **Severity:** Medium
- **Evidence:** source-verified.
- **Symbols:** `REPLANT_TRIGGERS.oats` (`timing-curves.ts:535-539`, deadline day 130),
  `FINAL_PLANTING_DAYS.oats = 120` (`timing-curves.ts:956-971`), `finalPlantingCoverage`
  (`timing-curves.ts:1019-1029`), `get_replant_advice` (`observability.ts:2706-2752`).
- **Why it matters:** a thin oats stand can still be flagged `replantRecommended` between day 121 and
  day 130 (Apr 30 - May 10), but any replant in that span is past the final planting date and is
  `void_uninsured` with the 0.7 fitness penalty (`FINAL_PLANTING_VOID_FACTOR`, `timing-curves.ts:1032`).
  `get_replant_advice` reports GDD feasibility only (`replantFeasibleForDay`) and never mentions
  coverage, so following the advice can silently cost 30% of the replant's yield factor.
- **Exact fix:** clamp the replant recommendation deadline to `min(REPLANT_TRIGGERS[crop].deadlineDay, finalPlantingDayForCrop(crop))`, or add `finalPlantingCoverage` to the advice payload and its `replantRecommended` predicate.
- **Positive regression:** on May 5 with a below-threshold stand, advice reports
  `void_uninsured` (not a bare recommendation) and the stand flag is false.
- **Negative regression:** on Apr 20 the same stand reports `covered` and `replantRecommended`
  true, unchanged from today.

## Enhancement pass summary

| Finding | Disposition | Fix assessment |
|---|---|---|
| O-01 | Confirmed (High); scope extended - markers are unreachable for every crop until a planting row is written | Needs improvement (see Improved fix) |
| O-02 | Confirmed (Medium); wording corrected (envelope, not throw) | Needs improvement (persist the rounding) |
| O-03 | Corrected (Medium -> Low) | Valid as written (extend the gate or document the exception) |
| O-04 | Corrected (scope: zoned path still uses the early slope); Medium kept | Valid as written (add an early tier) |
| O-05 | Confirmed (Low) | Valid as written (align dates or document) |
| O-06 | Confirmed (Low) | Valid as written (own calibrated window) |
| O-07 | Corrected (claim: test weight also drives grade); Low kept | Needs improvement (project test weight and grade, not only the mycotoxin coefficient) |
| NEW-01 | New (Medium) | - |
