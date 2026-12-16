# Stage 3 — Grade after days

**Question:** check `grainGradeAfterStorageDays`; is the regrade written onto the
sellable lot?

## What the source shows

- `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays(grade, days,
  storageSensitive)` downgrades `US No. 1` at 60/120/240 days to `US No. 2`,
  `US No. 3`, `sample`; `US No. 2` at 120/240; `US No. 3` at 180; `malting` to
  `feed` at 180 and `sample` at 365; storage-sensitive lots age 1.5×.
- Callers: `advanceStoredCropQuality` (in-place writes to `lot.grade`), and
  `market-system.ts#ageStoredGrainGradesNight` (also writes `lot.grade` with the
  ordinal stamp).
- Sale outlets read the persisted grade through
  `src/farmbench/engine/drying.ts#effectiveGradeForLot` and
  `market-sale-paths.ts#settledLotPriceCents`.

## Verdict

**Works.** The regrade is persisted on the lot and consumed by settlement.
The double-writer issue is in stage 2.

## Evidence

Source-verified: `engine/crop-quality.ts#grainGradeAfterStorageDays`,
`#advanceStoredCropQuality`, `engine/market-system.ts#ageStoredGrainGradesNight`.
