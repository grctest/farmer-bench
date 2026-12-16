# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = provenance/evidence debt.

## F1 (Medium) — Two Night sweeps can age the same grain lot

- **Where:** `src/farmbench/engine/agronomy.ts` (Night call to
  `advanceStoredCropQuality`) and
  `src/farmbench/engine/market-system.ts#ageStoredGrainGradesNight` (called at
  line ~750). The only separation is
  `quality.storability !== undefined` in the market sweep; agronomy does not
  check or write `lastMarketGradeAgeOrdinal`.
- **Observed:** for a bushel lot with a `storageQuality` record but no
  `storability` stamp, agronomy regrades it and records loss, then the market
  sweep regrades the already-lowered grade again from `storedDay`, stamping the
  ordinal. A malting lot could fall two bands in one night (e.g., malting →
  feed → sample), and the second pass is not visible in the first sweep's record.
- **Fix:** make one sweep authoritative: either have `advanceStoredCropQuality`
  write `lastMarketGradeAgeOrdinal` and have `ageStoredGrainGradesNight` skip
  stamped lots, or remove the grade branch from `advanceStoredCropQuality` for
  bushel grain and leave it to the market sweep. Add a unit test with one lot and
  assert the grade drops exactly one band per night.

## F2 (Low) — Drying does not undo storage-aged grades

- **Where:** `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying`.
- **Observed:** it only regrades `high moisture`; a lot aged to `US No. 2` stays
  there after drying, which is physically defensible but not explained to the
  agent.
- **Fix:** publish the bound in `get_storage_status`/drying preview ("drying
  recovers moisture grade only").

## F3 (Low) — No committed timing comparison

- **Where:** `docs/reference/scripted-year-baseline.json` lens set.
- **Observed:** early vs. aged vs. dried-late cash gaps are source-derived but unrecorded.
- **Fix:** add a deterministic fixture that stores one lot, sells a sibling early, ages the lot, dries it, and asserts the three settled amounts.

## Non-findings (checked, no defect)

- `advanceStoredCropQuality` is wired into the Night agronomy pass and mutates lots.
- `grainGradeAfterStorageDays` writes the lot grade read by settlement.
- Drying has live callers and changes grade, moisture and the aging clock.
- Storage, drying and sale tools are all dispatched.
- The elevator and spot paths price the persisted regraded grade, not the harvest label.
