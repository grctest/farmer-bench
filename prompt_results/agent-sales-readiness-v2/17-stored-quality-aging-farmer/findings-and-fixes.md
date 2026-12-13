# Findings and fixes - stored-quality aging

Severity: **High** = wrong money or blocked loop; **Medium** = mechanic does not do what the lens/score expects; **Low** = auditability/consistency. Evidence is source-level with live-caller chains; no runtime probe was run (rerun rules).

## F-17-01 - Medium - Drying cannot recover storage-aged grades

**Evidence.** `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` line 2765 returns early for any grade other than `high moisture`. Callers: `drying.ts:856`, `storage.ts:1312/1587`, `automation-effects.ts:503/559`, `drying.ts:2212`. Drying resets the aging clock and loss share (`storage.ts:1325-1336`, `drying.ts:819-834`) but never raises US No. 2/3/feed/sample back to US No. 1.

**Impact.** The audit lens "storability loss regrades grain and drying should recover sale price" is only half true: drying a late-aged lot costs cash and fuel, shrinks bushels, and recovers no grade. An agent following the apparent intent loses money.

**Fix.** Add a bounded reconditioning path for aged lots (or document that aged grades are irreversible and label the estimate accordingly). Publish `projectedGradeAfterDrying` in `manage_storage`'s estimate.

## F-17-02 - Medium - Observation hides stored days, loss share and expected degradation for grain

**Evidence.** Storage rows publish grade/risk but grain gets no `storedDays` or `storageLossPct`; only root lots do (`src/farmbench/engine/observe.ts:421-457`, `observe-views-slices.ts:182-191`). The helpers `grainGradeAfterStorageDays`/`advanceStoredCropQuality` are not projected.

**Impact.** The agent cannot plan a sale date from the observation; the core storage decision is made blind.

**Fix.** Add `storedDays`, `storageLossPct`, `projectedGrade30/60/120` to stored grain rows and saleable lots.

## F-17-03 - Medium - Three Night grade writers with no invariant pinning the partition

**Evidence.** `src/farmbench/engine/agronomy.ts:2150` -> `advanceStoredCropQuality` (`crop-quality.ts:1218`, regrades at 1487/1513); `src/farmbench/engine/market-system.ts:714-727` -> `grainGradeAfterAging` (`markets.ts:1188-1216`, returns unchanged when `storageQuality.storageLossPct` is defined at 1201-1206); `market-system.ts:761` -> `ageStoredGrainGradesNight` (`market-system.ts:219-266`, skips `storability` lots).

**Impact.** Correctness depends on three implicit guards staying aligned. A future change to any guard can double-age or freeze a lot, and no invariant or test pins "exactly one writer per lot per tick". Also, `lastMarketGradeAgeOrdinal` records only one path, so the applied aging is hard to audit.

**Fix.** Add a per-lot `lastGradeAge {ordinal, fromGrade, toGrade, source}` and an invariant asserted in `src/farmbench/engine/state/invariants.ts` that it advances at most once per tick.

## F-17-04 - Low - Malting/feed lots regrade without a value write-down, so NAV lags

**Evidence.** `src/farmbench/engine/crop-quality.ts:1483-1504` (malting/feed branch) returns a lot with `grade` and `storageLossPct` changed but `valueCents`/`quantity` untouched, while the general branch at 1505-1517 applies `keep` to both. NAV reads `valueCents` (`src/farmbench/engine/scoring.ts#computeNav`).

**Impact.** A malting lot aged to feed keeps its old book value on the balance sheet even though the sale quote has dropped; the score overstates the farm until the sale.

**Fix.** Apply the same value write-down in the malting/feed branch.

## F-17-05 - Low - No combined hold/dry/sell decision surface

**Evidence.** `manage_storage action=estimate` (`src/farmbench/tools/registry/storage.ts:2094`, `estimateDrying` at 2202) reports drying cost/capacity; the wet alternative is in `rankHaulDestinations` (`logistics.ts:443-537`). Neither compares the two, and the drying estimate omits the post-dry grade.

**Impact.** The timing decision (Stage 7) must be assembled by the agent from two tools, and the most important term - post-dry grade - is absent.

**Fix.** Add a `compare` action returning dry vs sell vs hold net cents from shared helpers.
