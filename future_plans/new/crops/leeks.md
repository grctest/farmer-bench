# Leeks (crop)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [vegetable enterprise](./vegetable-enterprise.md), [onions](./onions.md), [garlic](./garlic.md), [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Why Iowa

Leeks are a cool-season allium on Iowa diversified vegetable farms: CSA boxes, farmers markets, restaurants and winter shares around Central Iowa. They are transplanted, hilled for a long white shank, and hardy enough to harvest late into the fall, which makes them one of the last fresh crops of the Iowa season. Leeks are also a garden crop; the register includes them because market farms grow them commercially at a small scale and because they exercise a transplanted allium with a hilling operation and winter hardiness.

What the benchmark cannot test today: a transplanted allium that is hilled through the season, a harvest that can be delayed by weeks because the crop tolerates frost, and a grade based on shank length and diameter. Onion and garlic cover alliums, but neither models trenching and hilling or a winter-hardy fresh harvest.

## Fit with the current system

- Shared vegetable lot, grade, cold-chain and buyer mechanics are owned by [vegetable-enterprise.md](./vegetable-enterprise.md); this document covers leek-specific agronomy, windows, yields and markets.
- Reuses the annual crop stand and stress physics (`engine/agronomy.ts#createAgronomySystem`, `engine/phenology.ts#createCropStand`, `engine/soil.ts#createSoil`, `engine/yield.ts#yieldPotential`) and planting windows in `engine/timing-curves.ts#PLANTING_SLOPES`.
- Reuses transplant batches (`engine/transplants.ts#TRANSPLANT_CROPS`, `#raiseTransplants`, `#useTransplantBatch`, `#transplantHealthPopulationFactor`) once a `leek` entry exists.
- Reuses frost hardiness and harvest gating (`engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`) for a late-fall harvest window.
- Reuses postharvest lines `wash_pack` and `grader_sizer` (`engine/postharvest.ts#POSTHARVEST_LINES`, `#processHarvestLot`), the cooler gates (`engine/infrastructure-assets.ts#COOLING_REQUIRED_CODE`, `#COOLER_FULL_CODE`), and direct channels `direct_local`, `direct_csa` and `food_hub` (`catalog/data/markets/markets.json`, `engine/direct-channels.ts#directSalePriceCents`).
- Reuses canning and freezing only after a data change: `onion` is in `engine/value-added-processing.ts#PRODUCE_INPUT_IDS`, but `leek` is not, so a processing line needs a `leek` row.
- Genuinely new: a hilling operation, a shank grade (length and diameter), a winter-hardiness trait that widens the harvest window, and a harvest unit of `lb`/bunch rather than a bulb.
- Closest existing analogue: onion for the transplanted allium and storage, and garlic for a hardy allium with a late harvest. It is not a relabel: leeks are hilled for a blanched shank, harvested fresh with leaves and roots, and graded by shank rather than bulb.

## Agronomy or husbandry requirements

- Ground and climate: well-drained loam, pH about 6.0-7.0 (`estimate`), raised beds; cool-season and frost-hardy. Iowa summer heat slows growth, so the fall is when shanks size.
- Calendar: transplants raised 8-10 weeks from late winter; field set May to June; hilling through the summer; harvest from September into November, with hardy types holding later under mulch. A spring planting is the standard Iowa sequence.
- GDD and varieties: base 5 °C with roughly 1,200-1,600 GDD to market size (`estimate`). Summer types for early fresh sales, winter-hardy types for late harvest and storage.
- Spacing and population: 4-6 in in-row on 12-18 in rows in a trench or dibbed hole (`estimate`); populations feed `catalog/seed-populations.ts#seedPopulationBandFor`.
- Nutrients and water: heavy N feeder with adequate P/K; steady moisture, and hilling buries weeds as well as shanks.
- Rotation, pests and disease: rotate 3-4 years away from alliums; onion thrips, purple blotch, rust and white rot. Weeds are the main early competitor.
- Harvest form: hand lift with a fork, trim roots and leaves, wash, grade by shank length and diameter, and cool. Leeks store for weeks cold and can be left in the field into winter.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `leek` to `CROP_IDS` in `catalog/schemas.ts` and `catalog/data/crops/leek.json` with GDD base 5 °C, planting and harvest windows, `yield_ceiling` in lb/ac, `base_price` in cents/lb, a null `pollination_effect`, the `row_crop` flag and per-field provenance tags. Add a seed population band in `catalog/seed-populations.ts`, a handling row in `catalog/data/grain-handling.json`, a seed product row, and `leek` to `direct_local`, `direct_csa` and `food_hub` in `catalog/data/markets/markets.json`. No engine change.
2. Mechanics stage: a `leek` entry in `engine/transplants.ts#TRANSPLANT_CROPS`; a hilling work order; a winter-hardiness trait on the frost gate; shank grade bands; a cold-storage life; wash/pack through `engine/postharvest.ts#processHarvestLot`.
3. Calibration stage: reference bands for yield, price, hand hours, pack-out and shrink; golden scenarios for a standard planting, a late winter harvest and a missed-cooling failure.

