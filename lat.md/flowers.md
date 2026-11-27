# Ornamental flower enterprise

The flower enterprise grows annual repeat-cut ornamentals for florist sale in bunch units. It is separate from food crops and bushel commodities.

`cut_flowers` and `sunflower_flowers` use flowering-stage cut windows, ornamental handling, and non-bushel sale paths; oilseed `sunflower` stays pound-denominated.

## Catalog identity and units

Flower crops are a closed catalog subset with annual life and a cutting plan.

They carry `category: 'flowers'`, `stand_life_years: 1`, a per-cut GDD basis, and catalog cut windows. Purpose: keeps agronomy, storage, and market paths from treating a bunch as grain or a flower crop as perennial forage. Owner: [[src/farmbench/catalog/schemas.ts#CROP_IDS]] and [[src/farmbench/catalog/crops.ts#parseCropCatalog]]. Sync: ids, category, cutting plan, `bunch/ac` yield, and `bunch` price must agree across schema, JSON, and [[src/farmbench/catalog/schemas.ts#FLOWER_CROP_IDS]].

The canonical sale unit is [[src/farmbench/engine/flower-contract.ts#FLOWER_SALE_UNIT]]. Crop-specific net weight and stems per bunch serve nutrient, residue, cooling, and storage math; [[src/farmbench/catalog/data/grain-handling.json]] carries handling and [[src/farmbench/catalog/seed-populations.ts#seedPopulationBandFor]] supplies population bands.

## Repeat-cut lifecycle

Flower stands are annual but are cut several times at flowering.

[[src/farmbench/engine/flower-contract.ts#flowerHarvestReady]] is the shared gate for whole-field and zoned harvest: the stand must be flowering, inside a catalog cut window, and below the annual cut count. [[src/farmbench/engine/crop-completion.ts]] creates annual valuation plus a persisted [[src/farmbench/engine/flower-contract.ts#FlowerCuttingState]], then resets the stand between cuts or clears it after the final cut. Field history is written once per crop year.

Zoned harvest mirrors the counters and unit rules. Flower lots carry integer bunch quantities, flower grade, and ornamental storage quality; bushel harvest logs stay zero.

## Quality, storage, and postharvest

Flower quality is derived once at harvest and decays monotonically in storage.

[[src/farmbench/engine/flower-quality.ts#evaluateFlowerQuality]] derives florist grade, turgor, stem length, bloom count, damage, and vase life from persisted stand health. The grades in [[src/farmbench/engine/flower-contract.ts#FLOWER_GRADES]] use the canonical [[src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS]] haircuts, so an ungraded lot cannot settle at a grain default.

[[src/farmbench/engine/flower-quality.ts#advanceFlowerQuality]] drives Night decay from holding conditions and remaining vase life. [[src/farmbench/engine/crop-quality.ts#harvestQualityOverlay]] stamps null grain moisture and test weight, and storage exposes a bunch-only `hold_flowers` action. Value-added lines preserve quality and use engine-derived prices.

## Markets and settlement

Flower lots settle through crop-scoped, unit-aware direct channels.

`florist_direct` accepts `florist_a/b/c` bunches, `flower_cull` accepts only cull bunches, and `oil_crush` buys existing oilseed sunflower in pounds. Owner: [[src/farmbench/engine/markets.ts]] and [[src/farmbench/tools/registry/market-channels.ts]]. Sync: capacity unit, accepted grades, lot unit, and price unit must agree before settlement.

Caller-supplied prices and grades are ignored. Bushel-only elevator, futures, drying, and insurance paths reject flower lots rather than reinterpret bunches.

## Validation and evidence

Focused tests protect the flower contract and non-flower comparability.

`tests/unit/flowers.test.ts` covers catalog shape, unit gates, cut windows and counts, grade persistence, cold-holding decay, channel routing, and oilseed non-regression.

Golden and reference artifacts were regenerated after the catalog and lens changes. The reference publishes 120 counterfactual lenses, including seven flower buyer proxy lenses matching `sales-prompts/59-65`.
