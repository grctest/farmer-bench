# Radishes (crop)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [vegetable enterprise](./vegetable-enterprise.md), [carrots](./carrots.md), [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Why Iowa

Radishes are a constant on Iowa market farms: red bunching radishes for spring CSA boxes and farmers markets, and daikon and watermelon radishes for fall storage shares and restaurants. Succession planting every week or two is standard practice on Central Iowa diversified farms, and high tunnels supply early bunches before the field is ready. Radishes are also a garden crop; the register includes them because they are a commercial market-farm crop at a small scale and because no existing crop exercises a harvest window this short.

What the benchmark cannot test today: a crop with a 3-6 week field life, a weekly succession calendar, a bunch sold with tops, and a fall storage root that keeps for months. Carrot covers a root sold by bunch or pound, but on a much slower calendar.

## Fit with the current system

- Shared vegetable lot, grade, cold-chain and buyer mechanics are owned by [vegetable-enterprise.md](./vegetable-enterprise.md); this document covers radish-specific agronomy, windows, yields and markets.
- Reuses the annual crop stand and stress physics (`engine/agronomy.ts#createAgronomySystem`, `engine/phenology.ts#createCropStand`, `engine/soil.ts#createSoil`, `engine/yield.ts#yieldPotential`) and planting windows in `engine/timing-curves.ts#PLANTING_SLOPES`.
- Reuses root handling: the `root_crop` flag in `catalog/schemas.ts`, storage shrink through `engine/crop-quality.ts#advanceStoredCropQuality`, and root-store sizing through `engine/storage-logistics.ts#isRootWeightUnit` and `#rootStoreBuildQuoteCents`.
- Reuses postharvest lines `wash_pack`, `hydro_cooler` and `grader_sizer` (`engine/postharvest.ts#POSTHARVEST_LINES`, `#processHarvestLot`) and direct channels `direct_csa`, `direct_local` and `food_hub` (`catalog/data/markets/markets.json`, `engine/direct-channels.ts#directSalePriceCents`).
- Reuses protected structures (`engine/protected-cultivation.ts#PROTECTED_STRUCTURES.high_tunnel`, `#protectedYieldFactor`) for early spring bunches.
- Genuinely new: a very short crop cycle, a weekly succession plan, a pithiness quality state (over-mature roots go spongy), and two sale forms - bunched red radish and topped storage root.
- Closest existing analogue: carrot for a hand-lifted root sold by bunch or pound, and lettuce for a fast succession. It is not a relabel: radish turns over in weeks, the harvest window is measured in days, and the same bed is replanted several times.

## Agronomy or husbandry requirements

- Ground and climate: well-drained sandy loam, pH about 6.0-6.8 (`estimate`), raised beds; cool-season and bolt-prone in heat. Iowa summer heat makes red radishes pithy and hot, so spring and fall are the reliable windows.
- Calendar: successions every 1-2 weeks from April through May and again from late August through September; daikon and watermelon types are planted in late summer for fall harvest. High tunnels start the first bunch 2-3 weeks earlier.
- GDD and varieties: base 5 °C; red bunching types around 25-35 days to harvest, daikon around 50-60 days and watermelon around 55-70 (`estimate`). Red round types for bunches, daikon and watermelon types for storage.
- Spacing and population: red types thinned to 1-2 in in-row, daikon 6-8 in and watermelon 4-6 in on 12-18 in rows (`estimate`); populations feed `catalog/seed-populations.ts#seedPopulationBandFor`.
- Nutrients and water: light N, adequate P/K, steady moisture; fast growth and even water prevent splitting and pithiness.
- Rotation, pests and disease: rotate 2-3 years away from brassicas; flea beetle, cabbage maggot, aphids and clubroot.
- Harvest form: hand pull red bunches with tops, wash and band; daikon and watermelon are topped, washed, graded and stored cold. Pithiness rises with size and heat.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `radish` to `CROP_IDS` in `catalog/schemas.ts` and `catalog/data/crops/radish.json` with GDD base 5 °C, planting and harvest windows, `yield_ceiling` in lb/ac, `base_price` in cents/lb, a null `pollination_effect`, the `root_crop` and `row_crop` flags and per-field provenance tags. Add a seed population band in `catalog/seed-populations.ts`, a handling row in `catalog/data/grain-handling.json`, a seed product row, and `radish` to `direct_local`, `direct_csa` and `food_hub` in `catalog/data/markets/markets.json`. No engine change.
2. Mechanics stage: weekly succession plantings (shared with the umbrella), a pithiness quality state tied to age and heat, bunch and topped harvest variants, a short fresh shelf life and a long storage life for daikon, and wash/pack through `engine/postharvest.ts#processHarvestLot`.
3. Calibration stage: reference bands for bunch and storage yield, price, hand hours and shrink; golden scenarios for a spring succession, a heat-stressed pithy lot, a fall daikon storage crop and a missed-cooling failure.

