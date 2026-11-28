# Stage 7 — Live versus diagnostic

The suspected seam — "night settlement reads the diagnostic, not the closed raster" — is **absent**. `[SOURCE][RUNTIME]`

## Live

`state.gridQuality.fields[fieldId] = {qDay: closed.fieldQDay, qDayByZone: closed.qDayByZone, yearIndex, day, checksum}` (`grid-tick.ts:871-877`). `gridQualityFactorFor:189-202` reads that seam (default `1` when absent), and `src/farmbench/engine/crop-completion.ts:1297,1503` applies it to stand valuation/yield. `[SOURCE]`

## Diagnostic

`src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell:1164-1190` has callers only in `tests/unit/engine/spatial-nutrients-spray-health.test.ts:435` and `tests/unit/engine/p1-spatial-realism.test.ts:277,296`. `[SOURCE][ARTIFACT]` It is never invoked from `grid-tick.ts`, `agronomy.ts`, `scoring.ts`, or any tool.

## Verdict

PASS for the lens. The only open item is hygiene (F3, Low): `lat.md/spatial-internals.md#Cell nutrient and spray health:61` describes `qDayForCell` as *the* blend, which could mislead a future change into wiring equal weights into settlement. Relabel it a diagnostic oracle or delegate it to `closeDayCell`.
