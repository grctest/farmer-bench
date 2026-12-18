# Stage 5 — Field quality

**Question.** Does the changed zone mean flow into the acres-weighted field rollup?

## What works (source-verified)

- `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedFieldRollup:177-194` is the
  documented acres-weighted memo: each zone goes through `cachedZoneMean` (`:187-189`) and
  the means are combined by `src/farmbench/engine/spatial/layers.ts#fieldRollup:277-293`
  (`:190-193`).
- The **live** acres-weighted rollup is
  `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup:1203-1227`: per-zone
  arithmetic mean of cell `q_day` (`:1213-1218`), then acres-weighted field mean
  (`:1219-1225`), defaulting empty inputs to 1. `qDayForCell:1169-1195` is the geometric
  channel blend that feeds it.
- Live caller chain:
  `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks:1326-1513` reads
  `entry.field.qDay[cellIndex]` per zone (`:1473-1481`) and calls
  `qDayRollup({ cellsByZone, zoneAcres })` (`:1482`), returning `qDayByZone` and `fieldQDay`
  (`:1507-1509`). `applyGridTickToState` writes them into `state.gridQuality.fields[fieldId]`
  at `:1733-1740`. `src/farmbench/engine/spatial/grid-tick.ts#gridQualityFactorFor:274-287`
  is the canonical reader.

## Gaps

- **`cachedFieldRollup` has no live caller.** A repo-wide grep finds only its definition
  (`rollup-cache.ts:177`) and a call in `tests/unit/parallel-rollup-cache.test.ts:97,108`.
  No engine or tool calls it; the documented "cached acres-weighted field rollup" is dead
  production code. `fieldRollup` itself is likewise only reached from `cachedFieldRollup`
  and tests.
- **The changed zone mean does not flow into the field rollup.** The memoized zone mean is
  only `moistureMm` in `grid.ts:72-79`; the quality rollup recomputes directly from live
  `qDay` bytes, bypassing the cache entirely. A stale memo cannot mask a quality change in
  the rollup — but equally, the memo provides no coherence guarantee for it. The prompt's
  central seam ("invalidation keeps field quality honest") is therefore advisory-only.
- **No reader is labelled as bypassing the cache.** `closeNightChunks` and
  `gridQualityFactorFor` read rasters / `state.gridQuality` directly with no `bypassesCache`
  marker, so an agent or maintainer cannot tell from the readout which aggregate is live.
- `zoneMean` returns neutral `1` for empty strips (`layers.ts:269`); for `moistureMm` that
  displays 1 mm for a zone with no cells rather than a clear "not available".

## Fix

- Either route the Night quality aggregate through
  `cachedFieldRollup(cache, field, <quality layer>, zones)` so the memo actually feeds
  field quality (and is covered by the version bump), or remove `cachedFieldRollup` from
  the public surface and amend `lat.md/spatial-realism.md:35-37` to say the cache is a
  moisture-only observability memo.
- Label quality readouts with their authority, e.g. `qualitySource: 'direct qDayRollup'
  (bypasses rollup cache)` in `get_grid_status.lod`, matching the dashboard's existing
  `qualitySource` field (`src/_elysia/app/src/sessions/observation.ts:5076-5095`).

**Evidence labels:** source-verified (`rollup-cache.ts#cachedFieldRollup`,
`grid-tick.ts:1473-1482`, `spatial-nutrients-spray-health.ts#qDayRollup`); committed-artifact
(`ux_playwright/.../16-rollup-cache-coherence-farmer.e2e.ts:143-151` marks the
bypass-labelling gap). Runtime not re-probed.
