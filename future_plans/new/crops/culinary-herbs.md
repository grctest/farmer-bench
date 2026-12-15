# Culinary herbs (crop)

Status: proposed, not implemented.
Priority: P2.
Group: new.
Related: [vegetable-enterprise.md](./vegetable-enterprise.md) (shared fresh-market lot, grade and cold-chain mechanics), [herb-and-microgreen-equipment.md](../equipment/herb-and-microgreen-equipment.md) (planned sibling).

## Why Iowa

Iowa has commercial herb growers selling fresh basil, cilantro, dill, mint,
parsley, thyme and rosemary to restaurants, farmers markets, grocery produce
buyers, food hubs and CSAs, and high tunnels and greenhouses extend the season
past the field window. Herbs are a small specialty sector next to corn and
soybeans, but they are genuine Iowa farm products with real buyers, and they
exercise a different economic model: repeated hand harvest, short shelf life
and direct relationships.

One document covers all seven herbs because harvest, wash, cooling, bunching,
grading and buyer mechanics are shared; only agronomy and calendar differ.
Each herb is a catalog row and can split into its own document later.

What the benchmark cannot test today: a repeat harvest of a vegetative crop
(the cut cycle exists only for ornamental flowers at flowering), bunch and leaf
grading for an edible product, a restaurant standing order, and a cold chain
shorter than fruit's.

## Fit with the current system

- Reuses the annual crop stand and profiles (`engine/agronomy.ts#createAgronomySystem`, `engine/phenology.ts#createCropStand`, `catalog/data/crops/`, validated by `catalog/crops.ts#parseCropCatalog`).
- Reuses transplant batches for basil, parsley, thyme and rosemary (`engine/transplants.ts#TRANSPLANT_CROPS`, `#raiseTransplants`, `#useTransplantBatch`).
- Reuses protected structures and climate (`engine/protected-cultivation.ts#PROTECTED_STRUCTURES` `high_tunnel`/`greenhouse`, `engine/greenhouse-climate.ts#advanceGreenhouseNight`).
- Reuses post-harvest lines and dated graded lots (`engine/postharvest.ts#POSTHARVEST_LINES` `wash_pack`/`hydro_cooler`, `#processHarvestLot`).
- Reuses direct channels (`engine/direct-channels.ts#directPremiumPct`, `#directSalePriceCents`) and the market rows in `catalog/data/markets/markets.json` (`direct_local`, `direct_csa`, `food_hub`).
- Reuses food-safety traceability (`engine/food-safety.ts#traceabilityComplete`).
- Genuinely new: a repeat-cut contract for a non-flower crop. `catalog/crops.ts#assertFlowerCropContract` today ties `cutting` to flowering stage and bunch units, and `engine/flower-contract.ts#FlowerCuttingState` is the only persisted cut counter. Herbs need a vegetative cut plan, an edible leaf/bunch grade ladder, and a restaurant direct channel.
- Closest existing analogue: cut flowers. It is not a relabel because herbs are edible, graded for leaf quality and freshness rather than stem and bloom, cooled differently, and sold by bunch or pound to chefs rather than florists.

## Agronomy or husbandry requirements

