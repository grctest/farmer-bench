# Apples (crop)

Status: proposed, not implemented.
Priority: P2.
Group: similar.
Related: [grapes.md](./grapes.md), [strawberries.md](./strawberries.md), [orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md).

## Why Iowa

Apples are Iowa's most established tree fruit: commercial orchards, U-pick
operations and farm markets across central and eastern Iowa, with a
long-standing fresh-juice and hard-cider trade around them. A Central-Iowa
benchmark built on annual corn and soybeans should be able to test the
alternative: a multi-year planting that earns nothing for years, then risks a
single frost night at bloom.

The block system already publishes an apple profile, but the benchmark cannot
test today: variety choice, cross-pollination, bloom frost, thinning, a
season-long pest and disease program, hand-harvest crews, packing, cold
storage, cider and U-pick pricing. Without those, an apple block is only a
cost-and-yield curve.

## Fit with the current system

- Reuses `PERENNIAL_PROFILES.apple` in `engine/perennial-blocks.ts` (900 chill hours, dormant days 350-70, thinning window 100-160, bearing age 4, biennial strength 0.18, target crop load 65, establishment 1,800,000 cents/acre, prune 24,000, thin 32,000, 20,000 lb/acre at bearing, 45 cents/lb; provisional management bands).
- Reuses `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `removeBlock`, `recordBlockYield`, `recordBlockSkippedYear`, `perennialBlockFactor`, `perennialBlockView`, `perennialBlockAlerts`, `sellPerennialFruitLot` and `disposePerennialFruitLot`, plus the `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `record_block_yield`, `remove_perennial_block`, `get_perennial_profiles` and `get_perennial_status` tools.
- Reuses the frost seam: `FROST_CROP_HARDINESS_C.apple` (-2 C, provisional) in `engine/water-rights.ts`, `blockWinterInjuryPctForCold`, and `frostHarvestGateForField` in `engine/water-operations.ts`.
- Reuses `AGRITOURISM_OFFERINGS.u_pick` and `offer_agritourism` (`engine/diversified-enterprises.ts`), and `directSalePriceCents`, `directCapacityRemaining` and `directLabourCostCents` in `engine/direct-channels.ts`.
- Reuses the cooler pattern in `engine/infrastructure-assets.ts` (`FLOWER_COOLER_BUILD_SPEC`, `flowerCoolingGate`, `COOLER_FULL_CODE`) and the value-added line pattern in `engine/value-added-processing.ts` (`PROCESSING_LINES`, `buildProcessingLine`, `processValueAddedBatch`).
- Reuses pollination through `engine/bees.ts#pollinationFactor` and `pollinationSensitivityForEffect`.
- Genuinely new: variety rows with chill, bloom and harvest windows; a cross-pollination requirement; apple-specific pest and disease pressure (scab, fire blight, cedar-apple rust, codling moth, apple maggot); packing and grading; a cold-storage holding seam (fruit lots currently settle instant-sale under `FRUIT_INSTANT_SALE_BASIS`); cider as a processing line and U-pick as a priced channel.

Closest analogue: the strawberry block, because both are hand-harvested fruit
sold direct. It is not a relabel: apple bearing takes four years, trees need a
pollinizer and bees, the crop is stored for months, and much of the value is in
packing, cider and agritourism rather than picked fruit.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: well-drained loam, pH near neutral (estimate), full sun and air drainage. The profile's 900 chill hours are met in most Iowa winters, but winter trunk and bud injury and spring frost at bloom are the binding risks. Hardiness at bloom is a provisional -2 C.
- Calendar: dormant pruning in late winter, bloom in late April to May, thinning in the profile's day 100-160 window, harvest by variety from late August into October, storage after.
- Nutrients and water: modest nitrogen, potassium for fruit quality, irrigation for young trees and dry summers. Excess nitrogen feeds fire blight and reduces colour.
- Rotation, pests and disease: apples are a perennial host, so rotation is replant pressure (`orchardReplantSuccessorPressure`) rather than a crop sequence. Key diseases are apple scab, fire blight, cedar-apple rust and powdery mildew; key insects are codling moth, apple maggot and plum curculio, with deer and birds as vertebrate pressure.
- Pollination: most commercial varieties need a different diploid variety blooming at the same time; triploids are poor pollinizers. Hives and wild bees both count.
- Harvest form: hand harvest over several picks, ladders and bins, then grading, packing and cold storage. Cider uses drops and culls and must respect food-safety rules.

Varieties: cold-hardy and disease-resistant cultivars such as Honeycrisp,
Gala, Zestar, Liberty, Enterprise, Haralson and Wealthy are grown alongside
older market types; the exact Iowa mix is a data request.

## Implementation proposal

