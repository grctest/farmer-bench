# Stage 3 — Mycotoxin risk

**Question:** find live callers of `mycotoxinRiskIndex`; does wet holding raise a
risk that reaches grading?

## What the source shows

- `src/farmbench/engine/drying.ts#mycotoxinRiskIndex(moisture, grainTempC,
  storageHours, context)` computes a bounded 0-100 index from wetness above 14%,
  warmth above 10 °C and storage hours, with catalog-derived mould coefficients
  and aeration equilibrium able to lower (never raise) moisture; field DON is a
  floor.
- Live callers: `effectiveGradeForLot` (line ~1469:
  `risk >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD ? 'sample' : grade`),
  `bin-entry.ts#binDustFireRisk`, the Night co-storage stamp
  (`applyCoStoredRiskIndexesNight`), `storage-logistics` status and the
  observation slices.
- `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` is 50. A wet-held lot above it settles at
  sample grade at every grain outlet, including the elevator and spot paths.

## Verdict

**Works.** Wet holding raises a persisted risk that reaches grading and price.
Nuance: the *observation* index (from `observe-views-slices`) can be computed with
a provisional 20 °C bin temperature when none is recorded, while settlement reads
`lotBinTemperatureC(lot)`; the two can differ (F1).

## Evidence

Source-verified: `engine/drying.ts#mycotoxinRiskIndex`,
`#effectiveGradeForLot`, `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`, `engine/bin-entry.ts`.
