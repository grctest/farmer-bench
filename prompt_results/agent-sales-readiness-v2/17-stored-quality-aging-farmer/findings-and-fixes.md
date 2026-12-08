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
- **Re-verified:** `crop-completion-harvest.ts:1473-1490` (wet barley only); `store_grain`
  (`storage.ts:1866-2188`) writes only `storageStructureId` plus wet-holding hours
  (`:2171-2175`), never the storage clock; both writers bail at `crop-quality.ts:1322-1329`
  and `market-system.ts:207-213` (source-verified).
- **Correction (scope):** "never age" overstates it. Ordinary stored grain is still shrunk
  every Night by the market pass (`market-system.ts:495-511`, `:561-579`, `:597`) and can be
  regraded by `grainGradeAfterAging` (`markets.ts:1099-1127`, called at
  `market-system.ts:599-607`); what is unreachable is the storage-days ladder
  (`grainGradeAfterStorageDays`). The ladder at `markets.ts:1118-1127` usually no-ops for
  record-less lots because `cumulative` is 0 and the nightly share is tiny.
- **Fix:** stamp `storageQuality: { cropId, storedYearIndex, storedDay, storability }` for every
  harvested grain/oilseed lot (or at least when `store_grain` assigns a structure), deriving
  `storability` from handling profile + harvest moisture, and keep the single-writer guards.
- **Improved fix:** resolve the quantity-writer collision first (see NEW-01). The crop-quality
  general path applies `keep` to quantity/value (`crop-quality.ts:1505-1507`, `:1574-1577`)
  while the market Night pass shrinks the same grain/oilseed lot (`market-system.ts:495-511`,
  `:561-579`, `:597`); the malting/feed branch deliberately skips that write
  (`crop-quality.ts:1480-1504`). Either skip storability-carrying lots in the market shrink
  pass (mirroring the root-lot skip at `market-system.ts:499-507`) or keep the market pass as
  the single quantity authority and let the crop-quality sweep age grade and loss share only.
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
- **Re-verified:** `crop-quality.ts:1499-1503` writes only `grade` and
  `storageQuality.storageLossPct`; the market pass (`market-system.ts:597-620`) re-books
  value as quantity × unit value without a grade haircut (source-verified).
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
- **Re-verified:** `observe-views.ts:825-833, 869` attaches `cropQualityOutlook` only for those
  three cases; `crop-quality.ts:2410-2416` computes elapsed days but the overlay interface
  (`:2386-2398`) exposes no `storedDays`/`projectedGrade` (source-verified).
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
- **Re-verified:** `market-system.ts:207-228` skips storability-owned lots (plus root,
  forage, produce and flowers), and the shrink pass has a second guard at
  `markets.ts:1108-1117` returning the grade unchanged when `storageQuality.storageLossPct`
  is defined (source-verified). Grade is single-written; quantity is not (NEW-01).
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
- **Re-verified:** `dryGrainLot` (`drying.ts:486-499`) and both `dry_batch` writes
  (`storage.ts:950-981`, `:1153-1172`) replace grade/quantity/value but spread the existing
  `storageQuality`, so `storageLossPct` survives drying (source-verified).
- **Fix:** when `grainGradeAfterDrying` improves the grade, reduce `storageLossPct` to the share
  implied by the new grade and moisture, or reset it to 0 with a dated drying stamp.
- **Regression (positive):** dry a high-moisture lot to safe moisture; storageLossPct drops.
- **Regression (negative):** drying a lot already at safe moisture changes nothing.

## Refuted premise

The prompt's "suspected dead seam" is **not** dead: `grainGradeAfterDrying` has live callers in
`storage.ts:960/1165` and `drying.ts:491/1778`, and `advanceStoredCropQuality` is called nightly
at `agronomy.ts:2139`. Recorded as refuted rather than as a finding.

## New findings (enhancement pass)

## NEW-01 Double quantity shrink for grain/oilseed lots carrying a storability record (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/crop-quality.ts:1505-1507`, `:1574-1577` (general path scales
  quantity and value by `keep`) versus `src/farmbench/engine/market-system.ts:495-511`,
  `:561-579`, `:597` (market Night pass shrinks every bushel grain and oilseed lot). The
  malting/feed branch comment at `crop-quality.ts:1480-1482` states bushel shrink is "already
  charged once by the Night grain-shrink pass".
- **Why it matters:** oilseed lots receive a storability record at harvest
  (`crop-quality.ts:1014-1052`), so they take the crop-quality shrink; the same lot is also
  shrunk by the market pass because it is an oilseed lot with moisture
  (`market-system.ts:498`, `:508-511`). Two writers reduce quantity and value for the same lot
  on the same Night with different formulas, over-charging the loss and leaving two
  authorities. Grain lots that carry storability and are not malting/feed (for example a wet
  barley lot graded `high moisture`) hit the same path.
- **Fix:** pick one quantity authority. Either skip storability-carrying lots in the market
  shrink pass (mirroring the root-lot skip at `market-system.ts:499-507`), or make
  `advanceStoredCropQuality` age only grade and `storageLossPct` for bushel/pound grain as the
  malting/feed branch already does.
- **Regression (positive):** hold one oilseed lot with a storability record through one Night;
  the quantity reduction equals exactly one loss formula (assert against each formula).
- **Regression (negative):** a root lot (market pass skips it) and a record-less grain lot
  (crop-quality sweep skips it) each keep exactly one shrink writer.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| F17-1 | Confirmed at High; scope corrected: ordinary grain never enters the storage-days ladder, though the market pass still shrinks and can regrade it. Fix improved to resolve the quantity-writer collision. |
| F17-2 | Confirmed Low; re-verified at `crop-quality.ts:1499-1503`. |
| F17-3 | Confirmed Medium; re-verified at `observe-views.ts:825-833, 869` and `crop-quality.ts:2386-2398, 2410-2416`. |
| F17-4 | Confirmed Low; second single-writer guard found at `markets.ts:1108-1117`. |
| F17-5 | Confirmed Low; re-verified at `drying.ts:486-499` and `storage.ts:950-981, 1153-1172`. |
| NEW-01 | New Medium: double quantity shrink for storability-carrying grain/oilseed lots. |

Counts: 4 confirmed, 1 corrected, 0 invalidated, 1 new. No finding was superseded and no
runtime probe was run.