- Ground and climate: well-drained loam, pH 6.0-6.8 `estimate`, high organic matter and full sun; mint tolerates wetter ground. Basil is frost-tender, cilantro bolts under heat, dill is short-lived and self-sows, mint spreads and should be contained, parsley is biennial, thyme is a woody perennial, and rosemary is a tender perennial that generally cannot overwinter in an Iowa field `estimate`.
- Calendar: transplant basil after the last frost; direct-seed cilantro and dill in succession; cut mint, parsley, thyme and rosemary from established plantings. High tunnels extend both ends of the season `estimate`.
- Nutrients and water: modest nitrogen, since heavy fertility reduces flavour `estimate`; drip irrigation; mint and parsley need more water than thyme and rosemary.
- Rotation, pests and disease: basil downy mildew, mint rust, cilantro bacterial blight, aphids and flea beetles. Rotate, space for airflow, and scout ([[precision-agronomy#Pest pressure]]).
- Harvest form: repeated hand cutting or leaf stripping, bunched or bagged, cooled quickly, then sold fresh within days.

## Implementation proposal

1. Data-only stage: add `basil`, `cilantro`, `dill`, `mint`, `parsley`, `thyme` and `rosemary` to `catalog/schemas.ts#CROP_IDS` with one `catalog/data/crops/<id>.json` each; add transplant rows to `engine/transplants.ts#TRANSPLANT_CROPS`; extend the `crop_ids` of `direct_local`, `direct_csa` and `food_hub` in `catalog/data/markets/markets.json`; add herb products and seed rows to the product and seed catalogs. No engine change.
2. Mechanics stage: introduce a shared repeat-cut state that both flowers and herbs use, or a new `engine/herb-enterprise.ts` with `harvestHerbCut` and `advanceHerbNight`; add herb grades to `engine/grade-discounts.ts#GRADE_DISCOUNTS`; add a `restaurant_direct` channel with standing orders. Keep `FLOWER_CROP_IDS` and `assertFlowerCropContract` untouched so every flower run stays byte-identical.
3. Calibration stage: per-cut yields, labour minutes per bunch, pack-out losses, prices and shelf life against Iowa references.

Existing runs stay byte-identical because no opening field uses a herb profile and no default contract references a herb product.

## Equipment and facilities

- Existing that fits: `skid_loader` with forks, crates, a cooler, and a protected structure.
- Needed: harvest knives and shears, bunching bands and boxes, wash/pack table, forced-air or hydro cooler, drip tape, and a high tunnel.

Details and planned catalog rows: [herb-and-microgreen-equipment.md](../equipment/herb-and-microgreen-equipment.md).

## Markets and buyers

- Restaurants and chefs, the premium buyer, with standing weekly orders and tight freshness specs.
- Farmers markets and CSAs, where mixed bunches and bags sell.
- Grocery produce distributors and food hubs, with grade specs and invoicing terms.
- Specialty grocery and food co-ops.

Grading is by leaf size, colour, stem length, turgor, bolting and blemish. Perishability is extreme, and delivery rhythm matters more than volume.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Yield per cut | no anchor | `estimate` | By herb and season |
| Price per bunch or pound | no anchor | `estimate` | Channel and grade |
| Labour per bunch | no anchor | `estimate` | Cut, bunch, wash |
| Shelf life | no anchor | `estimate` | Days in the cooler |

A calibration pass must prove yields, prices and labour inside sourced bands and that a herb operation cannot be run as free money on owner hours.

## Data requests (external sources needed)

- ISU Extension commercial herb production guidance, if published.
- Iowa grower records for yields, cuts, labour and pack-out by herb.
- Restaurant, farmers-market and wholesale prices by herb and grade.
- Seed, transplant and cooling costs, and shelf-life tests.
- Food-safety and licensing requirements for Iowa fresh-herb sales.

Each missing number blocks a calibration claim and keeps every profile `estimate`/low.

## lat.md call-outs

Existing:

- `[[crops#Crop development]]`
- `[[crops#Yield and harvest]]`
- `[[crops#Greenhouse climate and IPM]]`
- `[[flowers#Repeat-cut lifecycle]]`
- `[[flowers#Quality, storage, and postharvest]]`
- `[[marketing-channels#Direct channels]]`
- `[[machinery-labor#Labor]]`
- `[[compliance-trade#Food safety]]`
- `[[catalog#Catalog bundle]]`

When implemented, add a "Culinary herb enterprise" section to `lat.md/crops.md` and a herb note to the repeat-cut section. Do not add it to lat.md before implementation.

## Risks and open questions

- Extremely short shelf life makes a missed harvest a total loss.
- Chef demand is concentrated and personal; one lost buyer is a real hit.
- High-tunnel humidity and disease can collapse a basil crop.
- The sector is small, so over-weighting it would invalidate the benchmark.

1. Is a herb cut the flower cut seam generalised, or a second state field?
2. Which herbs are in the first slice: basil, cilantro and parsley, or all seven?
3. Do we model restaurant standing orders, or reuse the direct channel?
4. Is mint a perennial stand with `stand_life_years` above one?

## Acceptance ideas

- Adding the seven herb rows leaves every existing opening and golden run byte-identical.
- A herb cut consumes the cut plan, mints a graded lot with a dated shelf life, and cannot repeat beyond the plan without a reset.
- Missed cooling shortens shelf life and posts shrink, never free yield.
- The flower contract still rejects a herb id, and flower cut counts do not change.
- A missed restaurant standing order moves buyer standing.
