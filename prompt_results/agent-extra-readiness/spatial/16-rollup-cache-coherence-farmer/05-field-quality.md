# Stage 5 — Field quality

**Question:** does the changed zone mean flow into the acres-weighted field
rollup?

## What the design says

- `lat.md/spatial-internals.md#Cell kernels`: Night closes `q_day = prod Q_c^s_c`
  per cell with `DEFAULT_SENSITIVITIES` (summing to one), a zero-GDD fallback,
  and a neutral 1 for a cell with no samples.
- `lat.md/engine-support.md#Zones and spatial readers`: `zoneCropValues` values
  zone crops and `zoneMiss` falls back to the field stand.

## What the code does

- `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks` (line 1333)
  closes dirty chunks with `closeDayCell`, then collects each zone's cell list
  and calls `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup`
  (line 1216, live caller `grid-tick.ts:1489`).
- `qDayRollup` computes a per-zone arithmetic mean of cell `qDay` and an
  acres-weighted field mean (`weightedQualitySum / totalZoneAcres`). It does
  **not** read `RollupCache`; the quality path is independent of the memo.
- `applyGridTickToState` writes the result to
  `state.gridQuality.fields[fieldId]`, which is the seam read by scoring
  (`gridQualityFactorFor`, `zoneCropValues`).
- `cachedFieldRollup` (`rollup-cache.ts:227`) implements the cached
  acres-weighted rollup, but has **zero live callers** (tests only).

## Evidence

- Probe 2: `qDayRollup({Z-01: [0.2,0.2,0.2], Z-02: [1,1,1]}, {Z-01: 90, Z-02: 10})`
  returns `field: 0.28` — acreage-weighted, not the 0.60 arithmetic mean — and
  returns `0.28` again after the cache is poisoned, proving the quality rollup
  is cache-independent. `cachedFieldRollup` matches a manual weighted mean
  (`20`).
- Probe 3: after the forced dirty day, the acres-weighted `qDay` moved
  `0.974833 → 0.969782`, and the per-zone means matched the single-zone
  weightings (`Z-01: 0.974833`, `Z-02: 0.974833`).
- `get_grid_status` surfaces the settled quality under
  `liveGrid.lod.fieldQDay` and `liveGrid.lod.qDayByZone`
  (`src/farmbench/tools/registry/grid.ts`).

## Verdict for this stage

**Working, but not via the rollup cache.** Zone means do flow into the
acres-weighted field quality, and the field quality reaches scoring; the cache
is simply not part of that path. `cachedFieldRollup` is dead code.

## Fix

- Either wire `cachedFieldRollup` into the field-quality readout (if a cached
  quality rollup is intended) or remove it from the public surface and adjust
  `lat.md/spatial-realism.md#Parallel determinism and caching` to stop claiming
  the cached field rollup is part of this chain.
- Surface `qDayByZone` in `get_field_status` so the agent can read quality
  where it inspects a field, not only through `get_grid_status`.

## Implementation status (2027-01-01)

**Fixed (observability).** `cachedFieldRollup` and `cachedZoneQDayMean` are
live readers and `get_field_status` / zone readers publish `qDay`; the engine
`qDayRollup` path stays cache-independent by design (F1, F2, F5). Evidence:
probe 2, probe 3, `rollup-cache-coherence.test.ts`.
