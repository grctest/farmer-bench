# Stage 2 — Nightly aging

**Question:** trace `advanceStoredCropQuality` and the `agronomy.ts` nightly call;
does storage quality actually change each day?

## What the source shows

- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality(lots, clock, structures)`
  is called from `src/farmbench/engine/agronomy.ts` only when
  `context.completedClock.phase === 'night'` (line ~2196). It:
  - decays flower lots by vase life and cooler condition,
  - computes a monthly loss curve for root/produce lots,
  - regrades malting/feed grain in place and records `storageLossPct`,
  - shrinks quantities and drops zero-quantity lots (documented as the single nightly shrink writer).
- `src/farmbench/engine/market-system.ts#ageStoredGrainGradesNight` is also
  called at Night (`createMarketSystem`, line ~750). It regrades `bu` lots with a
  `storageQuality` record and no `storability` stamp, using
  `grainGradeAfterStorageDays`, and stamps `lastMarketGradeAgeOrdinal`.

## Verdict

**Works with a real overlap risk (F1, Medium).** Two independent Night sweeps
can regrade the same bushel lot: agronomy runs before markets in tick order, and
neither sweep's stamp is checked by the other (`advanceStoredCropQuality` does not
read or write `lastMarketGradeAgeOrdinal`). Only lots carrying `storability` are
excluded from the market sweep. A malting/feed lot without a storability stamp
can therefore be aged twice in one night.

## Evidence

Source-verified: `engine/agronomy.ts` (Night call),
`engine/crop-quality.ts#advanceStoredCropQuality`,
`engine/market-system.ts#ageStoredGrainGradesNight`.
