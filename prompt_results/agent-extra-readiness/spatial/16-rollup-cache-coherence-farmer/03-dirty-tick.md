# Stage 3 — Dirty tick

**Question.** Force a cell-quality change and a real tick: does the cache version bump and
do old entries clear?

## What works (source-verified)

- `src/farmbench/engine/spatial/parallel/rollup-cache.ts#markRollupDirty:79-85` increments
  `version`, increments `bumps`, sets `lastBumpReason`, and calls `entries.clear()`. Its
  docstring (`:74-78`) states the invalidation is memo-only and never touches engine math.
- `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState:1580-1864` gates the
  bump at tick end:
  ```
  1853  if (rasterChanged) {
  1854    markRollupDirty(options.world?.rollupCache ?? globalRollupCache,
  1855      `tick:${clock.phase}:${clock.day}`);
  1856  }
  ```
  `rasterChanged` is set when cell kernels actually run on dirty chunks (`:1711`, `:1831`)
  or when non-Night zone-commit deltas land (`:1818-1830`). This matches current
  `lat.md/spatial-realism.md:37`.
- Real Night quality changes do bump: `closeNightChunks:1326-1513` writes `qDay` for dirty
  chunks (`:1433-1438`) using `closeDayCell`, and the Night branch runs the kernel slice
  first (`:1711`), so a dirty Night tick sets `rasterChanged` and bumps.
- A second, independent invalidation path exists on D/E commits:
  `src/farmbench/engine/scheduler/index.ts:1182` calls
  `rollup-cache.ts#notifyZoneCommits:210-214`, which bumps every live cache with reason
  `zone-commits:N` (`:212-213`).

## Gaps

- **Night zone-commit deltas write rasters without setting `rasterChanged`.** In the Night
  branch, `drainZoneCommitDeltas` + `applyZoneCommitDeltas` run with `markDirty: false` and
  the returned `changed` is ignored (`grid-tick.ts:1697-1707`; helper at `:511-595` returns
  `changed` at `:594`). Touched chunks are only re-marked for the *next* day
  (`:1782-1786`), and the bump at `:1853` is gated on `rasterChanged`, which this path never
  sets. In practice the scheduler's `notifyZoneCommits` usually bumps the same tick, so the
  window is narrow; today only `moistureMm` is memoized and zone deltas do not touch
  moisture, so the stale value is latent, not observable. Still, the published guarantee
  "every dirty tick bumps" is not true for this write path.
- **Broadcast over-invalidation.** `notifyZoneCommits` iterates `liveRollupCaches()`
  (`rollup-cache.ts:60-67`) and bumps *all* live session caches
  (`rollup-cache.ts:213`), so a commit in one run bumps another run's memo. Values stay
  correct, but bump telemetry and hit rates are polluted across concurrent providers.
- **Global fallbacks remain cross-run.** The unscoped pending-delta map
  (`grid-tick.ts:414-428`) is drained by every world (`:475-481`), and the module-global
  `lastStats` (`:322`) is written on every tick even for world-scoped calls (`:1859-1860`).

## Fix

- In `grid-tick.ts#applyGridTickToState`, capture the return of the Night
  `applyZoneCommitDeltas` call (`:1699-1707`) and set `rasterChanged = true` when it is
  true, so the version bump at `:1853` covers every raster write.
- Thread the committing session's cache (or world) into
  `scheduler/index.ts:1182` → `rollup-cache.ts#notifyZoneCommits`, instead of broadcasting
  to every `WeakRef`-tracked cache.
- Keep the raster-change gating documented in `lat.md/spatial-realism.md` in sync with
  the Night-delta fix.

**Evidence labels:** source-verified (`rollup-cache.ts#markRollupDirty`,
`grid-tick.ts:1697-1707,1853-1858`, `scheduler/index.ts:1182`). Runtime not re-probed.
