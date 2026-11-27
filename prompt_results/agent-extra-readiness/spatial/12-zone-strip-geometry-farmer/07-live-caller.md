# 7 — Live caller

The strip builder is live in Night close and in the grid status tool; zone means reach the agent through the tool rather than the close path.

- `[SOURCE]` `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks:700-723` calls `zoneStripsForField(entry.field, input.fieldAcres, input.zones)` to build cached per-zone cell lists, then `qDayRollup` over the closed `qDay` values (`:779-788`). `applyGridTickToState:861-865` calls `closeNightChunks` for cropped fields at Night.
- `[SOURCE]` `src/farmbench/tools/registry/grid.ts#liveGridSummary:56-67` calls `zoneStripsForField(entry.field, field.acres, zones)` and `cachedZoneMean(...)` for each zone's moisture. Persisted strip/delta geometry reappears via `persistence/grid-snapshots.ts#getGridStatus:127-153` (layer + dirty chunk ids).
- `[SOURCE]` `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean:133-156` is the live reader; its cache key is `scope|field|zone|layer|v<version>` (`:117-125`), and `notifyZoneCommits` (`scheduler/index.ts:1012`) plus grid-tick `markRollupDirty` (`:665`) invalidate it. `[PROBE]` prompt-13 probe confirmed two worlds carry distinct scopes and version bumps are isolated.
- `[PROBE]` `bun test tests/unit/engine/grid-tick-wiring.test.ts` passed 17/17; the 70/30 strip probe shows the live builder's geometry.

**Works:** no dead-strip-builder seam; both Night close and the public tool use it. **Broken for an agent:** the strip objects are discarded by the tool, and empty strips can throw through `cachedZoneMean` (stage 5). **Fix:** return strips/counts in the tool payload and guard empty zones.
