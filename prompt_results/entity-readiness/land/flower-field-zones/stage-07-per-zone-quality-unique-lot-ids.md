# Stage 7 - Per-zone quality and unique lot IDs

**Stage question:** Does each cut mint a lot id encoding field, zone and cut number, is the florist grade derived from that zone's persisted quality, and can a cull from one zone be sold as another zone's grade a?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Lot id = `L-<field>-<zone>-<crop>-Y<year>-cut<cutNumber>` | `src/farmbench/engine/crop-zones.ts#harvestZone` (1395-1396) | source-verified | confirmed |
| Cut number comes from the persisted per-zone cycle + 1 | `#harvestZone` (1288-1300); `src/farmbench/engine/phenology.ts#flowerCutCycleForYear` (314-328) | source-verified | confirmed |
| Grade is derived from persisted stand quality, infection, hail, frost, water stress, delay and heat days | `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`, `#evaluateFlowerQuality`; `harvestZone` (1333-1352) | source-verified | confirmed |
| Grade ladder and discounts are the canonical flower set | `flower-contract.ts#FLOWER_GRADES`; `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` | source-verified | confirmed |
| The immutable grade/quality snapshot rides the lot, so later sale cannot regrade | `harvestZone` (1310-1330, 1409-1430); `flower-contract.ts` (80) | source-verified | confirmed |
| A cut appends one zone history row | `#harvestZone` (1441-1460); `#appendZoneHistory` (1504-1522) | source-verified | confirmed |
| No caller can forge the lot id or grade: ids are minted in the engine and grade comes from the overlay | `harvestZone` (1395-1396, 1333-1352); `crop-zone-commit.ts` (1096-1100) | source-verified | confirmed |

## Trace

Stand quality → `harvestQualityOverlay` → `flowerHarvestGrade` → `harvestZone` mints `-cutN` id with `cutNumber`, `zoneId`, `fieldId`, grade and `storageQuality.flowerQuality` → inventory lot → sale reads the snapshot.

## Gaps

- None source-verified. The legacy F-07 caveat ("cut lot ids omit the cut ordinal") is resolved: the id carries `-cutN`.
