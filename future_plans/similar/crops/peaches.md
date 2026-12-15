# Peaches (crop)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [cherries.md](./cherries.md), [plums.md](./plums.md), [orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md).

## Why Iowa

Peaches are grown in Iowa only at small scale, mostly in southern Iowa where winters are mildest and the growing season longest, and mostly for U-pick, farm-stand and direct sales rather than wholesale. Iowa sits at the northern edge of the peach range, so a block is a bet on winter minimums and on frost timing at bloom, not a routine field crop. It is included because it is a real Iowa orchard enterprise and because the benchmark should test a perennial whose crop, and sometimes the trees themselves, can be lost to weather the agent cannot control. Many plantings fail after a hard winter; the document treats that as the honest baseline rather than an edge case.

What the benchmark cannot test today: a block that may never bear because of winter kill, a bloom-frost event that removes the year's crop, a U-pick outlet that depends on customers rather than a buyer contract, and fresh fruit that must be cooled and sold quickly instead of settling instantly at book value.

## Fit with the current system

- Reuses: `PERENNIAL_PROFILES.peach` in `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (800 chill hours, dormant window days 350-60, thinning 90-150, bearing age 3, 15,000 lb/acre and 50 cents/lb as provisional bands), plus `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `removeBlock`, `recordBlockYield`, `perennialBlockFactor`, `perennialBlockView` and `perennialBlockAlerts`.
- Reuses: `FROST_CROP_HARDINESS_C.peach` (-2 C, provisional) and `FROST_HARDINESS_PROVISIONAL_CROP_IDS` in `src/farmbench/engine/water-rights.ts`, the winter stamp (`blockWinterInjuryPctForCold`, `winterInjuryStampedField`) and the pure-block frost fallback `frostHarvestGateForField` in `src/farmbench/engine/water-operations.ts`.
- Reuses: the `orchard_replant` host group in `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` and its successor consumer `orchardReplantSuccessorPressure`.
- Reuses: the fruit outlet `sellPerennialFruitLot` (instant sale at book value under `FRUIT_INSTANT_SALE_BASIS`) and paid disposal `disposePerennialFruitLot`.
- Reuses: direct-sale helpers in `src/farmbench/engine/direct-channels.ts` (`directSalePriceCents`, `directCapacityRemaining`, `directLabourCostCents`) and the existing `direct_local`, `direct_csa` and `food_hub` market rows.
- Reuses: the cooler pattern from the flower enterprise (`FLOWER_COOLER_BUILD_SPEC`, `COOLER_FULL_CODE`, `COOLING_REQUIRED_CODE` in `src/farmbench/engine/infrastructure-assets.ts`).
- Genuinely new: cultivar hardiness tiers, a winter-minimum field separate from the bloom-frost table, a peach bloom-frost window, and a fresh-fruit outlet that can hold fruit in a cooler before sale.
- Closest existing analogue: the cherry block. It is not a relabel because peach is shorter-lived, self-fruitful, more heavily thinned, and its Iowa limit is winter cold rather than birds.

## Agronomy or husbandry requirements

- Ground and climate: well-drained loam or sandy loam in full sun, avoiding low frost pockets; pH near neutral (provisional). Chill is usually satisfied in Iowa (the profile uses 800 hours), so the binding risks are winter cold injury and frost after bloom, not lack of chill.
- Calendar: dormant nursery stock planted in spring, first bearing in year 3 under the profile, dormant pruning in the wrap-around window, thinning after bloom, one summer hand harvest. Blocks are long-lived in principle but often replaced early.
- Nutrients and water: moderate nitrogen, adequate potassium, irrigation during fruit sizing, and good drainage; wet feet and excess nitrogen shorten tree life and reduce hardiness (provisional agronomy).
- Rotation, pests and disease: `orchard_replant` host group, brown rot, peach leaf curl, bacterial spot, borers and plum curculio. Diseased blocks carry pressure into a replant through `orchardReplantSuccessorPressure`.
- Harvest form: hand-picked, soft, repeated picks, with U-pick supervision and a short shelf life rather than a machine or grain harvest.

## Implementation proposal

