# Blueberries (crop)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [strawberries.md](./strawberries.md), [raspberries.md](./raspberries.md), [orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md).

## Why Iowa

Blueberries are a smaller Iowa enterprise than strawberries or apples, but
market farms and U-pick operations grow them, usually in amended beds or
containers because most Iowa soils are not acidic enough. They are included as
a P3 because the crop is real, hand-harvested and direct-marketed, and because
the acidic-soil requirement is a genuinely different agronomic decision from
every other berry in the benchmark.

The block system has no blueberry profile today, so the benchmark cannot test:
soil acidification, raised beds, cross-pollination, bird netting, chill hours,
hand harvest, cooling or U-pick. This document proposes a new profile inside
the existing block system.

## Fit with the current system

- Reuses the perennial block system in `engine/perennial-blocks.ts` by adding a `blueberry` row to `PERENNIAL_PROFILES`, with the same profile shape as apple, grape, peach, cherry and strawberry.
- Reuses the block functions and tools (`establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `removeBlock`, `recordBlockYield`, `perennialBlockFactor`, `perennialBlockView`, `perennialBlockAlerts`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, and the `*_perennial_*` tool family).
- Reuses soil pH quality: `engine/soil.ts#phQualityFactor`, `applyLime` and `applyNutrients`, and the amendment seam in `engine/soil-amendments.ts` (`AMENDMENT_PROFILES`, `applySoilAmendment`, `amendmentUptakeFactor`).
- Reuses the frost seam: a new `FROST_CROP_HARDINESS_C.blueberry` entry in `engine/water-rights.ts` added to `FROST_HARDINESS_PROVISIONAL_CROP_IDS`, plus `blockWinterInjuryPctForCold` and `frostHarvestGateForField`.
- Reuses `AGRITOURISM_OFFERINGS.u_pick` and `offer_agritourism` (`engine/diversified-enterprises.ts`), and `directSalePriceCents`, `directCapacityRemaining` and `directLabourCostCents` in `engine/direct-channels.ts`.
- Reuses the cooler pattern in `engine/infrastructure-assets.ts` (`FLOWER_COOLER_BUILD_SPEC`, `flowerCoolingGate`) and the freezing and canning lines in `engine/value-added-processing.ts` (`PROCESSING_LINES`, `processValueAddedBatch`).
- Reuses pollination through `engine/bees.ts#pollinationFactor` and `pollinationSensitivityForEffect`.
- Genuinely new: the `blueberry` profile and provisional-register entry, a soil-acidification amendment, a bird-netting structure or care action, and cross-pollination variety groups.

Closest analogue: the raspberry block, as a hand-picked, cooled berry on a
perennial planting. It is not a relabel: blueberries are a long-lived woody
shrub that needs acidic soil, a pollinizer and multi-year establishment before
bearing, and birds can take the crop without netting.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: the defining requirement is acidic soil, roughly pH 4.5-5.5 (estimate). Most Iowa soils are neutral to alkaline, so growers use raised beds with peat and sulfur, or containers. Chill hours are variety-dependent and provisional for this profile; winter bud injury and spring frost at bloom are the climate risks.
- Calendar: plant dormant bushes, prune in the dormant season, bloom in spring, harvest June-August by variety, net against birds.
- Nutrients and water: blueberries are sensitive to nitrate and to high pH; ammonium-based nitrogen, irrigation and mulch matter more than raw N rate.
- Rotation, pests and disease: a long-lived host with replant pressure. Key diseases are mummy berry, anthracnose, phytophthora root rot and botrytis; key insects are spotted wing drosophila, cranberry fruitworm, cherry fruitworm and blueberry maggot, with birds, deer and rabbits.
- Pollination: cross-pollination from a compatible variety improves fruit size and set; bumblebees are effective pollinators.
- Harvest form: repeated hand picks, often U-pick, then rapid cooling.

Varieties: northern highbush types such as Bluecrop, Duke and Patriot and
half-high types such as Northland and Northblue; the Iowa trial mix is a data
request.

## Implementation proposal

1. Profile-only stage: add `blueberry` to `PERENNIAL_PROFILES` with provisional values (see Economics), add the frost hardiness entry and provisional id, and register the yield and price constant in `catalog/provisional.ts#PROVISIONAL_REGISTER` and `catalog/source-register.ts#SOURCE_REGISTER`.
2. Mechanics stage: add a sulfur or acidifying amendment row to `AMENDMENT_PROFILES`, a pH gate that reads `phQualityFactor` into `perennialBlockFactor`, a pollinizer group, and a netting care action or structure. Add `blueberry` to the `freezing` and `canning` input aliases and a U-pick channel that prices picked pounds.
3. Calibration stage: yield, price, establishment and amendment cost bands against Iowa grower and ISU Extension data.

Absent features stay byte-identical: no opening field carries a blueberry
block, so every existing run is unchanged.

## Equipment and facilities

Tractor and mower, bed former, peat and sulfur spreaders, drip irrigation,
pruning tools, bird netting and posts, picking trays and shallow flats, a
forced-air cooler and a delivery vehicle. Details and planned catalog rows:
[orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md).

## Markets and buyers

- U-pick customers and farm stands.
- Farmers markets, CSAs and restaurants.
- Grocery and food-hub wholesale when volume and cooling allow.
- On-farm jam and frozen-fruit value addition.

Perishability: fresh berries are short-lived and easily bruised; cooling and
shallow containers matter more than for apples or grapes.

## Economics

Provisional only (`estimate`): chill hours, bearing age (three to four),
establishment cost per acre including soil amendment, annual prune and thin
cost, yield per acre and price per pound. These are plan-supplied anchors and
must carry the same provisional disclosure as the strawberry profile. Success
means a blueberry block can repay its establishment inside the horizon only
when soil pH, pollination and netting are managed, and a bird or frost year is
a real loss.

## Data requests (external sources needed)

- ISU Extension blueberry production publication and Iowa variety trial data.
- USDA NASS Iowa blueberry acreage, production and value, where published; USDA AMS berry prices.
- Chill-hour and hardiness data for northern highbush and half-high varieties.
- Soil amendment rates and costs for Iowa pH levels.
- Pollinizer compatibility tables and pollinator stocking rates.
- Netting, cooling and U-pick pricing from Iowa farms.

Each missing number blocks calibration; until then the profile is provisional.

## lat.md call-outs

Existing:

- `[[crops#Orchard and perennial husbandry]]`
- `[[crops#Soil]]`
- `[[crops#Soil amendments and biologicals]]`
- `[[land-water#Irrigation hazards and frost]]`
- `[[marketing-channels#Direct channels]]`
- `[[enterprise-economics#Ancillary income]]`
- `[[crop-operations#Value-added processing]]`
- `[[catalog#Catalog bundle]]`

When implemented, add blueberry to the published profiles in the orchard
section and an acidifying amendment to the soil-amendment section. Do not add
it to lat.md before implementation.

## Risks and open questions

- Iowa's alkaline soils make blueberries an uphill crop; the benchmark must price the amendment, not assume it away.
- Birds can take most of a crop without netting.
- SWD and mummy berry can make late-season harvest unmarketable.
- A P3 berry could be over-weighted relative to its small Iowa acreage.

1. Are blueberries grown in amended field beds, containers or a high tunnel in the Iowa model?
2. Is acidification a one-time establishment cost or a recurring amendment?
3. Should netting be a structure with capital cost or an annual care action?
4. Which bearing age and chill hours are defensible for the default profile?

## Acceptance ideas

- Adding the blueberry profile leaves every existing opening and golden run byte-identical.
- A blueberry block on unamended soil yields less than one with an acidification amendment, and the amendment is paid.
- A block without a pollinizer sets less fruit than one with a compatible variety and bees.
- Birds reduce the harvest unless netting is paid for.
- The provisional register entry is stamped on every harvested blueberry lot.
