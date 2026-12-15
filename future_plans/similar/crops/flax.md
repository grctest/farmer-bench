# Flax (crop)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [buckwheat.md](./buckwheat.md), [grass-hay.md](./grass-hay.md).

## Why Iowa

Flax is a cool-season, small-seeded crop with a long history in Upper Midwest agriculture as an oilseed and fiber plant. In Iowa today it is a small-acreage, identity-preserved crop rather than a commodity: food-grade flaxseed, linseed oil, birdseed and fiber interest. The register rates it P3 because the acreage is real but tiny.

In Central Iowa it fits the benchmark as a small-grain alternative with two very different end uses. The seed goes to food and feed; the straw is a fiber feedstock only if retting and processing exist, which they largely do not in Iowa. This doc therefore scopes the `similar` work to seed and oil flax and flags fiber as a separate chain.

What the benchmark cannot test today: a crop whose value depends on a processing choice, a tiny seed planted shallow, and a rotation-sensitive oilseed outside the canola and sunflower profiles.

## Fit with the current system

- Reuses the annual crop stand in `engine/phenology.ts` (`createCropStand`, `gddForDay`, `stageForGdd`), the field pass in `engine/agronomy.ts` (`createAgronomySystem`) and stress-limited yield in `engine/yield.ts` (`yieldPotential`, `harvestedYield`).
- Reuses harvest grading and lot creation in `engine/harvest.ts` (`harvestGrade`, `harvestToInventory`), rotation memory in `engine/crop-quality.ts` (`refinedRotationQualityFactor`) and the planting curve seam in `engine/timing-curves.ts` (`PLANTING_SLOPES`, `CALIBRATED_PLANTING_WINDOWS`).
- Reuses the grain handling profile (`catalog/data/grain-handling.json`) and the market path `engine/markets.ts` (`spotQuoteForLot`, `sellSpotLot`).
- Reuses the value-added line seam `engine/value-added-processing.ts` (`PROCESSING_LINES`, `processValueAddedBatch`) if a cold-press oil line is added, and the specialty contract channel `[[marketing-channels#Specialty contracts]]`.
- Genuinely new: a `flax` id in `CROP_IDS`, a crop profile, a handling row, a seed SKU, a rotation interval and host group, a planting curve, and a cold-press line if on-farm oil is modelled. Fiber retting is out of scope and would be a `new/` chain.
- Closest existing analogue: `canola` for the oilseed economics and `oats` for the small-grain harvest. Not a relabel: flax seed is much smaller, the crop has a food/feed/industrial split, and its straw has a fiber market the benchmark cannot represent yet.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: cool-season; prefers a fine, firm, well-drained seedbed and does best in northern Iowa where summers are cooler. Heat during flowering is a real risk; exact stress thresholds are `estimate`.
- Calendar: early spring planting (frost-tolerant seedlings) with a July or August harvest (`estimate`). Both windows need ISU confirmation.
- Nutrients and water: low nitrogen (high N lodges the stand), moderate P/K, moisture at flowering and seed fill. No nitrogen fixation.
- Rotation, pests and disease: flax wilt and pasmo are the classic rotation-limiting diseases, so a multi-year interval is expected (`estimate`; exact interval pending). The host group must be decided with an agronomist.
- Harvest form: seed via combine with a small-grain header. Straw for fiber needs retting, drying and scutching, none of which exists in the benchmark.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage:
   - `catalog/schemas.ts`: append `flax` to `CROP_IDS` and raise `CropCatalogSchema` crop-array cardinality from 17 to 18.
   - `catalog/data/crops/flax.json`: GDD base and target, planting and harvest windows, seed rates, yield ceiling, base price, flags and provenance (`estimate`/low until sourced).
   - `catalog/data/grain-handling.json`: flax moisture and storage row; `catalog/data/products/seed.json`: `seed-flax`; `catalog/data/products/feed.json`: linseed meal if milling is modelled; `catalog/data/crops/README.md`: one row.
