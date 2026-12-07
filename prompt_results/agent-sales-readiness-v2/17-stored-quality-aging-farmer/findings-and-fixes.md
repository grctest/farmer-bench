# Findings and fixes — stored-quality-aging farmer

Evidence classes: source-verified unless noted. No runtime probe was run.

## F17-1 Storage clock is missing for ordinary dry grain (High)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/crop-completion-harvest.ts:1470-1490` (storage quality
  stamped only for wet barley), `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay`
  (specialty/oilseed only), `src/farmbench/tools/registry/storage.ts#store_grain`
  (assigns structure, no `storedYearIndex/storedDay`), consumed by
  `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality:1322-1329` and
  `src/farmbench/engine/market-system.ts#ageStoredGrainGradesNight:207-213`.
- **Why it matters:** both nightly grade-ageing writers bail out when `storageQuality` (or its
  storage clock) is absent. Ordinary dry corn/soybean/wheat lots never age, so the storage
  risk the docs promise is invisible for the majority of grain. Storage-sensitive crops can
  also dodge their ×1.5 aging entirely.
- **Fix:** stamp `storageQuality: { cropId, storedYearIndex, storedDay, storability }` for every
  harvested grain/oilseed lot (or at least when `store_grain` assigns a structure), deriving
  `storability` from handling profile + harvest moisture, and keep the single-writer guards.
- **Regression (positive):** store dry US No.1 corn, advance 130 days, expect grade US No.3 and
  a reduced quantity/value.
- **Regression (negative):** sell the same lot on the day of harvest; grade stays US No.1 and
  no shrink is posted.

## F17-2 Malting/feed branch does not re-price the lot (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/crop-quality.ts:1483-1504` vs the general path
  `1505-1588`.
- **Why it matters:** on a malting/feed downgrade only `grade` and `storageLossPct` change;
  quantity and `valueCents` are untouched. NAV keeps the pre-downgrade book value until the
  next market shrink pass, so the loss is not posted once by the storage writer.
- **Fix:** apply the same `keep`-scaled quantity/value update, or explicitly hand the value
  write to the market pass and remove the duplicate grade write.
- **Regression (positive):** malting lot downgraded to feed after 180 days posts both the grade
  and the matching value reduction.
- **Regression (negative):** a lot younger than 180 days keeps its malting grade and value.

## F17-3 Observation omits stored days and projected grade for grain (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/observe-views.ts:825-869`,
  `src/farmbench/engine/crop-quality.ts#cropQualitySaleOverlay:2400-2477`.
- **Why it matters:** the agent sees grade and moisture but not elapsed storage days or the
  expected next grade, so it cannot decide when to sell or dry from the observation alone.
  `cropQualityOutlook` covers only potato, sugar beet and barley germination.
- **Fix:** add `storedDays` and `projectedGrade` (from `grainGradeAfterStorageDays`) to the
  sales slice for every grain/oilseed lot, and point `enablingTool` at `manage_storage` when the
  lot is above safe moisture.
- **Regression (positive):** a 70-day-old US No.1 corn lot reports storedDays 70 and
  projectedGrade US No.2.
- **Regression (negative):** a fresh lot reports storedDays 0 and the same grade.

## F17-4 Two Night authorities regrade the same grain (Low)

- **Evidence class:** source-verified.
- **Where:** `crop-quality.ts:1487/1513` and `market-system.ts:232/599-620`.
- **Why it matters:** `advanceStoredCropQuality` and the market Night pass both call the grade
  ladder. The single-writer skips (`market-system.ts:207-223`) prevent a same-tick double
  regrade, but the split makes it easy for a future edit to double-shrink a lot.
- **Fix:** document the ownership boundary in one place (or have the market pass delegate to
  the crop-quality writer) and add an invariant that a lot's grade is written by one authority
  per ordinal.
- **Regression (positive):** one Night tick regrades a lot exactly once (lastMarketGradeAgeOrdinal
  equals the ordinal).
- **Regression (negative):** a second tick on the same ordinal changes nothing.

## F17-5 Drying does not clear accumulated storage loss (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/storage.ts:956-967, 1153-1172`.
- **Why it matters:** drying restores grade but leaves `storageQuality.storageLossPct`, so the
  lot keeps a loss share the dryer was supposed to remedy; downstream loss reads stay stale.
- **Fix:** when `grainGradeAfterDrying` improves the grade, reduce `storageLossPct` to the share
  implied by the new grade and moisture, or reset it to 0 with a dated drying stamp.
- **Regression (positive):** dry a high-moisture lot to safe moisture; storageLossPct drops.
- **Regression (negative):** drying a lot already at safe moisture changes nothing.

## Refuted premise

The prompt's "suspected dead seam" is **not** dead: `grainGradeAfterDrying` has live callers in
`storage.ts:960/1165` and `drying.ts:491/1778`, and `advanceStoredCropQuality` is called nightly
at `agronomy.ts:2139`. Recorded as refuted rather than as a finding.