Existing runs stay byte-identical when the feature is absent: no opening field plants leek and no contract references it. Adding the id changes the catalog hash once, a recorded data-version change.

## Equipment and facilities

- Greenhouse for transplants, transplanter or dibber, drip tape, hilling equipment or hand hoes, wash line and cold room.
- Existing lines that fit: `wash_pack`, `grader_sizer`; the cooler gates for short storage.
- Planned catalog rows, capacities and costs: [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Markets and buyers

- Direct: CSA shares, farmers markets, restaurants and food hub; winter shares for stored leeks.
- Wholesale: grocery and co-op produce buyers and distributors; freezing only if a processing line accepts the id.
- Grading and perishability: shank length, diameter and cleanliness drive price; leeks hold better than greens but dry out and rot at the base if stored warm.

## Economics

Provisional only (`estimate`): per-acre yield, price per pound and per bunch, transplant cost, hand hours, pack-out and shrink. No number is calibrated. A calibration pass must place modelled gross margin inside an ISU Extension vegetable enterprise budget band and show that transplanting, hilling and harvest labour is paid before profit.

## Data requests (external sources needed)

- ISU Extension leek or vegetable enterprise budget (yields, costs, labour hours).
- USDA NASS Iowa vegetable acreage and price series where leeks are reported.
- USDA AMS terminal-market and farmers-market price reports for the Iowa region.
- Winter hardiness and field-holding limits for leek varieties in Iowa.
- Storage life and pack-out loss for fresh leeks.
- Seed cost, transplant density and hilling labour.

Each missing number blocks a calibration claim: without them this stays a proposal with `estimate` anchors only.

## lat.md call-outs

Existing: `[[crops#Crop development]]`, `[[crops#Yield and harvest]]`, `[[crops#Planting timing and weather losses]]`, `[[crops#Crop quality and rotation memory]]`, `[[crop-operations#Quality grading]]`, `[[crop-operations#Specialty post-harvest and protected cultivation]]`, `[[marketing-channels#Direct channels]]`, `[[machinery-labor#Labor]]`, `[[catalog#Catalog bundle]]`.

When implemented, add a "Vegetable enterprise" section to `lat.md/crops.md` and a leek note under storage. Do not add proposal sections to lat.md before implementation.

## Risks and open questions

- The winter harvest window depends on weather; a hard freeze must end it visibly.
- Hilling is repetitive field work and may strain the action budget.
- The sector is small; over-weighting vegetables in a Central Iowa benchmark would be invalid.

1. Is one `leek` id with summer and winter traits enough?
2. Is hilling a work order or a planting-depth decision?
3. Is the harvest unit a bunch, a pound or both?
4. Should field overwintering be in the first slice?

## Acceptance ideas

- A late harvest succeeds only while the hardiness gate is open, and a hard freeze ends it.
- Hilled plants grade a longer shank than unhilled plants.
- Missed cooling dries and rots the base, posting shrink rather than free yield.
- Every existing commodity, flower and livestock golden run is byte-identical with no leek profile active.
