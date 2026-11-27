# 5 — Zero-row neutrality

A squeezed zone correctly contributes zero strip cells, but two reader functions throw on empty strips instead of defaulting neutrally.

- `[SOURCE]` `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField:360-363` returns `[]` for a zone with zero allocated rows. `[PROBE]` zones `0.01/99.99` acres → `Z0: []`, `Z9: [{startRow:0, rows:809}]`.
- `[SOURCE]` `src/farmbench/engine/spatial/layers.ts#zoneMean:185-207` throws `RangeError('zone covers no grid cells')` when `count === 0` (`:205-207`); `#fieldRollup:215-231` requires non-empty aligned arrays and positive acres. `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean:133-156` delegates to `zoneMean` with no empty-strip guard. `src/farmbench/tools/registry/grid.ts:52-67` calls `cachedZoneMean` for **every** zone with `strips[zone.id] ?? []`.
- `[PROBE]` Both `zoneMean(field,'moistureMm',[])` and `cachedZoneMean(cache, field, 'moistureMm','Z0',[])` threw `zone covers no grid cells`. But `qDayRollup({cellsByZone:{EMPTY:[],Z1:[1,0.5]}, zoneAcres:{EMPTY:20,Z1:80}})` returned `{byZone:{EMPTY:1, Z1:0.75}, field:0.8}` — the empty zone is neutral there.
- `[SOURCE]` `lat.md/spatial-internals.md#Cell addressing and hashing` and `#Cell nutrient and spray health:61` describe neutral empty behavior for rollups; `lat.md/spatial-realism.md#Field zones:13` says a zero-row zone contributes no cells, which is true for strips but not for `zoneMean`.

**Works:** strip-level zero-row behavior and `qDayRollup` neutrality. **Broken for an agent:** a realistic squeezed zone can make `get_grid_status` throw because the tool feeds `[]` into `cachedZoneMean` — a live observability failure, not just a helper quirk. **Fix:** in `zoneMean`, return `1` (neutral mean) for empty strips, or skip empty zones in `liveGridSummary:57-68` and `cachedFieldRollup:173-175`; add a regression test calling `get_grid_status` on a field with a zero-row zone.
