# Stage 2 - Nightly aging: `advanceStoredCropQuality` in the season loop

## What the loop needs

Stored quality must change once per stored day, every day, inside the real Night tick - not from a dead helper.

## Source trace

- `src/farmbench/engine/agronomy.ts:2148-2155`: in the agronomy system's Night pass, `inventory = advanceStoredCropQuality(state.inventory, completedClock, state.structures)`, and `agronomy.ts:2211-2212` writes it back into state. The pass is part of `createAgronomySystem`'s field walk in the standard system set (`src/farmbench/engine/systems.ts#createStandardSystems`).
- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (line 1218) branches by handling class:
  - flowers: vase-life decay, grade and quantity/value reduction;
  - forage: storage-band loss, sample/US No. 2 regrade;
  - produce: holding profile loss and grade;
  - grain/storability lots: monthly loss from storability and cellar/ventilation conditions, then `grainGradeAfterStorageDays` regrades in place; the malting/feed branch (lines 1483-1504) regrades without a value write-down, the general branch (1505+) writes loss and shrink.
- A second Night writer exists in `src/farmbench/engine/market-system.ts`: the grain shrink sweep calls `grainGradeAfterAging` (line 714-727) and then `ageStoredGrainGradesNight` (line 761, function at 219-266). The partition is by `storageQuality.storability` presence and `lastMarketGradeAgeOrdinal`.

## What works

The aging sweep is genuinely wired into the Night tick and mutates lot grade, quantity and value. It is not a dead helper.

## What is broken or missing

Three grade writers run in the same Night pass with a subtle partition (F-17-03): `advanceStoredCropQuality`, `grainGradeAfterAging`, and `ageStoredGrainGradesNight`. `grainGradeAfterAging` returns the grade unchanged whenever `storageQuality.storageLossPct` is defined (`markets.ts:1201-1206`), so for a lot with a storage record but no `storability` record the ladder aging is effectively handed to `ageStoredGrainGradesNight` - correct today, but with no invariant pinning the partition.

## Fix

Add a state invariant asserting exactly one writer owns each stored lot's grade per tick (e.g. a persisted `gradeAgedOrdinal` written by the owner), as `lastMarketGradeAgeOrdinal` already does for one path.
