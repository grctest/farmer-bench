# 8 — Evidence and settlement

Geometry was runtime-proven at helper level; a full-seed strip-to-NAV trace was not run, and the zero-row observability failure is reproducible.

- `[PROBE]` Evidence collected: 70/30 → 566/243 rows, 40/100 → 323 rows + 486 headland rows, 0.01/99.99 → `[]`/809 rows, empty `zoneMean`/`cachedZoneMean` throws, neutral `qDayRollup`, and `crop-zones.test.ts` 12/12 + `grid-tick-wiring.test.ts` 17/17.
- `[PROBE]` Not run: a 365-day `--seed 1` season with deliberately uneven zone acreage inspected through `get_grid_status` across `end_phase` calls; the seeded realism field has one full-field zone, so the "probe" evidence is helper-level plus source tracing, not a full-season tool trace. Labeled accordingly.
- `[SOURCE]` `lat.md/spatial-realism.md#Field zones:13` and `lat.md/spatial-internals.md#Cell addressing and hashing:19-21` are consistent with the implementation for strip geometry and hashing; the only contradiction is "zero-row zone neutral in roll-ups" vs `zoneMean`'s throw.
- `[SOURCE]` `lat.md/engine-support.md#Zones and spatial readers:67-73` promises zone strips feed spatial readers and rollups; they do, via `cachedZoneMean`, which is exactly where empty strips fail.

**Works:** proportional, headland-safe, overlap-free strips on a live path. **Broken for an agent:** a squeezed zone can break the grid read tool, and strip geometry is invisible in its briefing. **Fix:** guard empty zones in `zoneMean`/`liveGridSummary`, publish strip telemetry in `get_grid_status`, and add a seeded multi-zone geometry probe through public tools.
