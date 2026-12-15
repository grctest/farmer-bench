# Buckwheat (crop)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [flax.md](./flax.md), [grass-hay.md](./grass-hay.md).

## Why Iowa

Buckwheat is a short-season, warm-season broadleaf that Iowa growers use as a late cover, a pollinator planting and, occasionally, a niche milling grain. It can follow an early oat or vegetable crop or replace a failed stand, which fits Iowa's late-summer window; frost ends it. The state has no large buckwheat acreage, so this is niche farming, but it is real and the register keeps it at P3.

In Central Iowa it belongs in the benchmark because it exercises decisions the current crop set cannot: whether to terminate a stand as cover or combine it as grain, how a crop with no elevator bid finds a specialty buyer, and how pollinator forage couples with the apiary.

What the benchmark cannot test today: a double-crop window after small grains, a grain whose harvest is optional, a gluten-free milling sale path, and bee foraging from a field crop.

## Fit with the current system

- Reuses the annual crop stand and GDD advance in `engine/phenology.ts` (`createCropStand`, `gddForDay`, `stageForGdd`) and the per-tick field pass in `engine/agronomy.ts` (`createAgronomySystem`).
- Reuses stress-limited yield `engine/yield.ts` (`yieldPotential`, `harvestedYield`), harvest grading `engine/harvest.ts` (`harvestGrade`, `harvestToInventory`) and rotation memory `engine/crop-quality.ts` (`refinedRotationQualityFactor`).
- Reuses the grain handling profile (`catalog/data/grain-handling.json`), the crop catalog loader `catalog/crops.ts` (`parseCropCatalog`) and the market sale path `engine/markets.ts` (`spotQuoteForLot`, `sellSpotLot`).
- Reuses cover termination and residue credit in `engine/crop-operations.ts` (`applyFieldOperationCompletion`) and the companion seam `engine/intercropping.ts` (`INTERCROP_PROFILES`, `terminateIntercrop`).
- Reuses pollinator coupling `engine/bees.ts` (`pollinationFactor`, `pollinationSensitivityForEffect`) and the apiary enterprise.
- Genuinely new: a `buckwheat` id in `CROP_IDS`, a crop profile, a handling row, a seed SKU, a rotation interval and host group, a planting curve and a buckwheat cover profile. No new engine subsystem.
- Closest existing analogue: `dry_bean` for the broadleaf annual grain, with `cover_mix` as the cover-side analogue. It is not a relabel: buckwheat is indeterminate, frost-sensitive, low-input, strongly bee-attractive and dual-use (grain or cover), and its market is a thin specialty market rather than an elevator commodity.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: warm-season and frost-sensitive; germinates in warm soil and tolerates poorer, more acidic ground than the major grains, but does badly on heavy wet clay. Exact soil-temperature gates are `estimate` pending calibration.
- Calendar: plant late spring to midsummer for grain, or later for cover only; maturity in roughly ten weeks (`estimate`); harvest late summer to first frost.
- Nutrients and water: low nitrogen demand (excess N causes lodging), modest P/K, no nitrogen fixation. It scavenges phosphorus and works as a catch crop; flowering needs moisture.
- Rotation, pests and disease: the broadleaf host group must be decided with an agronomist. The fast canopy suppresses weeds; volunteers can become a nuisance. Seed-eating birds and deer take a share. No Iowa key-pest list yet.
- Harvest form: grain via swathing or desiccation because maturity is uneven and seed shatters; straw can be baled for bedding. Alternatively terminate as cover or forage. Milling is a post-harvest step.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage:
   - `catalog/schemas.ts`: append `buckwheat` to `CROP_IDS` and raise `CropCatalogSchema` crop-array cardinality from 17 to 18.
   - `catalog/data/crops/buckwheat.json`: GDD base and target, planting and harvest windows, seed rates, yield ceiling, base price, flags and provenance (`estimate`/low until sourced).
   - `catalog/data/grain-handling.json`: moisture, test-weight and storage row; `catalog/data/products/seed.json`: `seed-buckwheat`; `catalog/data/crops/README.md`: one row.
   - `catalog/data/chains/chains.json`: only if a milling value-added step is added; the generic `crop-season` chain otherwise covers it.
