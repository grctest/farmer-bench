# Raspberries (crop)

Status: proposed, not implemented.
Priority: P2.
Group: similar.
Related: [strawberries.md](./strawberries.md), [blueberries.md](./blueberries.md), [orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md).

## Why Iowa

Raspberries are a common Iowa U-pick and market-farm crop and a familiar
garden and small-farm planting. Both summer-bearing (floricane) and
fall-bearing (primocane) types grow here, and the harvest is hand-picked every
few days into a very perishable fruit. Iowa's humid summers make cane disease
and spotted wing drosophila real constraints rather than footnotes.

The block system has no raspberry profile today, so the benchmark cannot test:
primocane versus floricane timing, trellis systems, cane pruning and removal,
cane disease, SWD pressure, hand harvest, cooling or the U-pick price. This
document proposes a new profile inside the existing block system rather than a
new enterprise.

## Fit with the current system

- Reuses the perennial block system in `engine/perennial-blocks.ts` by adding a `raspberry` row to `PERENNIAL_PROFILES`, with the same profile shape as apple, grape, peach, cherry and strawberry (chill hours, dormant and thinning windows, bearing age, biennial strength, target crop load, establishment, prune and thin costs, yield and price).
- Reuses the block functions and tools (`establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `removeBlock`, `recordBlockYield`, `recordBlockSkippedYear`, `perennialBlockFactor`, `perennialBlockView`, `perennialBlockAlerts`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, and the `*_perennial_*` tool family).
- Reuses the frost seam: a new `FROST_CROP_HARDINESS_C.raspberry` entry in `engine/water-rights.ts` added to `FROST_HARDINESS_PROVISIONAL_CROP_IDS`, plus `blockWinterInjuryPctForCold` and `frostHarvestGateForField`.
- Reuses `recordBlockDiseasePressure` and `orchardReplantSuccessorPressure` for cane disease and replant pressure.
- Reuses `AGRITOURISM_OFFERINGS.u_pick` and `offer_agritourism` (`engine/diversified-enterprises.ts`), and `directSalePriceCents`, `directCapacityRemaining` and `directLabourCostCents` in `engine/direct-channels.ts`.
- Reuses the cooler pattern in `engine/infrastructure-assets.ts` (`FLOWER_COOLER_BUILD_SPEC`, `flowerCoolingGate`) and the freezing and canning lines in `engine/value-added-processing.ts` (`PROCESSING_LINES`, `processValueAddedBatch`).
- Genuinely new: the `raspberry` profile and its provisional-register entry, primocane versus floricane variety data, a `hedgerow` and `t_trellis` training system, and cane removal as a care action.

Closest analogue: the strawberry block, as a hand-picked, direct-market berry.
It is not a relabel: raspberries are cane plants on a trellis, bear over
multiple weeks on first- and second-year canes, need annual cane removal, and
are far more fragile after picking.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: well-drained loam, pH slightly acidic (estimate), good air drainage. Chill requirement is modest (estimate, provisional); winter cane injury and spring frost on open blossoms are the main climate risks.
- Calendar: plant dormant canes, prune in the dormant season, harvest summer floricane fruit or fall primocane fruit, remove spent canes after harvest.
- Nutrients and water: moderate nitrogen, potassium for fruit; irrigation is important during fruit swell, and excess nitrogen invites cane disease.
- Rotation, pests and disease: avoid old raspberry or strawberry ground. Key diseases are cane blight, spur blight, anthracnose, crown gall and phytophthora root rot; key insects are spotted wing drosophila, cane borer, aphids and spider mites, with birds and deer.
- Pollination: raspberries are self-fertile but bees improve set; no pollinizer row is required.
- Harvest form: repeated hand picks every few days into shallow containers, then rapid cooling; U-pick shifts part of the labour.

Varieties: primocane types such as Heritage, Caroline and Anne, and floricane
types such as Prelude and Nova, plus black and purple raspberries; Iowa trial
data is a data request.

## Implementation proposal

1. Profile-only stage: add `raspberry` to `PERENNIAL_PROFILES` with provisional values (see Economics), add the frost hardiness entry and provisional id, register the yield and price constant in `catalog/provisional.ts#PROVISIONAL_REGISTER` and `catalog/source-register.ts#SOURCE_REGISTER`, and add `hedgerow` and `t_trellis` to `TRAINING_SYSTEMS` and `TRAINING_SYSTEM_FACTORS`. No new tool or state field.
2. Mechanics stage: add primocane versus floricane variety data, a cane-removal care action, and a bloom-frost window to `blockWinterInjuryPctForCold`. Add `raspberry` to the `freezing` and `canning` input aliases and a U-pick channel that prices picked pounds.
3. Calibration stage: yield, price, establishment cost and labour bands against Iowa grower and ISU Extension data.

Absent features stay byte-identical: no opening field carries a raspberry
block, so every existing run is unchanged.

## Equipment and facilities

Tractor and mower, posts and trellis wire, pruning loppers, picking trays and
shallow flats, a forced-air cooler and a delivery vehicle. Details and planned
catalog rows:
[orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md).

## Markets and buyers

- U-pick customers and farm stands.
- Farmers markets, CSAs and restaurants.
- Grocery and food-hub wholesale when volume and cooling allow.
- On-farm jam and frozen-fruit value addition.

Perishability: raspberries are among the most fragile fruits; a missed cooling
step or a hot day can make a lot unsaleable, and the harvest window is short.

## Economics

Provisional only (`estimate`): chill hours, bearing age (one for a primocane
default, two for floricane), establishment cost per acre, annual prune and thin
cost, yield per acre and price per pound. These are plan-supplied anchors and
must carry the same provisional disclosure as the strawberry profile. Success
means a raspberry block can repay its establishment inside the horizon only
when it is well managed and well sold, and a bad SWD or frost year is a real
loss.

## Data requests (external sources needed)

- ISU Extension raspberry production publication and variety trial data.
- USDA NASS Iowa raspberry acreage, production and value, where published; USDA AMS berry prices.
- Chill-hour, hardiness and harvest-window data for Upper Midwest varieties.
- SWD monitoring thresholds and spray costs.
- Picker productivity, cooling costs and U-pick pricing from Iowa farms.

Each missing number blocks calibration; until then the profile is provisional.

## lat.md call-outs

Existing:

- `[[crops#Orchard and perennial husbandry]]`
- `[[land-water#Irrigation hazards and frost]]`
- `[[marketing-channels#Direct channels]]`
- `[[enterprise-economics#Ancillary income]]`
- `[[flowers#Quality, storage, and postharvest]]`
- `[[crop-operations#Value-added processing]]`
- `[[catalog#Catalog bundle]]`

When implemented, add raspberry to the list of published profiles in the
orchard section. Do not add it to lat.md before implementation.

## Risks and open questions

- SWD can make late-season fruit unmarketable without a spray or netting program.
- Winter cane injury and spring frost can erase a crop.
- A one-profile-fits-all raspberry row may hide primocane versus floricane differences.
- Hand pick labour and perishability may dominate every other decision.

1. Should the profile default to primocane or floricane bearing?
2. Is cane removal a prune action or a separate care action?
3. Do raspberries need their own cooler, or can they share a berry cooler?
4. Is a trellis a training system or a separate structure asset?

## Acceptance ideas

- Adding the raspberry profile leaves every existing opening and golden run byte-identical.
- A raspberry block cannot harvest before its bearing age and cannot harvest twice in one year.
- Uncooled fruit loses value faster than cooled fruit, and a full cooler refuses the lot.
- SWD pressure recorded on the block reduces the next harvest through the health factor.
- The provisional register entry is stamped on every harvested raspberry lot.
