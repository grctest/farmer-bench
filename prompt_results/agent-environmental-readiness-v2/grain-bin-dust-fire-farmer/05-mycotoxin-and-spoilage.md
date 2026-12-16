# Stage 5 — Mycotoxin and spoilage

Question: does damp grain really spoil and dock?

## What works

- **source-verified** `src/farmbench/engine/drying.ts#wetBinSpoilageBu(quantity,
  hours, ratePerHour)` prices spoilage from stored hours, is called by the Night storage pass
  (`drying.ts:684`, `:2227`) and by the wet-holding clock advance, and the affected bushels
  are deducted from the lot.
- **source-verified** `mycotoxinRiskIndex` feeds `effectiveGradeForLot`, so a warm wet lot
  grades `sample` at every grain outlet at the published `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`
  (50).
- **source-verified** aeration can lower the index (equilibrium moisture rewrites the lot's
  moisture copy), and drying resets the loss share and aging clock.

## Gaps

- The dry path can only reduce moisture; the `MAX_DRYING_AIR_TEMP_C` ceiling and per-crop shares mean heat damage is possible, but the prompt for the ambient-humidity audit notes `dryer.airTemperatureC` is never written, so the ceiling is not exercised here either.
- Spoilage is charged per night but the lot's grade is not regraded down until the index crosses the sample threshold.

## Fix

- Regrade (not just grade at sale) when spoilage removes bushels, so the package and the lot agree.
