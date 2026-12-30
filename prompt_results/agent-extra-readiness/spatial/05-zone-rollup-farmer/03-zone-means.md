# 03 — Zone means

## Scope

Drive `qDayRollup`; are zone means weighted by worked area or acreage rather
than a plain arithmetic mean of cells?

## What works

- `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup` (1216) computes each zone mean as the arithmetic mean of its cells (empty zones default to neutral 1), then returns a **field** mean weighted by `zoneAcres` — not the average of zone means.
- The live Night close `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks` (1333) builds `cellsByZone` from `zoneStripsForField` cell indices and `zoneAcres` from `zone.acres`, calls `qDayRollup` at line 1489, and writes `qDay` + `qDayByZone` into `state.gridQuality.fields[field.id]`.
- Zone strips are allocated proportionally to acreage (`grid-tick.ts#zoneStripsForField`): probe 3's 36/4 ac split produced 145,600 vs 16,200 burn-summary cells (9× ≈ 36/4).
- Probe 2 with 90 ac @ 0.2 and 10 ac @ 1.0 returns `field = 0.28`, which matches the acreage weighting and is not the arithmetic mean (0.60). The small high-quality zone does not dominate.

## What is broken or missing

- `qDayRollup` itself is not cached; it recomputes every Night from the cells, which is fine for correctness. The separate rollup cache (`rollupCache`) is used by reader `zoneMean` calls, not by `qDayRollup`.
- A zone with zero strip cells closes at neutral 1 and still contributes its acreage weight to the field mean; this is the documented empty-input behaviour, not a bug.

## Evidence

- `probes/probe-02-rollup-weighted.seed1.out` — 0.28 vs 0.60.
- `probes/probe-03-live-zone-nav.seed1.out` — live `qDayByZone` written at Night close; cell counts track acreage.
- Source: `spatial-nutrients-spray-health.ts#qDayRollup`; `grid-tick.ts#closeNightChunks` → `applyGridTickToState` → `agronomy.ts:2467`.

## Fix

None required for weighting correctness. If the reader path is to stay in sync with the Night close, document that `qDayRollup` is intentionally uncached and the `rollupCache` memo applies only to `zoneMean` layer readers.