2. Mechanics stage:
   - `engine/crop-quality.ts`: `ROTATION_INTERVAL_YEARS.buckwheat` and the host-group mapping.
   - `engine/timing-curves.ts`: `PLANTING_SLOPES` and `CALIBRATED_PLANTING_WINDOWS` entries.
   - `engine/intercropping.ts`: `INTERCROP_PROFILES.buckwheat` for the cover use (competition, N credit, forage).
   - `engine/forage.ts`: only if buckwheat is cut for forage; the cover path may be enough.
   - No new tool: `plant_field`, `harvest_field`, the `terminate_cover` work order, `terminate_intercrop` and the sale tools already cover the loop.
3. Calibration stage: GDD base and target, yield ceiling, seed rate, price, N credit and bee benefit against ISU and USDA sources; seed sweeps to check that a double-crop harvest is possible in some years but not free money in every year.

Existing runs stay byte-identical because no opening field uses buckwheat, the id is appended at the end of `CROP_IDS`, and no default market or contract references it.

## Equipment and facilities

- Existing: the 8-row or 16-row planter (or a small-grain drill, which `catalog/data/equipment.json` does not have today - an equipment gap), pull-type sprayer, combine with the 20 ft grain header, grain truck, dryer and storage.
- Needed: seed cleaning and a hammer mill or flour mill for the milling path; beehives are already an enterprise.
- Buildings: grain bin and dryer; a small mill room if flour is sold.
- Details belong to the grain-handling and value-added processing plans rather than a new equipment family.

## Markets and buyers

- Cover-crop seed dealers and farmers buying buckwheat as cover seed.
- Specialty mills, food hubs and gluten-free processors buying food-grade grain.
- Beekeepers valuing the late nectar flow (honey is a separate enterprise).
- Farmers-market and direct flour sales; livestock feed for middlings if milling is modelled.
- Grain elevators generally do not quote buckwheat as a commodity, so a grower should have a buyer before planting. Grading is thin and buyer-specific; test weight, moisture, foreign matter and cross-contact with gluten matter.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Yield ceiling | no anchor | `estimate` | Low relative to major grains; needs ISU/USDA data |
| Base price | no anchor | `estimate` | Specialty milling premium, thin market |
| Seed cost | no anchor | `estimate` | `seed-buckwheat` SKU |
| N credit (cover) | no anchor | `estimate` | Must not be paid twice as residue and as grain |
| Pollinator benefit | no anchor | `estimate` | Coupled to the apiary, not a yield guarantee |

A calibration pass must prove that modelled yield and price sit inside an ISU Extension or USDA band, that cover-only use earns no grain revenue, and that honey and crop pollination benefits are not double-counted.

## Data requests (external sources needed)

- ISU Extension or USDA NASS buckwheat yield, acreage and price series (Iowa may not be reported; a regional proxy would need approval).
- ISU Extension cover-crop guidance for buckwheat seeding rate, termination and N credit.
- Seed supplier price lists; specialty mill and gluten-free flour buyer prices, grading specs and contract terms.
- Pollinator and honey research for buckwheat forage value.
- GDD base and target plus frost sensitivity from an agronomist.

Each missing number blocks a calibration claim: without them the profile stays `estimate`/low and the document remains a proposal.

## lat.md call-outs

Existing:

- `[[crops#Crop development]]`
- `[[crops#Yield and harvest]]`
- `[[crops#Planting timing and weather losses]]`
- `[[crops#Crop quality and rotation memory]]`
- `[[crops#Intercropping and polyculture]]`
- `[[catalog#Catalog bundle]]`
- `[[events-markets#Markets and prices]]`

When implemented, update those sections and add a short buckwheat note under crop quality and rotation memory. Do not add it to lat.md before implementation.

## Risks and open questions

- Thin specialty market; a single buyer can dominate.
- Uneven maturity and shattering make harvest losses high.
- Cover-crop N credit and grain harvest could be double-counted.
- Gluten-free claims need cross-contact controls the benchmark does not model.
- Pollinator benefit is easy to overstate, and volunteers can become a weed.

1. Is buckwheat primarily a cover crop with an optional grain sale, or a grain crop with a cover option?
2. Should buckwheat be a `CROP_IDS` crop or only an `INTERCROP_PROFILES` cover?
3. Which product is sold: raw grain, cleaned grain or flour?

## Acceptance ideas

- Adding the buckwheat profile leaves every existing opening and golden run byte-identical.
- Catalog validation accepts exactly the new crop count and rejects a duplicate or missing file.
- A buckwheat stand can be terminated as cover and pays one N/residue credit, with no grain lot.
- A harvested buckwheat lot cannot be sold without a priced buyer, and a cover-only year books no grain revenue.
- Bee benefit appears only during the flowering window and is not double counted with honey.
