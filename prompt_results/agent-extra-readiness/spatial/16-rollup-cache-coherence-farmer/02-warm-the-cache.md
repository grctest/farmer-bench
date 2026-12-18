# Stage 2 — Warm the cache

**Question.** Reading a zone mean through the cached entry point — does it miss once and
then hit at the current version?

## What works (source-verified)

- `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean:153-170` builds its
  key with `zoneKeyFor(cache, field, zoneId, layer, cache.version, strips)` (`:125-145`).
  The key carries `cache.scope`, per-object `gridIdentityFor(field)` (`:111-117`),
  `${grid.fieldId}:${rows}x${cols}@${cellM}`, zone id, layer, the strip signature and
  `v${version}`. A hit requires `hit.version === cache.version` (`:162`).
- On a miss it calls `zoneMean(field, layer, strips)` once, stores
  `{ value, version }`, and increments `misses` (`:166-169`); on a hit it increments
  `hits` and returns the stored value (`:163-165`).
- `src/farmbench/engine/spatial/layers.ts#zoneMean:249-271` is the recompute source; empty
  strips return the neutral `1` (`:269`).
- Live warm path: `dispatcher.ts#invokeTool:1537-1556` supplies `context.rollupCache` →
  `tools/registry/grid.ts#get_grid_status.invoke:145` → `liveGridSummary:69-80` calls
  `cachedZoneMean(cache, entry.field, 'moistureMm', zone.id, strips[zone.id])`. A second
  `get_grid_status` call at the same version hits.
- The documented contract is confirmed by the committed unit probe (not executed here):
  `tests/unit/parallel-rollup-cache.test.ts:52-64` asserts `misses=1`, `hits=0` then
  `hits=1`.

## Gaps

- **Only `moistureMm` is warmed by any live reader.** The prompt's instruction to warm a
  zone mean with `get_field_status` cannot be followed: `get_field_status` never calls
  `cachedZoneMean` (see [01-orientation.md](01-orientation.md)). The warm entry point is
  `get_grid_status`, and it warms a moisture mean, not a quality mean.
- **The miss→hit is not observable to the agent.** `rollupCacheStats` returns `hits` and
  `misses` (`rollup-cache.ts:88-104`), but `get_grid_status` publishes only
  `cache.version` and `cache.bumps` (`grid.ts:122-126`). An agent cannot tell whether its
  read was a miss or a hit, so "miss once then hit" is unverifiable through the public
  tool surface.
- The repo-level `globalRollupCache` (`rollup-cache.ts:202`) is a distinct fallback cache
  used only when a tick has no explicit world (`grid-tick.ts:1855`). Session reads never
  touch it; the warm/hit evidence belongs to the session cache.

## Fix

- Expose `hits`, `misses`, `entries` and `lastBumpReason` in `grid.ts#liveGridSummary.cache`
  (and in the new `get_field_status.spatialQuality` block from stage 1) so an agent can
  observe the first miss and subsequent hit.
- If the intent is a quality mean, add an explicit quality layer to the grid tool's
  cached reads (currently `cachedFieldRollup` is dead — see
  [05-field-quality.md](05-field-quality.md)) or relabel the existing readout as a
  moisture memo.

**Evidence labels:** source-verified (`rollup-cache.ts#cachedZoneMean`, `grid.ts:69-80,
122-126`); committed-artifact (`tests/unit/parallel-rollup-cache.test.ts:52-64`).
Runtime not re-probed.
