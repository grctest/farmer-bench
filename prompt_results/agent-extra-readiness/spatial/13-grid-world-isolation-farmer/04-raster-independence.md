# 4 — Raster independence

Mutating one world's raster changes only that world's live checksum.

- `[PROBE]` Two worlds seeded identically had equal `gridLiveChecksum` before mutation. After `eA.field.layers['moistureMm'][0] = 99` in world A: `aChanged:true` (checksum changed), `cUnchanged:true` (world B checksum byte-identical). This is a direct runtime demonstration of raster isolation.
- `[SOURCE]` `src/farmbench/engine/spatial/grid-tick.ts#gridLiveChecksum:209-230` hashes live bytes per entry (`hashCells`), not the cached `entry.checksum`, so a dropped or foreign write shows immediately. `#markRollupDirty:665-668` and `#refreshChecksum:451-458` operate on the entry in the resolved store only.
- `[SOURCE]` `src/farmbench/runner/session-commit.ts#sessionSpatialTelemetry:49-59` reports the session world's `gridLiveChecksum` to operator telemetry; `get_grid_status` (`tools/registry/grid.ts:72`) exposes the entry's cached `checksum` in `liveGrid` when a world is attached.
- `[PROBE]` `bun scripts/bench/parallel-bench.ts --seed 1 --ticks 2 --workers 0,1,2,4` reported `determinism 0/1/2/4/8 identical: true (hash a5888f60)` — a separate, bench-level consistency signal.

**Works:** raster truth is per-world and observable via checksums. **Broken for an agent:** `get_grid_status` omits `seed`/scope (stage 3) and live checksum unless context is attached, so an agent cannot prove independence itself. **Fix:** expose `liveChecksum` and the owning scope in the tool payload unconditionally for grid-enabled sessions.
