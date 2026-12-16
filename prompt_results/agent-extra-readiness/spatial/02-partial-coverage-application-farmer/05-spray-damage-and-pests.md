# Stage 5 — Spray damage and pests

Question: does `sprayDamageForDeposit` burn only the over-sprayed zone, and does pest pressure move to neighbouring zones rather than vanish?

## What works

- **source-verified** `sprayDamageForDeposit` is called by the crop spray path
  (`crop-operations.ts:1157-1170`) with the applied rate, label max, prior damage and large-weed
  penalty; damage accrues only when the over-rate trigger or penalty applies.
- **source-verified** per-cell spray damage is local in the grid kernel
  (`grid-tick.ts:1088-1102`: `damage01 = min(cap, prior + spray.damage)` per cell).
- **source-verified** `spreadPestZoneToZone` (spatial-nutrients-spray-health.ts:1233-1252) is
  called by `crop-zone-commit.ts#applySpilloverProducer` for each ordered zone pair with a
  deterministic draw and wind alignment, and the result is written back to zone pest/disease
  levels (`:1730-1790`).

## Gaps

- **Spillover only adds.** `spreadPestZoneToZone` raises `toPressure` but never lowers
  `fromPressure`, and `applySpilloverProducer` iterates all zone pairs without consuming the
  source. Total pest pressure therefore grows every pass (bounded by [0,1] per zone and a 0.05
  hazard), so pressure "spreads" rather than "moves".
- Wind alignment is hard-coded to `0.5` in the producer (`crop-zone-commit.ts:1755,1765`), so real wind direction does not affect spillover.

## Fix

- Subtract the transferred amount from the source (conserving total pressure), and pass the field's actual wind alignment from weather.

## Evidence

source-verified.
