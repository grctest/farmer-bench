# Stage 7 — Live versus diagnostic

Question: does settlement read the live `q_day` raster, not the diagnostic recomputed from stale tick samples?

## What works

- **source-verified** the live close writes `entry.field.qDay` and rolls it up with `qDayRollup` into `qDayByZone`/`fieldQDay` (`grid-tick.ts:1372-1445`), which becomes `state.gridQuality.fields[field.id]` and is read by `zoneCropValues` for NAV (`realism/zone-nav.ts:34-50`) and by `gridQualityFactorFor` for crop quality.
- **source-verified** the diagnostic `qDayForCell` (equal weights) is called only from tests (`tests/unit/engine/p1-spatial-realism.test.ts`, `spatial-nutrients-spray-health.test.ts`); settlement never calls it.
- **source-verified** `lastGridTickStats` is a diagnostic readout of the last tick, not an input to settlement.

## Gaps

- None found for settlement authority: the raster is the source, the helper is not.

## Fix

None (beyond reconciling the helper's defaults, stage 4).
