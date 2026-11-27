# 3 — Key isolation

Rasters are keyed `seed::fieldId` inside each world, so equal seeds in different worlds cannot collide.

- `[SOURCE]` `src/farmbench/engine/spatial/grid-tick.ts#storeKey:280-283` = `` `${seed}::${fieldId}` ``; `#gridEntryFor:441-448` and `#ensureFieldGrid:386-398` resolve through `resolveStore(world)` — the passed world's `Map`, not the global one. `#gridLiveChecksum:209-230` sorts keys within the resolved store and hashes live bytes via `hashCells`.
- `[PROBE]` Both worlds were populated with `seed:'1'`, `fieldId:'F-001'` (same key string); `gridEntryFor('1','F-001',worldA) !== gridEntryFor('1','F-001',worldB)` returned `true` — two distinct `GridFieldEntry` objects under identical keys in different maps. Initial `gridLiveChecksum(worldA) === gridLiveChecksum(worldB)` was `true` because both rasters were identically seeded.
- `[SOURCE]` `lat.md/spatial-realism.md#Grid truth:19` and `lat.md/spatial-internals.md#Cell addressing and hashing:17-21` describe the stable key and cell addressing; the probe confirms the map-level isolation.

**Works:** no cross-world key collision; equal seeds produce equal (not shared) rasters. **Broken for an agent:** `get_grid_status` shows `grid` geometry and a checksum but no `seed`/world scope in its row, so equal-seed worlds are indistinguishable in tool output. **Fix:** include `seed`, `worldScope`, and `storeKey` in `get_grid_status` rows.
