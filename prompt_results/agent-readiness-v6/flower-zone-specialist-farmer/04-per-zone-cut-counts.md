# 96 Stage 4 — Per-zone cut counts

| Gate | Evidence |
|---|---|
| Exposed | Zone-scoped `harvest_field` → `planHarvestFanout` (`zone-fanout.ts:276`; caller `registry-work-order-harvest.ts:666-782`). |
| Executed | `harvestZone` (`crop-zones.ts:974-1199`): ready gate shared with whole-field (`isZoneHarvestReady:700-711` → `flowerStandHarvestReady`), PHI gate (`:1011-1015`), flower cycle normalized per year (`flowerCutCycleForYear:1017-1028`), `cutNumber = cutsThisYear+1` (`:1029-1039`) with exhaustion refusal. Non-final cut resets stand (planted, GDD 0, quality 1) keeping the zone counter (`:1164-1187`); final cut → fallow. |
| Counts | Each zone returns integer bunch quantity via `harvestToInventory` rounding (`harvest.ts:846-852`) and a `cutNumber` on the returned lot (`crop-zones.ts:1139-1144`). **But** the persisted inventory lot drops `cutNumber`/`zoneId` at commit (ZO-A) — counts survive only in the lot-id suffix and stand counter. |
| Rollup | `fieldRollupCropId` heterogeneous → `null` (`crop-zones.ts:1253-1266`); `legacyToolGuard` → `MIXED_FIELD_USE_ZONE_TOOL` (`:1287-1291`). Distinct zone stands are not collapsed. |

**Stage verdict: Partial** — counting/settlement live; persistence of zone+cut provenance fails (ZO-A).
