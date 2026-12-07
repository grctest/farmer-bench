# Stages 6–7: Bunch/stem units and per-zone quality/unique lot IDs

## Stage 6: Bunch/stem units and the no-bushel-fallback rule

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Flower detection | `crop-zones.ts:1033` `isFlower = isFlowerCropId(stand.cropId)` | source-verified |
| No delay spoilage | `crop-zones.ts:1073-1075` `spoilage = isFlower ? 0 : ...` | source-verified |
| Lot unit | `crop-zones.ts:1136` `unit: isFlower ? FLOWER_SALE_UNIT : stand.yieldUnit` | source-verified |
| Null moisture/test weight | `crop-zones.ts:1137-1142` `moisturePct: null, testWeight: null` for flowers | source-verified |
| Bushel cap table | `crop-zones.ts:182-186` `ZONE_CATALOG_MAX_YIELD_BU_AC` (corn, corn_early, soybean only) | source-verified |
| Safe moisture ceiling | `crop-zones.ts:189` `ZONE_SAFE_MOISTURE_PCT` applied only in the non-flower branch (`:1118`) | source-verified |
| Grade branch | `crop-zones.ts:1112-1126` flower grade vs grain grade | source-verified |

No bushel fallback applies to a flower lot: the unit is the flower sale unit,
moisture and test weight are null, and the bushel cap table has no flower entry.
The prompt's **Critical** "bushel fallback on flower zone lot" is **not** a
current defect. No finding.

Stage 6 verdict: **fully functional**.

## Stage 7: Per-zone quality and unique lot IDs

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Lot id | `crop-zones.ts:1131` `L-${fieldId}-${zoneId}-${cropId}-cut${cutNumber}` | source-verified |
| Grade from state | `crop-zone-commit.ts:474-500` `flowerQuality`/`grade` from `flowerHarvest` | source-verified |
| Immutable quality snapshot | `crop-zones.md` lot via `storageQuality` (`crop-zones.ts:1099-1109,1145-1147`) | source-verified |
| Inventory append | `crop-zone-commit.ts:536-556` appends lot with `lot.id` | source-verified |
| Id uniqueness invariant | `state/invariants.ts:1270-1273` `assertUnique(inventory ids, 'inventory lot')` | source-verified |

The lot id encodes field, zone and cut ordinal, and the grade snapshot rides on
the lot so a later sale cannot regrade it; a cull from zone 1 cannot be relabelled
as zone 2 grade a because the zone id is in the id. The prompt's caveat "F-07 cut
lot ids omit the cut ordinal" is **resolved**.

Defect (F-01): the lot id omits the **year**. `cutNumber` resets each year via
`flowerCutCycleForYear`, so cut 1 of year N+1 reproduces cut 1 of year N's id
`L-F-Z-crop-cut1`. If the prior lot is still in inventory,
`assertUnique(inventory ids)` throws and the tick faults; otherwise the lots are
ambiguous.

Stage 7 verdict: **partially functional** due to cross-season id collision.
