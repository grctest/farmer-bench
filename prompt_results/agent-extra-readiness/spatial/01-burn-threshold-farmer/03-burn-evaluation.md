# Stage 3 — Burn evaluation

Question: with a half-covered, over-rate pass, do per-cell burns fire at the same severity as the scalar path, or get mean-diluted?

## What works

- **source-verified** `burnFactorsForSoil` (spatial-nutrients-spray-health.ts:250-297) is a pure
  function of one cell's soil N/P/K and the crop's total demand: N burns above 1.4x demand at
  slope 0.25 to floor 0.3; P and K burn above 25x with a 1500 kg/ha soil floor at slope 0.05 to
  floor 0.7. Every cell is evaluated independently.
- **source-verified** the grid kernel calls it per cell with that cell's raster pools
  (`spatial/kernels.ts:129-140`), and the scalar path calls it with the field's whole-field soil
  (`crop-nutrients.ts:284-294`). Same function, same magnitudes.
- **source-verified** spray damage is per cell: `sprayDepositCell` then
  `damage01 = min(SPRAY_DAMAGE_CAP, prior + spray.damage)` per cell
  (`grid-tick.ts:1088-1102`).

## Gaps

- The burn *receipt* is per zone (worst factor, burned/floor cell counts) but a per-cell over-rate pass on a half field cannot be compared to the legacy scalar result through any agent-visible output (stage 1).

## Fix

- Expose the burn receipt per zone (stage 8) so a half-field probe is observable.
