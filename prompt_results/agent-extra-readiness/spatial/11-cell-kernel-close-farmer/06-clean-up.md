# Stage 6 — Clean-up

**Question:** are running accumulators and tick weights zeroed after the close so the next day cannot
double-count?

Design anchor: `lat.md/spatial-realism.md#Grid truth` — "six running-day accumulators closed to
`q_day` at Night only".

## What works (source-verified)

- `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks` zeroes, for every closed cell, all six
  `field.runningDayQ[channel]` arrays, `tickWeight`, `tickWeightThermal`, `thermalUnweighted` and
  `thermalCount` (`:1460-1469`), immediately after writing `qDay` (`:1438`). The day's `waterEtMm`
  and `waterPrecipMm` diagnostics are reset too (`:1504-1505`).
- The chunk's dirty bit is cleared after its cells are walked (`:1471`), so the same cells are not
  closed twice at the same Night.
- Before accumulation, `updateDirtyChunks` zeroes the **local** per-tick scratch `running` and
  `weight` at the start of each cell (`:1134-1143`), so a previous cell's sample cannot leak into
  the next cell. The per-cell arrays are then incremented once per tick (`:1200-1220`).
- Fallow/uncropped fields get a full `.fill(0)` of all running arrays, weights and thermal arrays,
  plus `dirty.clearAll()` (`:1755-1765`). Historical HIGH-2 from the e2e spec is resolved.
- Per-cell scratch for the receipt (`runningWater`, `runningWeight`) is overwritten from the
  per-cell arrays on each visited cell (`:1419-1429`), so no stale value carries across cells.

## What is broken or missing

- No live double-count path found in source. Two boundary notes (not defects):
  - Clean chunks keep whatever zeroed values they had; the invariant "all accumulators zero after
    Night" holds because every chunk is zeroed when it closes and clean chunks were already zero.
  - No-sample dirty chunks are `continue`d (`:1432`) **before** the zeroing block, so their arrays
    are left as-is rather than reset. Since a no-sample chunk has all-zero weights/sums by
    construction, this is equivalent; a future producer that marks dirty with nonzero stale arrays
    would carry them forward. Fix (defensive, Low): zero those cells and keep `qDay` unchanged
    before `continue`.
- **not-re-probed:** no second-day double-count runtime check was run.

## Fix

Optional defensive hardening at `grid-tick.ts#closeNightChunks:1432` (zero the no-sample cell's
accumulators before `continue`). Otherwise no change needed.

**Evidence:** source-verified (`closeNightChunks:1438-1472`, `updateDirtyChunks:1134-1143,1200-1220`,
fallow branch `:1755-1765`).
