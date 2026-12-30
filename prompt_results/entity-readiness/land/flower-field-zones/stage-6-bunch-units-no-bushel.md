# Stage 6 — Bunch/stem units and the no-bushel-fallback rule

**Verdict for this stage: Fully functional (source-verified).**

## What is verified

| Check | Result | Evidence |
|---|---|---|
| Zone lot unit is bunches | pass | `src/farmbench/engine/crop-zones.ts#harvestZone` (line 1310) sets `unit: isFlower ? FLOWER_SALE_UNIT : stand.yieldUnit`; `FLOWER_SALE_UNIT = 'bunch'` (`flower-contract.ts`) |
| Zone stand yield unit is `bunch` | pass | `crop-zone-commit.ts` line 1143 derives `catalogYieldUnit` from catalog `yield_ceiling.unit` (`bunch/ac` → `bunch`) and passes it to `plantZone` |
| Quantity is an integer count | pass | `src/farmbench/engine/harvest.ts#harvestToInventory` (line 863): `quantity = Math.round(harvestedQuantity * ...)`; `Number.isSafeInteger` enforced |
| No bushel cap applied to flower zones | pass | `ZONE_CATALOG_MAX_YIELD_BU_AC` (crop-zones.ts line 186) contains only `corn`, `corn_early`, `soybean` — no flower entries |
| No safe-moisture / grade ladder branch for flowers | pass | `harvestZone` uses `if (isFlower) { grade = input.flowerGrade; dockRate = GRADE_DISCOUNTS[...] }` and only enters the `ZONE_SAFE_MOISTURE_PCT` / `harvestGrade` / test-weight branch for non-flowers (line ~1435–1460) |
| Null grain moisture and test weight on the lot | pass | `harvestZone` passes `moisturePct: null, testWeight: null` for flowers; `crop-zone-commit.ts` adds the lot with `lot.moisturePct`/`lot.testWeight` (both null) |
| No spoil decay on flower zone yield | pass | `#zoneHarvestYieldPerAcre` (line 1270) sets `spoilage = isFlowerCropId ? 0 : ...` |
| Mass-based paths use lb conversion, not bushels | pass | `crop-zone-commit.ts` line ~1545: `massYieldPerAcre = flowerBunchesToPounds(cropId, lotQuantity) / zoneAcres` for residue (`flowerBunchesToPounds`) |

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|---|
| Bunch lot | via harvest work order | yes | `harvestZone` → `harvestToInventory` | unit `bunch`, integer quantity, null moisture/test weight | `get_inventory` lot | sold through florist channels only | yes per cut |

## Trace

- `harvestZone` (`crop-zones.ts` line 1310) computes yield from the zone stand's own
  `biologicalYieldPerAcre` (already divided by `cutsPerYear` at planting), rounds
  through `harvestToInventory`, and mints a `ZoneCommodityLot` with
  `unit: 'bunch'`, `grade` from the flower overlay, and `storageQuality.flowerQuality`.
- Bushel-free mass conversion for residue uses `flowerBunchesToPounds`.
- Settlement: `florist_direct` / `flower_cull` channels (`lat.md/flowers.md`
  "Markets and settlement"); `sell_spot` refuses unit mismatch via the shared gate.
- Invariant: `invariants.ts` matches lot unit to storage and bounds quantity.
- Evidence class: source-verified.

## Note

No bushel fallback path was found in `harvestZone` or `ZoneCommodityLot`; the
prior `FFZ-*` "bushel fallback" concern does not reproduce in current source.