Existing runs stay byte-identical when the feature is absent: no opening field plants radish and no contract references it. Adding the id changes the catalog hash once, a recorded data-version change.

## Equipment and facilities

- Precision seeder, drip tape, hand hoes, wash line, bunching table, crates and cold room.
- Existing lines that fit: `wash_pack`, `hydro_cooler`, `grader_sizer`; a root store through `engine/storage-logistics.ts` for daikon and watermelon types.
- Planned catalog rows, capacities and costs: [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Markets and buyers

- Direct: CSA shares, farmers markets, restaurants and food hub; winter storage shares for daikon and watermelon.
- Wholesale: grocery and co-op produce buyers; Asian grocery and restaurant buyers for daikon.
- Grading and perishability: root size, colour and firmness drive price; bunched tops wilt within days, while daikon stores for months. Pithy roots are a cull at any buyer.

## Economics

Provisional only (`estimate`): bunch and storage yields, price per bunch and per pound, seed cost, hand hours and shrink. No number is calibrated. A calibration pass must place modelled gross margin inside an ISU Extension vegetable enterprise budget band and show that repeated planting and harvest labour is paid before profit.

## Data requests (external sources needed)

- ISU Extension radish or vegetable enterprise budget (yields, costs, labour hours).
- USDA NASS Iowa vegetable acreage and price series where radishes are reported.
- USDA AMS terminal-market and farmers-market price reports for the Iowa region.
- Pithiness onset by temperature and root size.
- Storage life and shrink for daikon and watermelon radishes.
- Seed cost and succession interval references.

Each missing number blocks a calibration claim: without them this stays a proposal with `estimate` anchors only.

## lat.md call-outs

Existing: `[[crops#Crop development]]`, `[[crops#Yield and harvest]]`, `[[crops#Planting timing and weather losses]]`, `[[crops#Crop quality and rotation memory]]`, `[[crop-operations#Quality grading]]`, `[[crop-operations#Hauling and storage]]`, `[[crop-operations#Specialty post-harvest and protected cultivation]]`, `[[marketing-channels#Direct channels]]`, `[[machinery-labor#Labor]]`, `[[catalog#Catalog bundle]]`.

When implemented, add a "Vegetable enterprise" section to `lat.md/crops.md` and a radish note under storage. Do not add proposal sections to lat.md before implementation.

## Risks and open questions

- A weekly succession is many small actions; the action budget may not support it.
- Pithiness is invisible from the outside, so the model needs a legible field read.
- The sector is small; over-weighting vegetables in a Central-Iowa benchmark would be invalid.

1. Is one `radish` id with variety traits enough for red, daikon and watermelon types?
2. Is pithiness a lot state after harvest or a field stage?
3. How many successions should the plan book at once?
4. Is bunching a harvest form or a pack step?

## Acceptance ideas

- A spring succession yields weekly bunches instead of one glut, each lot with its own shelf life.
- A heat-stressed lot turns pithy and is discounted or culled rather than sold as prime.
- A daikon storage lot shrinks through `advanceStoredCropQuality` into winter.
- Every existing commodity, flower and livestock golden run is byte-identical with no radish profile active.
