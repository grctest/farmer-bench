# Stage 4 - Stone damage and bruise dockage at harvest

## What works (source-verified)

- Stone load is a bounded 0..3 field scalar seeded from texture
  (`src/farmbench/engine/soil-grading.ts#initialStoneLoadForTexture`, 235-247)
  at opening (`src/farmbench/engine/scenario.ts`, 718-721) and at land purchase
  (`src/farmbench/tools/registry/land-auctions.ts`, line 64).
- `stone_pick` removes one class. Whole field:
  `src/farmbench/engine/crop-operations.ts`, 2041-2101. Zoned: the final zone
  only, guarded so partial commits cannot over-pick
  (`src/farmbench/engine/scheduler/zone-commit.ts`, 186-197).
- The work-order gate refuses a pick at or below the crop ceiling with
  `BELOW_STONE_CEILING` (`src/farmbench/tools/registry-work-orders.ts`,
  951-963), using `stoneCeilingByCrop` (soil-grading 342-362).
- The observation publishes the current stone load, crop ceiling, bruise risk
  and after-pick projection (`src/farmbench/engine/observe-views.ts`,
  3464-3479).
- On the whole-field harvest path stones are priced twice, deliberately:
  quantity dockage `(1 - stoneDockage)` (`crop-completion-harvest.ts`, lines
  911-916 and 1427), value drag through `soilGradingQualityFactor` (918-952),
  and a seeded harvester strike that posts a repair bill and machine condition
  loss (`stoneDamageProbability` at 499, ledger at 512-551).

## Gaps for an agent

- **Zoned harvest posts no stone damage (High; H1).** `postHarvestLedger`
  (`src/farmbench/engine/crop-completion-harvest.ts#postHarvestLedger`,
  475-552, called at 1647) is reachable only from the whole-field
  `applyHarvestCompletion`. `settleZonedHarvest`
  (`src/farmbench/engine/crop-zone-commit.ts`, 307-685) and `harvestZone`
  (`src/farmbench/engine/crop-zones.ts`, 1229-1486) contain no
  `stoneDamageProbability` roll, no repair posting and no harvester condition
  loss. Since `createHarvestWorkOrder` routes every zoned field to
  `createZonedHarvestWorkOrder`
  (`src/farmbench/tools/registry-work-order-harvest.ts`, 258-263 and 675),
  stones never damage machinery on a zoned field (an unzoned purchased field
  still reaches the whole-field path).
- **Zoned harvest takes no stone dockage (Critical; C1).**
  `settleZonedHarvest` has no `stoneBruiseDockagePct` term and `harvestZone`
  mints `harvestedQuantity: yieldPerAcre * zone.acres` with no stone dock
  (`crop-zones.ts`, 1394-1425); the whole-field `(1 - stoneDockage)` has no
  zoned counterpart. The only zoned stone quality effect is the potato/pumpkin
  bruise overlay inside `harvestQualityOverlay`
  (`src/farmbench/engine/crop-quality.ts`, 899-919).
- **Sensitivity is not published where an agent plans (Low; L1).**
  `stoneDockageSensitivityForCrop`/`isStoneSensitiveCrop` are engine-owned;
  `get_crop_guide` (`src/farmbench/tools/registry/observability.ts`,
  1674-1982) and `get_field_status` (600-654) do not expose sensitivity or the
  ceiling, though the observation now does. There is also no stone-pick alert
  for crops other than potato/pumpkin (`observe-alerts.ts`, 1552-1563) and the
  observation's stone block carries no `enablingTool`.
- Picking now has a NAV benefit (stone lowers the NAV soil-quality bucket,
  `scoring.ts` 610-621) but no yield benefit on the default path, so the agent
  cannot verify picking paid.

## Verdict

**Functional only on the unreachable whole-field path for zoned fields.** On
the opening zoned farm stones affect NAV and a potato/pumpkin bruise overlay,
but neither dockage nor harvester damage settles.