1. Data-only stage: extend the apple profile with a code-level variety table (chill hours, bloom window, harvest window, storage life, fresh versus cider use) and a pollinizer group. Add product rows for apple grades, fresh cider and hard cider under a new `orchard` product category in `catalog/data/products/manifest.json`, plus a `cider` line in `PROCESSING_LINES`.
2. Mechanics stage: in `engine/perennial-blocks.ts`, add variety selection to `establishBlock`, a bloom-frost adjustment to `blockWinterInjuryPctForCold`, a pollination factor read from `engine/bees.ts`, and a packing step that splits a harvest into fresh, cider and cull lots. Add a `fruit_cooler` build spec beside `FLOWER_COOLER_BUILD_SPEC`, a U-pick channel that prices picked pounds, and a cider line in `processValueAddedBatch`. Persist variety, pollinizer and storage fields on `PerennialBlockState` behind optional keys.
3. Calibration stage: variety yield and pack-out bands, frost loss curves, spray-program cost, harvest labour per bin and cider yield against Iowa references.

Absent features stay byte-identical: a block with no variety uses today's
profile and no new lot fields.

## Equipment and facilities

Tractor and mower, air-blast or tower sprayer, pruning tools, ladders and
picking bags, bins, a grading line, a cold room and a cider press. The cooler
and processing-line capital follow the existing structure and line models.
Details and planned catalog rows:
[orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md).

## Markets and buyers

- U-pick and farm stand customers (agritourism, priced per pound or per head).
- Farmers markets, grocery and restaurant wholesale, and food hubs.
- Cideries and juice processors, including on-farm value-added cider.
- Packing houses and whip-and-sell orchards.
- Deer and drops outlets, plus cider-cull buyers.

Perishability: fresh apples store for months under cooling, but cider and
U-pick fruit are short-window. Grading and pack-out drive the fresh price.

## Economics

Provisional only (`estimate`): the profile's establishment, pruning, thinning,
yield and price anchors are plan estimates, not calibrated quotes. A large
share of an apple acre's establishment cost is spent before the first harvest.
Success means a bearing block returns its annual care cost across a range of
seasons, a frost year can genuinely wipe the crop, and cider and U-pick
margins are earned rather than free. No single variety or channel may become a
risk-free arbitrage.

## Data requests (external sources needed)

- ISU Extension apple production and pest-management publications, and variety trial results from the ISU Horticulture Research Station.
- USDA NASS Iowa apple acreage, production and value, where published; USDA AMS apple and cider price series for the region.
- Rootstock and variety chill, bloom and harvest data from university breeding programs; pollinizer compatibility tables and pollinator stocking rates.
- Pack-out, storage-life and cider-yield data from Iowa orchards and cideries.
- Cider licensing and food-safety requirements (FDA juice rule, TTB and Iowa Alcoholic Beverages Division).
- Cooler and grading-line capital costs.

Each missing number blocks a calibration claim; without them the apple profile
remains a plan estimate.

## lat.md call-outs

Existing:

- `[[crops#Orchard and perennial husbandry]]`
- `[[crops#Greenhouse climate and IPM]]`
- `[[crops#Crop quality and rotation memory]]`
- `[[land-water#Irrigation hazards and frost]]`
- `[[marketing-channels#Direct channels]]`
- `[[enterprise-economics#Ancillary income]]`
- `[[flowers#Quality, storage, and postharvest]]`
- `[[flowers#Cooler capacity and enterprise budget]]`
- `[[crop-operations#Value-added processing]]`
- `[[catalog#Catalog bundle]]`

When implemented, add an apple subsection under the orchard section and a
cider entry under value-added processing. Do not add it to lat.md before
implementation.

## Risks and open questions

- Bloom frost can zero a year's crop; the benchmark must make that loss legible rather than smoothing it away.
- Fire blight can kill trees, and a spray program is a real cost and resistance problem.
- Biennial bearing and crop load interact; an agent that over-thins or under-thins should see the consequence.
- U-pick and cider margins could dominate the model and make orcharding look easier than it is.

1. Is the Iowa model a U-pick/farm-market orchard, a wholesale packer, or a cider orchard, or should all three be selectable?
2. Should varieties be chosen at establishment only, or grafted and top-worked over years?
3. Is cold storage a shared cooler asset or a per-block controlled-atmosphere room?
4. How should cider be licensed and inspected in the value-added chain?

## Acceptance ideas

- Adding the apple variety and product rows leaves every existing opening and golden run byte-identical.
- A frost night at full bloom reduces the harvest through the documented injury path, and a protected block loses less but pays protection cost.
- A block with no compatible pollinizer sets less fruit than one with a pollinizer and bees.
- Harvest splits into fresh, cider and cull lots whose values sum to the settled fruit value, with no double sale.
- Biennial-bearing history changes the next year's factor and the view reports it.
