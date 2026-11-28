# Stage 3 — Grade after days

Design intent: `grainGradeAfterStorageDays` must be live and its regrade written onto the sellable lot.

Current source: defined at `engine/crop-quality.ts:1863`; live callers at `crop-quality.ts:1198,1224` (inside `advanceStoredCropQuality`) and `market-system.ts:129` (inside `ageStoredGrainGradesNight`). Both write `lot.grade`. The persisted grade feeds `effectiveGradeForLot` (`drying.ts:803-831`) → `spotQuoteForLot` (`markets.ts:742`) → `settledLotPriceCents` (`market-sale-paths.ts:205-290`) → cash. `daysInStorage` is computed in `market-system.ts:113-129` from `storedYearIndex`/`storedDay`.

Verdict: **works.** The prior "unobserved nightly mutation" suspicion is false; the regrade is on the settlement path. [source-verified]
