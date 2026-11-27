# 2 — Plan fanout

`planPlantFanout` and `planHarvestFanout` enumerate every requested zone exactly once and mark skipped zones with explicit codes.

- `[SOURCE]` `src/farmbench/engine/zone-fanout.ts#planPlantFanout:141-187` maps over `targetIds` (no dedup beyond caller), looks up each zone, and calls `validateZonePlant` per zone; missing zones yield `ZONE_NOT_FOUND`, validation errors yield the error code. `#planHarvestFanout:190-245` maps `targetIds` and returns `ZONE_NOT_MATURE`, `ZONE_FAILED`, or `ZONE_PHI_BLOCKED` per zone. `#parseZoneScope:35-90` resolves `scope:'all'`, `zoneId`, `zones[]`, `zone_ids[]`; whole-field mode returns all zone ids.
- `[PROBE]` With `[Z-01, NOPE]`: plant lines `[{Z-01,ok:true},{NOPE,ok:false,ZONE_NOT_FOUND}]`; harvest lines `[{Z-01,ok:false,ZONE_NOT_MATURE},{NOPE,ok:false,ZONE_NOT_FOUND}]`; every target id appeared once (`noDuplicateIds:true`), the real zone was covered, and `parseZoneScope(zones,{scope:'all'})` returned `['Z-01']`, unknown id produced `ZONE_NOT_FOUND`.
- `[SOURCE]` Live callers: `src/farmbench/tools/registry-work-order-planting.ts:1400` (`planPlantFanout`), `registry-work-order-harvest.ts:593` (`planHarvestFanout`); both are public tool modules, not tests.

**Works:** plans are complete, ordered, and skip-coded. **Broken for an agent:** `planPlantFanout` does not itself deduplicate a caller's repeated ids (it maps one line per entry); the dedup happens in `parseZoneScope:77` via `new Set(ids)`. **Fix:** dedup defensively inside both planners or assert uniqueness at the tool boundary; publish `zoneResults` in every fanout tool response (already done for plant/harvest).
