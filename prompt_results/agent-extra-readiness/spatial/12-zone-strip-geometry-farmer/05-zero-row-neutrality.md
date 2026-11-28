# Stage 5 — Zero-row neutrality

The Night rollup is neutral for a squeezed zone, but the live spatial reader is not — this is the High finding. `[SOURCE][RUNTIME]`

## Source

`grid-tick.ts#zoneStripsForField:360-363` returns `[]` for a zone with zero allocated rows. `closeNightChunks:779-793` feeds `qDayRollup`, which sets an empty zone's mean to `1` (`spatial-nutrients-spray-health.ts:1208-1212`). But `src/farmbench/engine/spatial/layers.ts#zoneMean:205-207` throws `RangeError('zone covers no grid cells')` on an empty strip array, `rollup-cache.ts#cachedZoneMean:153` calls it unguarded, and `tools/registry/grid.ts#liveGridSummary:57-68` calls `cachedZoneMean` for every zone.

## `--seed 1` probe [RUNTIME]

Zones `0.01/99.99` acres → `Z0: []`; `zoneMean(field,'moistureMm',[])` threw `zone covers no grid cells`; `qDayRollup({EMPTY:[], Z1:[1,0.5]})` returned `{EMPTY:1, Z1:0.75}`, field `0.875`.

## Verdict

HIGH (F1) — a tiny zone is neutral in settlement but fatal to `get_grid_status`. Fix: make `zoneMean` return `1` for empty strips, or skip empty zones in `liveGridSummary`/`cachedFieldRollup`, and add a regression test.
