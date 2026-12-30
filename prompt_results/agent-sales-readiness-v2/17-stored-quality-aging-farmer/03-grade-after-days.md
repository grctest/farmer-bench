# 03 — Grade after days: is the regrade written onto the sellable lot?

## Function and live callers

`src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays` is a pure
grade ladder:

- `US No. 1`: `US No. 2` at 60 effective days, `US No. 3` at 120, `sample` at 240
- `US No. 2`: `US No. 3` at 120, `sample` at 240
- `US No. 3`: `sample` at 180
- `malting`: `feed` at 180, `sample` at 365
- `feed`: `sample` at 365
- `storage_sensitive` crops multiply days by 1.5 (corn, barley, soybean,
  `corn_early`, oats, winter wheat — `catalog/crops.ts#isStorageSensitiveCrop`)

It is **not** a dead helper. Live callers:

- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` — grain
  malting/feed branch (line ~1595) and generic grain branch (line ~1643).
- `src/farmbench/engine/market-system.ts#ageStoredGrainGradesNight` (line 268)
  — the nightly pass for ordinary bushel grain.
- `src/farmbench/engine/market-system.ts` also uses
  `grainGradeAfterAging` (line 726) for the storage-loss-derived fallback,
  but it early-returns when the lot carries a `storageLossPct` record.

The returned grade is written directly to the lot (`grade: nextGrade`) and
that lot object is what the sale tools read. Confirmed by the arithmetic
probe:

```json
"corn_day_0": "US No. 1", "corn_day_40": "US No. 2",
"corn_day_80": "US No. 3", "corn_day_160": "sample"
```

## Reaches the sellable lot

- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` reads the
  persisted `lot.grade` into `saleableLots[].grade` and prices through
  `spotQuoteForLot` → `effectiveGradeForLot` → `settledLotPriceCents`.
- Nothing in the sale path re-reads the original harvest grade; the persisted
  lot grade is authoritative (see [06-settlement-coupling.md](06-settlement-coupling.md)).

## Gaps

- The ladder is computed inside the engine and is not exposed by any read
  tool. There is no `daysToNextGrade`/`projectedGrade` field in
  `sales.saleableLots`, `storage.lots`, `get_storage_status` or
  `get_quality_schedule`; an agent must discover the thresholds by watching
  the grade change (see [01-orientation.md](01-orientation.md)).
- The `high moisture` grade is deliberately not part of the ladder
  (`grainGradeAfterStorageDays('high moisture', n)` returns `'high moisture'`
  unchanged), so a wet lot that is never dried does not age into a
  `sample` label even after months in storage. This is a coverage gap if the
  mechanic is meant to punish wet holding.
- The regrade runs in two places (`advanceStoredCropQuality` and
  `ageStoredGrainGradesNight`) selected by whether a `storability` record
  exists. If a future writer stamps `storability` on ordinary grain, the two
  sweeps could diverge; today the guard prevents double-aging.

## Fix

Expose the ladder as a read-only table (`grainGradeAfterStorageDays` evaluated
for 0/60/120/180/240/365 days) from
`src/farmbench/tools/registry/quotes.ts#get_quality_schedule`, and add a
`daysStored` / `projectedGrade` field to the saleable lot row built in
`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`.

