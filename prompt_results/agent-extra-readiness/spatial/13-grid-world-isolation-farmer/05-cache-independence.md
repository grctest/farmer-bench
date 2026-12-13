# Stage 5 — Cache independence

Question: warm a zone mean in A; does B compute its own value rather than hitting A's entry?

## What the source shows

- Each world owns one `RollupCache` object (`src/farmbench/engine/spatial/grid-tick.ts:305-315`); entries are a per-cache `Map` (`rollup-cache.ts:45-55`).
- The cache key includes `cache.scope` (unique per cache), the `FieldGrid` object identity, field id, geometry, zone id, layer, strip set and version (`rollup-cache.ts:120-155`).
- Different worlds have different cache objects, different scopes and different `FieldGrid` objects, so a lookup in B cannot match an entry stored in A. Even if the same `FieldGrid` were shared, the scope component differs.
- Live readers: `get_grid_status` uses `cachedZoneMean` for zone moisture (`src/farmbench/tools/registry/grid.ts:67-90`); `cachedFieldRollup` has no caller outside tests.

## Verdict

**PASS.** Values are isolated. The only cross-world interaction is invalidation, not values (see `06-dirty-signalling.md`).
