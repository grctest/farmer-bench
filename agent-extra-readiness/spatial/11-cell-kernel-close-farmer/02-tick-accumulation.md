# Stage 2 — Tick accumulation

## Question

Do M/A/E/N ticks feed all six channels and the unweighted thermal fallback arrays per cell?

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell kernels` (line 11) says `accumulateQualityTick` collects per-channel GDD-weighted quality samples and `closeDayCell` closes them at Night with a zero-GDD fallback to the unweighted thermal mean. The kernel's own comment (`kernels.ts:227-238`) requires `running.thermalUnweighted` and `weight.thermalCount` to ride alongside the six canonical channels specifically so a frozen day can still produce a finite `q_day`. `lat.md/spatial-realism.md#Grid truth` (line 15) fixes the dirty-chunk cadence; `lat.md/simulation.md#Tick ordering` (lines 15–17) fixes the system order.

## What works

- `accumulateQualityTick` (`kernels.ts:239-260`) writes all six channels plus `thermalUnweighted`, and increments `weight.plain`, `weight.thermal` and `weight.thermalCount`. Probe B's four zero-GDD samples produced `{water:4, nutrient:4, thermal:0, thermalUnweighted:3.2, pest:4, physical:4, management:4}` and `{plain:4, thermal:0, thermalCount:4}` — exactly the documented shape.
- The live path calls it once per dirty cell (`grid-tick.ts:497-505`) and writes the results into `entry.field.runningDayQ.*`, `tickWeight`, `tickWeightThermal`, `thermalUnweighted` and `thermalCount` (`506-526`).
- Accumulation genuinely persists across phases **when the grid geometry is stable**: with cellM 1 (200×809 m), probe E observed `tickWeight[0]` at 1 → 2 → 3 and `thermalCount[0]` at 1 → 2 → 3 across morning/afternoon/evening, then a close over 52 dirty chunks.

## What is broken or missing for an AI agent

- **Four of six channels are constants in the live tick.** `updateDirtyChunks` passes `waterQuality: 1`, `thermalQuality: 1`, `pestQuality: 1`, `managementQuality: 1` on every cell (`grid-tick.ts:498-504`). Only `nutrientQuality` (from `nutrientCellTick`) and `physicalQuality` (`1 - 0.5 * hailSwath01`) are computed. The four inert weights total 0.70 of `DEFAULT_SENSITIVITIES`, so the documented six-channel product is effectively a two-channel product in production.
- **Thermal is doubly inert.** `thermalQuality` is hard-coded 1, so whether GDD is 0 or positive the thermal channel mean is 1; the fallback arrays are populated correctly but carry no real thermal signal (probe E: `fieldQDay` 1 on every closed night at cellM 1).
- **At the default cellM 10 the arrays are wiped before Night.** `ensureFieldGrid` (`grid-tick.ts:299-318`) compares allocated cells against `floor(ceil(w)*ceil(h)/cellM²)`. For F-001 (200 m × 809 m) that is 1618, while `createGridRef` allocates `ceil(200/10)*ceil(809/10) = 20*81 = 1620`. The mismatch reallocates on every tick (probe D: entry `NEW` each phase, `tickWeight[0]` reset to 1 each phase), so M/A/E samples never survive to the close.
- Night itself does not accumulate (correctly); it closes. The observed phase sequence is M/A/E sample → N close.

## Fix

1. Fix the geometry check in `ensureFieldGrid` (`src/farmbench/engine/spatial/grid-tick.ts:299-318`): compute expected cells with the same formula as `createGridRef` — `Math.ceil(widthM / cellM) * Math.ceil(lengthM / cellM)` — and also compare `cols`, `rows`, `widthM`, `lengthM` and `cellM` before reusing an entry. Add a regression test that ticks 4 phases on a 200×809 m field and asserts `tickWeight[0]` reaches 3 before Night.
2. Replace the four constants at `grid-tick.ts:498-504` with real per-cell samples from existing rasters: moisture/water-stress for `waterQuality`, cell GDD (already computed at `480-486`) for `thermalQuality`, `weedSeedbank01`/`damage01` for `pestQuality`, and an explicit management-pass raster for `managementQuality`. Add an in-tick assertion that at least four channels have non-degenerate distributions.
3. Expose the per-channel means in `GridFieldStats` so a probe can see which channels actually varied.

## Evidence citations

`src/farmbench/engine/spatial/kernels.ts#accumulateQualityTick:239-260`; `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks:385-533` (samples `497-526`), `#ensureFieldGrid:286-349` (guard `299-318`); `src/farmbench/engine/spatial/grid.ts#createGridRef:45-79`; `src/farmbench/engine/spatial/layers.ts#allocFieldGrid:97-129`; `--seed 1` probe B `zeroGddAccumulation`; probe D `geometryMismatch: true`, `entryIdentityPerTick: ["NEW","NEW","NEW","NEW"]`; probe E `perPhase[].plain0: 1→2→3`.
