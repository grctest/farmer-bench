# Stage 6 — Field quality and NAV

Question: change one zone's quality — does field quality and total NAV move by the correctly weighted amount in the same seeded run?

## Source-verified aggregation

- **Field quality:** `grid-tick.ts#closeNightChunks:788` calls `qDayRollup`; `:871-877` writes `state.gridQuality.fields[fieldId] = { qDay: closed.fieldQDay, qDayByZone: closed.qDayByZone, ... }`.
- **Crop completion:** `src/farmbench/engine/crop-completion.ts:1297,1503` calls `grid-tick.ts#gridQualityFactorFor:189-202`, which reads that state and returns a clamped factor — so field quality reaches yield/harvest settlement.
- **NAV:** `zone-nav.ts#zoneCropValues:53-67` multiplies each zone's crop value by its `qDayByZone`; `scoring.ts#cropAssetValues:1103` feeds `computeNav`. The field-level `qDay` also enters `scoring` through crop completion's realized yield, not through a separate direct multiplier.

## Runtime probe [runtime-probed]

`state2.ts`: Night close on a 1 m cropped field wrote `gridQuality.fields['F-001']` with `qDayByZone {Z-01: 1}` and `fieldQDay 1`; `gridQualityFactorFor` returned 1. `pure.ts` showed acreage weighting: a 10-acre zone at 0.3/1 cells changed field quality by 0.035 when those cells were counted. `nav.ts` did not produce a measurable NAV delta (stage 5 limitation), so the weighted **NAV** movement is source-verified, not runtime-probed.

## What is broken

The zone-quality factor that prices NAV is not exposed by any tool (F2), and within-zone cell dilution (F1) means a burned patch cannot move field quality by its true worked-area weight.

## Fix

Expose quality in the read surface and pass worked masks into `qDayRollup`; add a seeded tool-driven test that changes one zone's quality and asserts both field quality and growing-crop NAV deltas.