2. Mechanics stage:
   - `engine/crop-quality.ts`: `ROTATION_INTERVAL_YEARS.flax`, the host-group mapping and an oil-content quality term if the oilseed path is modelled (otherwise the generic specialty band).
   - `engine/timing-curves.ts`: planting slopes and calibrated window.
   - `engine/value-added-processing.ts`: a cold-press line in `PROCESSING_LINES` only if on-farm oil is in scope; otherwise the crop is sold as grain.
   - No new tool: planting, harvest, storage and sale already exist.
3. Calibration stage: GDD, yield ceiling, seed rate, oil content, price and meal credit against ISU and USDA sources; a sweep confirming that heat stress can cut a season and that a good year is not guaranteed.

Existing runs stay byte-identical because no opening field uses flax, the id is appended to `CROP_IDS`, and no default contract references it.

## Equipment and facilities

- Existing: 8-row or 16-row planter (a small-grain drill is missing from `catalog/data/equipment.json`), pull-type sprayer, combine with the 20 ft grain header, grain truck, dryer and bins.
- Needed for oil: a cold-press and filtering line, bottles and a food-grade room. For fiber: retting, scutching and hackling equipment, which is a different industry and not in the benchmark.
- Buildings: grain storage and a small pressing room if oil is sold.

## Markets and buyers

- Food-grade flaxseed buyers, millers and gluten-free processors.
- Linseed oil crushers and industrial oil buyers; feed mills for linseed meal.
- Birdseed blenders and cover-crop seed dealers.
- Fiber buyers are scarce in Iowa; linen production is not an Iowa industry at present and the register should not imply one.
- Direct sales at farmers markets and through food hubs for small volumes.
- Grading: purity, moisture, oil content, foreign matter and food-grade cleanliness. Perishability is moderate: seed stores well, oil ranchers.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Yield ceiling | no anchor | `estimate` | Needs ISU/USDA small-grain data |
| Base price | no anchor | `estimate` | Food-grade premium over crush |
| Seed cost | no anchor | `estimate` | `seed-flax` SKU |
| Oil line margin | no anchor | `estimate` | Only if the cold-press line is built |
| Fiber value | not modelled | - | No retting chain exists |

A calibration pass must prove grain yield and price inside an ISU or USDA band, that the oil line margin is paid only when the line is built and operating, and that fiber revenue is zero unless a real processing chain is implemented.

## Data requests (external sources needed)

- ISU Extension small-grain or flax budgets; USDA NASS flaxseed production and price series (Iowa is likely absent; a regional proxy needs approval).
- Seed supplier prices and food-grade flax contract terms.
- Linseed oil and meal prices; cold-press line cost and throughput.
- GDD base and target, frost tolerance and heat-stress thresholds.
- Flax wilt/pasmo rotation guidance from an agronomist.
- Any Iowa fiber-flax trial data, if it exists.

Each missing number blocks a calibration claim and keeps the profile `estimate`/low.

## lat.md call-outs

Existing:

- `[[crops#Crop development]]`
- `[[crops#Yield and harvest]]`
- `[[crops#Crop quality and rotation memory]]`
- `[[crops#Nutrients and fertilizer]]`
- `[[crop-operations#Value-added processing]]`
- `[[marketing-channels#Specialty contracts]]`
- `[[catalog#Catalog bundle]]`

When implemented, update those sections and add a flax note under crop quality and rotation memory. Do not add it to lat.md before implementation.

## Risks and open questions

- Iowa summer heat can cut flowering and yield; the benchmark must show it.
- Thin food-grade market and no Iowa oilseed crusher.
- Fiber is easy to promise and hard to process; exclude it until a chain exists.
- Oil rancidity and food-safety handling need shelf-life rules.
- Gluten-free and allergen cross-contact.

1. Is flax a grain crop, an oilseed crop, or both in the first slice?
2. Is pressing on-farm or off-farm?
3. Should fiber flax be registered as `new/` later, or excluded?
4. Does flax share a host group with any existing crop?

## Acceptance ideas

- Adding the flax profile leaves every existing opening and golden run byte-identical.
- Catalog validation accepts exactly the new crop count and rejects a duplicate or missing file.
- A heat-stress seed produces a lower grade or yield than a cool season, and the loss is visible in the field observation.
- A cold-press batch consumes only the raw quantity that fits capacity, and rancid oil is written down rather than sold.
- No fiber revenue is booked without a processing line.
