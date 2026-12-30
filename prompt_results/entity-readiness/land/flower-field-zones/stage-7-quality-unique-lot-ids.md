# Stage 7 — Per-zone quality and unique lot IDs

**Verdict for this stage: Fully functional (source-verified).**

## What is verified

| Check | Result | Evidence |
|---|---|---|
| Lot id encodes field, zone and cut | pass | `crop-zones.ts#harvestZone` (line 1310): `lotId = L-${fieldId}-${zoneId}-${cropId}-Y${yearIndex}-cut${cutNumber}` (cut suffix only for flowers; `cutNumber` also carried on the lot) |
| Grade derived from the zone's own persisted stem quality | pass | `crop-zone-commit.ts` line 1388: `harvestQualityOverlay({ cropId, stand: zone.cropStand, field, ... })` per zone; `harvestZone` requires `flowerGrade` and `flowerQuality` or throws `FLOWER_QUALITY_MISSING` |
| Per-zone cut number stored with the lot | pass | `ZoneCommodityLot` (crop-zones.ts line 1205) has `zoneId`, `fieldId`, `cutNumber`; the inventory record copies `zoneId` and `cutNumber` (`crop-zone-commit.ts` ~1645) |
| Grade snapshot cannot be regraded by caller | pass | `persistedFlowerSaleGrade` is the single flower-grade authority (`src/farmbench/tools/registry/market-channels.ts` ~line 160); `directSaleEffectiveGrade` prefers the persisted snapshot; a lot whose cooler failed is forced to `cull` |
| A cull in one zone cannot be sold as grade A from another | pass | sale grade reads the lot's persisted snapshot/tags; lot lookup is by id; a zone-2 grade cannot be attached to a zone-1 lot without editing persisted state (invariants reject) |
| Duplicate lot id rejected | pass | `invariants.ts` id-uniqueness sweep includes `inventory` (line 1462 `{ name: 'inventory lot', ids: (state) => state.inventory.map((l) => l.id) }`) |
| History row per cut with grade/cut/zone | pass | `harvestZone` calls `appendZoneHistory` per cut, and `mirrorHarvestZoneHistories` records per-zone history |
| Flower grade ladder is the canonical one | pass | `GRADE_DISCOUNTS` via `flower-contract.ts#FLOWER_GRADES`; `evaluateFlowerQuality` / `flowerHarvestGrade` from `flower-quality.ts` |

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|---|
| Unique per-zone lot + grade | `get_inventory`, `get_zone_detail` (partial) | yes | commit-time | state-derived grade | lot grade in `get_inventory`, `FLOWER_CUT_STATUS` alert | sale uses persisted grade | yes, 4 cuts per zone |

## Trace

- Quality: `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` → `evaluateFlowerQuality` / `flowerHarvestGrade` (`flower-quality.ts`), using the zone's `cumulativeQuality`, disease, frost, heat (`floweringHeatGroup`), delay.
- Lot mint: `harvestZone` builds `ZoneCommodityLot` and commits it in `crop-zone-commit.ts` (inventory append at ~1645).
- Sale: `market-channels.ts` resolves `persistedFlowerSaleGrade`; `sell_spot`/direct channels ignore caller grade.
- Invariant: `invariants.ts` unique ids + `assertStorageQuality` (`invariants-sensing-marketing-water.ts` line 170).
- Evidence class: source-verified.

## Observability note

The zone's cut count and grade are only surfaced through the `FLOWER_CUT_STATUS`
briefing alert (`src/farmbench/engine/zone-observability.ts` line 754) and
`get_inventory`; they are not in `get_zone_detail`, `get_field_status` or the
`buildObservation` zone projection (FFZ-04).