1. Data-only stage: extend the peach profile with cultivar groups and a winter-hardiness field while leaving every existing peach value unchanged as the default; add a fresh-fruit/U-pick market row with `lb` units and accepted grades `US No. 1`/`US No. 2`; add nursery-stock and packaging products if the catalog needs them. No engine mechanics change.
2. Mechanics stage: a winter-minimum check that calls the existing `recordBlockWinterInjury` stamp; a bloom window that reuses `FROST_CROP_HARDINESS_C` through `frostHarvestGateForField`; a cooler-held fresh-fruit sale path modelled on the flower cooler; and a U-pick channel with capacity and labour in `direct-channels.ts`.
3. Calibration stage: yield/price/loss bands against Iowa orchard references, winter-kill frequency, and frost-loss fractions.

Existing runs stay byte-identical because the peach id and its profile values are unchanged and no opening farm references the new market rows.

## Equipment and facilities

- Existing: flower cooler as the template for a small fruit cold room; bins, ladders and pruning tools from the orchard equipment family.
- Planned sibling: [orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md) covers pruning tools, ladders, harvest bins, netting and cooler rows.
- Buildings: a small cold room or cooler (capacity in bins or crates), a U-pick scale and cashier stand, and packing space.

## Markets and buyers

- U-pick and on-farm stand, the dominant Iowa peach outlet at this scale.
- Farmers markets and `direct_local`/`direct_csa` buyers.
- `food_hub` and local grocery or restaurant produce buyers, if grade and volume allow.
- No large Iowa peach processor; a processing outlet is not assumed.
- Perishability: soft fruit, short season, cold-chain dependent; a missed sale becomes a disposed lot.

## Economics

The existing profile is provisional, not calibrated: 1,500,000 cents/acre to establish, 22,000 cents/acre to prune and 30,000 cents/acre to thin each year, 15,000 lb/acre at bearing and 50 cents/lb. That is 750,000 cents/acre of gross fruit value in a full bearing year, so one crop cannot repay establishment and `get_perennial_status` correctly reports payback beyond the 365-day horizon. U-pick premiums, cooler and packing costs, and winter-kill losses are `estimate` until trialled. A calibration pass must show modelled long-run returns matching an ISU Extension orchard budget and a documented winter-kill frequency, and no single season should be a risk-free arbitrage.

## Data requests (external sources needed)

- ISU Extension orchard/fruit enterprise budget and peach variety-trial data for hardy cultivars.
- USDA NASS Iowa peach acreage, production and price, if the series is published; otherwise Midwest regional references.
- U-pick pricing, attendance and labour observations from Iowa growers.
- Winter-kill observations by region and cultivar, and bloom-date/frost probabilities.
- Cooler, packaging and liability costs; pest management guide.

Each missing number blocks a calibration claim; without them the peach profile stays a provisional band.

## lat.md call-outs

Existing:

- `[[crops#Orchard and perennial husbandry]]`
- `[[crops#Crop quality and rotation memory]]`
- `[[crops#Planting timing and weather losses]]`
- `[[marketing-channels#Direct channels]]`
- `[[flowers#Cooler capacity and enterprise budget]]`
- `[[catalog#Catalog bundle]]`

When implemented, update the orchard section with peach cultivar/hardiness notes and add a short peach fresh-market note. Do not add it to lat.md before implementation.

## Risks and open questions

- Winter kill can wipe a block; the benchmark must not make it free money or impossible.
- The -2 C hardiness entry is a bloom-frost estimate, not proof of midwinter trunk hardiness.
- The profile price and yield are unsourced and may overstate a marginal crop.
- U-pick adds labour, liability and customer-flow risk that a wholesale buyer does not.

1. Should peach cultivars be profile variants or a `cultivarGroup` on one block?
2. Should a killed block auto-remove, or require the paid removal tool?
3. Is U-pick a market channel, a separate tool, or a capacity multiplier on direct sale?

## Acceptance ideas

- Adding peach cultivar and market rows leaves every existing and golden run byte-identical.
- A hard-winter seed stamps injury, drags `perennialBlockFactor`, and paid pruning recovers bearing; a dead block still has a removal path.
- Frost at bloom reduces the harvested lot, and the loss is visible in the harvest data.
- A U-pick sale cannot exceed daily capacity and cannot produce negative inventory.
- A five-year block bears only from year 3 and is never harvestable twice in one year.
